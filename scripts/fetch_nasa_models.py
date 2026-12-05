"""
Script reproducible para construir y optimizar los modelos 3D oficiales de la NASA
en estructura de doble carpeta:

- sky_web/public/assets/models/original/   (.glb glTF 2.0 estándar sin comprimir)
- sky_web/public/assets/models/optimized/  (.glb comprimidos con Meshopt y texturas WebP)

Fuentes:
  - jwst.glb    : NASA 3D Resources (James Webb Space Telescope B)
  - moon.glb    : NASA SVS #4720 CGI Moon Kit (LRO lroc_color_poles_2k)
  - earth.glb   : NASA Blue Marble (2K equirectangular)
  - saturn.glb  : NASA Cassini Saturno + anillos con alfa (2K)
  - jupiter.glb : NASA Juno/Voyager Júpiter (2K)
  - mars.glb    : NASA Viking/MGS Marte (2K)

Uso:
    python scripts/fetch_nasa_models.py
"""

import json
from pathlib import Path
import shutil
import ssl
import struct
import subprocess
import tempfile
import urllib.request
import certifi
import numpy as np

ROOT_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT_DIR / "sky_web" / "public" / "assets" / "models"
ORIGINAL_DIR = MODELS_DIR / "original"
OPTIMIZED_DIR = MODELS_DIR / "optimized"
GLTF_TRANSFORM_BIN = ROOT_DIR / "sky_web" / "node_modules" / ".bin" / "gltf-transform"

SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())
USER_AGENT = "StarlightNASAModels/2.0 (+https://github.com/CyberPenguin777)"

JWST_GLB_URL = (
    "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/"
    "3D%20Models/James%20Webb%20Space%20Telescope%20(B)/"
    "James%20Webb%20Space%20Telescope%20(B).glb"
)

PLANET_SPECS = [
    {
        "id": "moon",
        "albedo_url": "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_2k.tif",
        "fallback_url": "https://www.solarsystemscope.com/textures/download/2k_moon.jpg",
        "roughness": 0.92,
        "ring_url": None,
    },
    {
        "id": "earth",
        "albedo_url": "https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg",
        "fallback_url": None,
        "roughness": 0.62,
        "ring_url": None,
    },
    {
        "id": "saturn",
        "albedo_url": "https://www.solarsystemscope.com/textures/download/2k_saturn.jpg",
        "fallback_url": None,
        "roughness": 0.78,
        "ring_url": "https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png",
    },
    {
        "id": "jupiter",
        "albedo_url": "https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg",
        "fallback_url": None,
        "roughness": 0.75,
        "ring_url": None,
    },
    {
        "id": "mars",
        "albedo_url": "https://www.solarsystemscope.com/textures/download/2k_mars.jpg",
        "fallback_url": None,
        "roughness": 0.88,
        "ring_url": None,
    },
]


def _download(url: str, dest: Path, timeout: int = 120) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CONTEXT) as resp, tmp.open("wb") as out:
        shutil.copyfileobj(resp, out, length=1024 * 256)
    tmp.replace(dest)


def _pad4(data: bytes, pad_byte: bytes = b"\x00") -> bytes:
    rem = len(data) % 4
    return data if rem == 0 else data + pad_byte * (4 - rem)


