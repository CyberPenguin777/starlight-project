"""
Script reproducible para descargar y optimizar recursos oficiales de la NASA:

1. Efemérides NASA JPL DE440s (`de440s.bsp`, cobertura 1849-2150, ~31 MB)
   desde NAIF (https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp).
2. Textura celeste de la Vía Láctea de NASA SVS #4851 (Deep Star Maps 2020,
   coordenadas ecuatoriales ICRS J2000 centradas en RA = 0h), optimizada a
   WebP 2K (para WebGL y Next.js) y 1K (para proyección rápida en Canvas 2D).

Uso:
    python scripts/fetch_nasa_assets.py
"""

from pathlib import Path
import re
import shutil
import ssl
import subprocess
import tempfile
import urllib.request
import certifi

SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())

ROOT_DIR = Path(__file__).resolve().parent.parent
DE440S_URL = "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp"
DE440S_PATH = ROOT_DIR / "sky_backend" / "data" / "ephemeris" / "de440s.bsp"

SVS_PAGE_URL = "https://svs.gsfc.nasa.gov/4851/"
SVS_BASE_URL = "https://svs.gsfc.nasa.gov"
TEXTURES_DIR = ROOT_DIR / "sky_frontend" / "assets" / "textures"
MW_2K_PATH = TEXTURES_DIR / "milkyway_svs_2k.webp"
MW_1K_PATH = TEXTURES_DIR / "milkyway_svs_1k.webp"

USER_AGENT = "StarlightNASAFetcher/2.0 (+https://github.com/CyberPenguin777)"