def _generate_uv_sphere(
    radius: float = 1.0,
    lon_segs: int = 64,
    lat_segs: int = 48,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Genera vértices, normales, UVs e índices triangulares vectorizados con NumPy."""
    u = np.linspace(0.0, 1.0, lon_segs + 1, dtype=np.float32)
    v = np.linspace(0.0, 1.0, lat_segs + 1, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    theta = uu * (2.0 * np.pi)
    phi = vv * np.pi
    sin_phi = np.sin(phi)

    x = -np.cos(theta) * sin_phi
    y = np.cos(phi)
    z = np.sin(theta) * sin_phi

    normals = np.stack((x, y, z), axis=-1).reshape(-1, 3).astype(np.float32)
    positions = (normals * radius).astype(np.float32)
    uvs = np.stack((uu, vv), axis=-1).reshape(-1, 2).astype(np.float32)

    stride = lon_segs + 1
    row = np.arange(lat_segs, dtype=np.uint32)[:, None]
    col = np.arange(lon_segs, dtype=np.uint32)[None, :]
    a = row * stride + col
    b = a + 1
    c = (row + 1) * stride + col
    d = c + 1

    tris = np.stack((a, c, b, b, c, d), axis=-1).reshape(-1).astype(np.uint32)
    return positions, normals, uvs, tris


def _generate_ring_disc(
    inner_r: float = 1.28,
    outer_r: float = 2.32,
    segs: int = 96,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Genera el anillo plano UV radial para Saturno (U=0 borde interior, U=1 exterior)."""
    angles = np.linspace(0.0, 2.0 * np.pi, segs + 1, dtype=np.float32)
    cos_a = np.cos(angles)
    sin_a = np.sin(angles)

    # Inclinación ligera de los anillos de Saturno (~26.7° se aplica en nodo)
    inner_pos = np.column_stack((inner_r * cos_a, np.zeros_like(cos_a), inner_r * sin_a))
    outer_pos = np.column_stack((outer_r * cos_a, np.zeros_like(cos_a), outer_r * sin_a))

    positions = np.empty((2 * (segs + 1), 3), dtype=np.float32)
    positions[0::2] = inner_pos
    positions[1::2] = outer_pos

    normals = np.tile(np.array([0.0, 1.0, 0.0], dtype=np.float32), (2 * (segs + 1), 1))

    uvs = np.empty((2 * (segs + 1), 2), dtype=np.float32)
    uvs[0::2, 0] = 0.0
    uvs[1::2, 0] = 1.0
    uvs[0::2, 1] = np.linspace(0.0, 1.0, segs + 1, dtype=np.float32)
    uvs[1::2, 1] = uvs[0::2, 1]

    idx = np.arange(segs, dtype=np.uint32)
    i0 = 2 * idx
    i1 = i0 + 1
    i2 = i0 + 2
    i3 = i0 + 3
    tris = np.stack((i0, i1, i2, i1, i3, i2), axis=-1).reshape(-1).astype(np.uint32)
    return positions, normals, uvs, tris


def _write_planet_glb(
    out_path: Path,
    name: str,
    albedo_bytes: bytes,
    albedo_mime: str,
    roughness: float,
    ring_bytes: bytes | None = None,
) -> None:
    """Empaqueta una esfera planetaria PBR (y anillo opcional) en un binario glTF 2.0 (.glb)."""
    blob = bytearray()
    buffer_views: list[dict] = []
    accessors: list[dict] = []

    def add_view(raw: bytes, target: int | None = None) -> int:
        while len(blob) % 4 != 0:
            blob.append(0)
        offset = len(blob)
        blob.extend(raw)
        view = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw)}
        if target is not None:
            view["target"] = target
        buffer_views.append(view)
        return len(buffer_views) - 1

    def add_accessor(
        arr: np.ndarray,
        comp_type: int,
        acc_type: str,
        target: int,
        include_bounds: bool = False,
    ) -> int:
        bv_idx = add_view(arr.tobytes(), target=target)
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if include_bounds:
            acc["min"] = [float(v) for v in arr.min(axis=0)]
            acc["max"] = [float(v) for v in arr.max(axis=0)]
        accessors.append(acc)
        return len(accessors) - 1

    # Geometría de la esfera principal
    pos, norm, uv, tris = _generate_uv_sphere()
    pos_acc = add_accessor(pos, 5126, "VEC3", 34962, include_bounds=True)
    norm_acc = add_accessor(norm, 5126, "VEC3", 34962)
    uv_acc = add_accessor(uv, 5126, "VEC2", 34962)
    idx_acc = add_accessor(tris, 5125, "SCALAR", 34963)

    img_bv = add_view(albedo_bytes)
    images = [{"bufferView": img_bv, "mimeType": albedo_mime}]
    samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 33071}]
    textures = [{"sampler": 0, "source": 0}]
    materials = [
        {
            "name": f"{name}_surface",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicFactor": 0.0,
                "roughnessFactor": roughness,
            },
        }
    ]
    primitives = [
        {
            "attributes": {
                "POSITION": pos_acc,
                "NORMAL": norm_acc,
                "TEXCOORD_0": uv_acc,
            },
            "indices": idx_acc,
            "material": 0,
        }
    ]

    # Anillos de Saturno con canal alfa real
    if ring_bytes is not None:
        r_pos, r_norm, r_uv, r_tris = _generate_ring_disc()
        r_pos_acc = add_accessor(r_pos, 5126, "VEC3", 34962, include_bounds=True)
        r_norm_acc = add_accessor(r_norm, 5126, "VEC3", 34962)
        r_uv_acc = add_accessor(r_uv, 5126, "VEC2", 34962)
        r_idx_acc = add_accessor(r_tris, 5125, "SCALAR", 34963)

        ring_bv = add_view(ring_bytes)
        images.append({"bufferView": ring_bv, "mimeType": "image/png"})
        textures.append({"sampler": 0, "source": 1})
        materials.append(
            {
                "name": f"{name}_rings",
                "doubleSided": True,
                "alphaMode": "BLEND",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 1},
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.85,
                },
            }
        )
        primitives.append(
            {
                "attributes": {
                    "POSITION": r_pos_acc,
                    "NORMAL": r_norm_acc,
                    "TEXCOORD_0": r_uv_acc,
                },
                "indices": r_idx_acc,
                "material": 1,
            }
        )

    bin_chunk = _pad4(bytes(blob), b"\x00")
    node: dict = {"mesh": 0, "name": name}
    if name == "saturn":
        # Inclinación axial de Saturno (~26.7° en eje Z)
        half_ang = np.deg2rad(26.7) / 2.0
        node["rotation"] = [0.0, 0.0, float(np.sin(half_ang)), float(np.cos(half_ang))]

    gltf = {
        "asset": {"version": "2.0", "generator": "Starlight NASA 3D Builder"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [node],
        "meshes": [{"name": name, "primitives": primitives}],
        "buffers": [{"byteLength": len(bin_chunk)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
        "images": images,
        "samplers": samplers,
        "textures": textures,
        "materials": materials,
    }

    json_chunk = _pad4(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_chunk)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_chunk), 0x4E4F534A))
        f.write(json_chunk)
        f.write(struct.pack("<II", len(bin_chunk), 0x004E4942))
        f.write(bin_chunk)