def _download_file(url: str, dest: Path, timeout: int = 120) -> None:
    """Descarga un archivo por streaming sin cargar todo el binario en memoria."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    tmp_path = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CONTEXT) as response, tmp_path.open("wb") as out:
        shutil.copyfileobj(response, out, length=1024 * 256)
    tmp_path.replace(dest)


def fetch_de440s() -> None:
    """Descarga el kernel SPK NASA JPL DE440s si aún no existe localmente."""
    if DE440S_PATH.exists() and DE440S_PATH.stat().st_size > 20_000_000:
        size_mb = DE440S_PATH.stat().st_size / (1024 * 1024)
        print(f"DE440s ya existe localmente ({size_mb:.1f} MB): {DE440S_PATH}")
        return

    print(f"Descargando efemérides NASA JPL DE440s desde {DE440S_URL}...")
    _download_file(DE440S_URL, DE440S_PATH, timeout=180)
    size_mb = DE440S_PATH.stat().st_size / (1024 * 1024)
    print(f"DE440s guardado correctamente ({size_mb:.1f} MB): {DE440S_PATH}")


def _discover_svs_milkyway_url() -> tuple[str, str]:
    """
    Inspecciona la página oficial de NASA SVS #4851 y selecciona la textura
    celeste (ICRS, no galáctica `_gal`) más adecuada en 4K.
    Prioriza `starmap_2020_4k.jpg` o `starmap_2020_4k_print.jpg` (o EXR si aplica).
    """
    req = urllib.request.Request(SVS_PAGE_URL, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30, context=SSL_CONTEXT) as response:
        html = response.read().decode("utf-8", errors="replace")

    # Extraer todos los enlaces a archivos dentro de /vis/a000000/a004800/a004851/
    matches = re.findall(
        r'(?:https://svs\.gsfc\.nasa\.gov)?(/vis/a000000/a004800/a004851/[^"\'\s<>]+)',
        html,
    )
    unique_paths = sorted(set(matches))

    # Prioridad de archivos en coordenadas celestes ICRS (sin "_gal" ni miniaturas "searchweb"/"thm"):
    # 1. starmap_2020_4k_print.jpg o starmap_2020_4k.jpg (4096x2048 cielo oscuro en coordenadas ICRS)
    # 2. milkyway_2020_4k.exr (solo Vía Láctea sin estrellas brillantes)
    # 3. starmap_2020_4k.exr
    def _is_full_celestial(path: str) -> bool:
        low = path.lower()
        return "_gal" not in low and "searchweb" not in low and "thm" not in low

    candidates = [
        ("jpg", lambda p: _is_full_celestial(p) and "starmap_2020_4k" in p and p.endswith((".jpg", ".jpeg", ".png"))),
        ("exr", lambda p: _is_full_celestial(p) and "milkyway_2020_4k" in p and p.endswith(".exr")),
        ("exr", lambda p: _is_full_celestial(p) and "starmap_2020_4k" in p and p.endswith(".exr")),
    ]

    for kind, predicate in candidates:
        for path in unique_paths:
            if predicate(path):
                return f"{SVS_BASE_URL}{path}", kind

    raise RuntimeError(
        "No se encontró un archivo 4K en coordenadas celestes en NASA SVS #4851. "
        f"Rutas detectadas: {unique_paths[:15]}"
    )


def _optimize_texture(src_path: Path, is_exr: bool, out_path: Path, width: int, height: int, quality: int) -> None:
    """Convierte y optimiza la textura NASA SVS a WebP usando cwebp (y ffmpeg para EXR si aplica)."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cwebp = shutil.which("cwebp")
    ffmpeg = shutil.which("ffmpeg")

    if not is_exr and cwebp:
        cmd = [
            cwebp,
            "-quiet",
            "-q", str(quality),
            "-resize", str(width), str(height),
            str(src_path),
            "-o", str(out_path),
        ]
        subprocess.run(cmd, check=True)
        return

    if not ffmpeg:
        raise RuntimeError("Se requiere 'cwebp' o 'ffmpeg' para optimizar la textura a WebP.")

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_png = Path(tmpdir) / "frame.png"
        vf = (
            f"scale={width}:{height}:flags=lanczos,"
            "eq=brightness=0.01:contrast=1.18:gamma=1.35:saturation=1.12"
            if is_exr
            else f"scale={width}:{height}:flags=lanczos"
        )
        cmd_ff = [ffmpeg, "-y"]
        if is_exr:
            cmd_ff += ["-apply_trc", "iec61966_2_1"]
        cmd_ff += ["-i", str(src_path), "-vf", vf, "-frames:v", "1", str(tmp_png)]
        subprocess.run(cmd_ff, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

        if cwebp:
            subprocess.run(
                [cwebp, "-quiet", "-q", str(quality), str(tmp_png), "-o", str(out_path)],
                check=True,
            )
        else:
            subprocess.run(
                [ffmpeg, "-y", "-i", str(tmp_png), "-frames:v", "1", "-c:v", "libwebp", "-quality", str(quality), str(out_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
            )


def fetch_svs_milkyway() -> None:
    """Descarga la textura celeste de NASA SVS #4851 y genera versiones WebP 2K y 1K."""
    if MW_2K_PATH.exists() and MW_1K_PATH.exists():
        print(f"Texturas NASA SVS ya existen: {MW_2K_PATH.name} y {MW_1K_PATH.name}")
        return

    url, kind = _discover_svs_milkyway_url()
    print(f"Descargando textura NASA SVS #4851 ({kind}): {url}")

    with tempfile.TemporaryDirectory() as tmpdir:
        raw_file = Path(tmpdir) / Path(url).name
        _download_file(url, raw_file, timeout=180)
        is_exr = kind == "exr"

        _optimize_texture(raw_file, is_exr, MW_2K_PATH, width=2048, height=1024, quality=84)
        _optimize_texture(raw_file, is_exr, MW_1K_PATH, width=1024, height=512, quality=80)

    print(
        f"Texturas guardadas: {MW_2K_PATH.name} ({MW_2K_PATH.stat().st_size / 1024:.1f} KB), "
        f"{MW_1K_PATH.name} ({MW_1K_PATH.stat().st_size / 1024:.1f} KB)"
    )


def main() -> None:
    fetch_de440s()
    fetch_svs_milkyway()


if __name__ == "__main__":
    main()