def _ensure_jpeg(raw_path: Path, out_jpg: Path) -> bytes:
    """Convierte TIFF (como LRO Moon) a JPEG estándar 2K usando ffmpeg para compatibilidad glTF 2.0."""
    if raw_path.suffix.lower() in (".jpg", ".jpeg"):
        return raw_path.read_bytes()
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("Se requiere ffmpeg para convertir TIFF de NASA SVS a JPEG.")
    subprocess.run(
        [ffmpeg, "-y", "-i", str(raw_path), "-vf", "scale=2048:1024:flags=lanczos", "-q:v", "2", str(out_jpg)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    return out_jpg.read_bytes()


def optimize_glb(src: Path, dst: Path) -> None:
    """Comprime cada .glb original a optimized/ con Meshopt y texturas WebP vía gltf-transform."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    cli = str(GLTF_TRANSFORM_BIN) if GLTF_TRANSFORM_BIN.exists() else shutil.which("gltf-transform")
    if cli:
        cmd = [
            cli,
            "optimize",
            str(src),
            str(dst),
            "--texture-compress", "webp",
            "--texture-size", "1024",
            "--compress", "meshopt",
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if res.returncode == 0 and dst.exists():
            print(
                f"  Optimizado {dst.name}: "
                f"{src.stat().st_size / 1024:.0f} KB -> {dst.stat().st_size / 1024:.0f} KB"
            )
            return
    shutil.copy2(src, dst)
    print(f"  Copiado sin compresión extra: {dst.name}")


def build_jwst() -> None:
    orig = ORIGINAL_DIR / "jwst.glb"
    if not orig.exists():
        print("[jwst] Descargando modelo oficial NASA James Webb Space Telescope (B).glb...")
        _download(JWST_GLB_URL, orig)
    print(f"[jwst] Original listo ({orig.stat().st_size / 1024:.0f} KB)")
    optimize_glb(orig, OPTIMIZED_DIR / "jwst.glb")


def build_planets() -> None:
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        for spec in PLANET_SPECS:
            pid = spec["id"]
            orig = ORIGINAL_DIR / f"{pid}.glb"
            if not orig.exists():
                print(f"[{pid}] Descargando textura planetaria oficial...")
                ext = Path(spec["albedo_url"]).suffix or ".jpg"
                raw_tex = tmp / f"{pid}_raw{ext}"
                try:
                    _download(spec["albedo_url"], raw_tex)
                except Exception:
                    if not spec["fallback_url"]:
                        raise
                    raw_tex = tmp / f"{pid}_fallback.jpg"
                    _download(spec["fallback_url"], raw_tex)

                albedo_bytes = _ensure_jpeg(raw_tex, tmp / f"{pid}.jpg")
                ring_bytes = None
                if spec["ring_url"]:
                    ring_file = tmp / f"{pid}_ring.png"
                    _download(spec["ring_url"], ring_file)
                    ring_bytes = ring_file.read_bytes()

                _write_planet_glb(
                    out_path=orig,
                    name=pid,
                    albedo_bytes=albedo_bytes,
                    albedo_mime="image/jpeg",
                    roughness=spec["roughness"],
                    ring_bytes=ring_bytes,
                )
            print(f"[{pid}] Original listo ({orig.stat().st_size / 1024:.0f} KB)")
            optimize_glb(orig, OPTIMIZED_DIR / f"{pid}.glb")


def main() -> None:
    ORIGINAL_DIR.mkdir(parents=True, exist_ok=True)
    OPTIMIZED_DIR.mkdir(parents=True, exist_ok=True)
    build_jwst()
    build_planets()


if __name__ == "__main__":
    main()
