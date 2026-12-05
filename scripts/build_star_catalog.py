"""
Generador reproducible del catálogo estelar local (Hipparcos Vmag <= 6.5).

Intenta descargar el catálogo oficial desde VizieR TAP (CDS Estrasburgo) y,
si el servidor remoto no responde a tiempo, usa automáticamente el espejo
Hipparcos en GeoJSON de `ofrohn/d3-celestial` (`stars.8.json` filtrado a
Vmag <= 6.5). Guarda los arreglos vectorizados NumPy en `sky_backend/data/hipparcos.npz`.

Uso:
    python scripts/build_star_catalog.py
"""

import csv
import io
import json
from pathlib import Path
import urllib.parse
import urllib.request
import numpy as np

MAG_LIMIT = 6.5
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "sky_backend" / "data" / "hipparcos.npz"
D3_CELESTIAL_STARS_URL = "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.8.json"
USER_AGENT = "StarlightCatalogBuilder/2.0 (+https://github.com/CyberPenguin777)"

# Nombres propios IAU de estrellas brillantes mapeados por identificador HIP
BRIGHT_STAR_NAMES = {
    32349: "Sirius",
    30438: "Canopus",
    71683: "Rigil Kentaurus",
    69673: "Arcturus",
    91262: "Vega",
    24608: "Capella",
    24436: "Rigel",
    37279: "Procyon",
    27989: "Betelgeuse",
    7588: "Achernar",
    68702: "Hadar",
    97649: "Altair",
    60718: "Acrux",
    21421: "Aldebaran",
    80763: "Antares",
    65474: "Spica",
    37826: "Pollux",
    113368: "Fomalhaut",
    102098: "Deneb",
    62434: "Mimosa",
    49669: "Regulus",
    33579: "Adhara",
    36850: "Castor",
    85927: "Shaula",
    25336: "Bellatrix",
    25428: "Elnath",
    45238: "Miaplacidus",
    26311: "Alnilam",
    109268: "Alnair",
    62956: "Alioth",
    15863: "Mirfak",
    54061: "Dubhe",
    34444: "Wezen",
    90185: "Kaus Australis",
    41037: "Avior",
    67301: "Alkaid",
    28360: "Menkalinan",
    82273: "Atria",
    31681: "Alhena",
    100751: "Peacock",
    11767: "Polaris",
    26727: "Alnitak",
    25930: "Mintaka",
    27366: "Saiph",
    46390: "Alphard",
    9884: "Hamal",
    57632: "Denebola",
    113963: "Markab",
    677: "Alpheratz",
    5447: "Mirach",
    9640: "Almach",
    14576: "Algol",
    3179: "Schedar",
    746: "Caph",
    86032: "Rasalhague",
    53910: "Merak",
    58001: "Phecda",
    65378: "Mizar",
}


def _pack_catalog(
    hips: list[int],
    ras: list[float],
    decs: list[float],
    mags: list[float],
    bvs: list[float],
) -> dict[str, np.ndarray]:
    """Ordena por brillo y precalcula los vectores unitarios ICRS (x, y, z)."""
    order = np.argsort(np.array(mags, dtype=np.float32))
    hip_arr = np.array(hips, dtype=np.int32)[order]
    ra_arr = (np.array(ras, dtype=np.float64)[order]) % 360.0
    dec_arr = np.array(decs, dtype=np.float64)[order]
    mag_arr = np.array(mags, dtype=np.float32)[order]
    bv_arr = np.clip(np.array(bvs, dtype=np.float32)[order], -0.4, 2.2)

    ra_rad = np.deg2rad(ra_arr)
    dec_rad = np.deg2rad(dec_arr)
    cos_dec = np.cos(dec_rad)
    eq_xyz = np.column_stack((
        cos_dec * np.cos(ra_rad),
        cos_dec * np.sin(ra_rad),
        np.sin(dec_rad),
    )).astype(np.float64)

    names_arr = np.array([BRIGHT_STAR_NAMES.get(int(h), "") for h in hip_arr], dtype="U20")

    return {
        "hip": hip_arr,
        "ra_deg": ra_arr,
        "dec_deg": dec_arr,
        "vmag": mag_arr,
        "bv": bv_arr,
        "eq_xyz": eq_xyz,
        "names": names_arr,
    }


def _fetch_from_vizier_tap(mag_limit: float) -> dict[str, np.ndarray]:
    """Descarga Hipparcos desde el servicio ADQL TAP de VizieR."""
    adql = (
        'SELECT HIP, RAICRS, DEICRS, Vmag, "B-V" '
        'FROM "I/239/hip_main" '
        f"WHERE Vmag <= {mag_limit} AND RAICRS IS NOT NULL AND DEICRS IS NOT NULL"
    )
    url = "https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync?" + urllib.parse.urlencode({
        "REQUEST": "doQuery",
        "LANG": "ADQL",
        "FORMAT": "csv",
        "QUERY": adql,
    })
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=15) as response:
        raw_text = response.read().decode("utf-8", errors="replace")

    hips, ras, decs, mags, bvs = [], [], [], [], []
    for row in csv.DictReader(io.StringIO(raw_text)):
        try:
            hip = int(row["HIP"].strip())
            ra = float(row["RAICRS"].strip())
            dec = float(row["DEICRS"].strip())
            vmag = float(row["Vmag"].strip())
            bv_str = (row.get("B-V") or "").strip()
            bv = float(bv_str) if bv_str else 0.35
        except (ValueError, KeyError, AttributeError):
            continue
        hips.append(hip)
        ras.append(ra)
        decs.append(dec)
        mags.append(vmag)
        bvs.append(bv)

    if not hips:
        raise RuntimeError("VizieR TAP no devolvió filas válidas.")
    return _pack_catalog(hips, ras, decs, mags, bvs)


def _fetch_from_d3_celestial(mag_limit: float) -> dict[str, np.ndarray]:
    """Descarga el catálogo Hipparcos empaquetado de d3-celestial filtrado hasta mag_limit."""
    req = urllib.request.Request(D3_CELESTIAL_STARS_URL, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as response:
        payload = json.loads(response.read().decode("utf-8"))

    hips, ras, decs, mags, bvs = [], [], [], [], []
    for feat in payload.get("features", []):
        props = feat.get("properties", {})
        coords = feat.get("geometry", {}).get("coordinates", [])
        if len(coords) < 2:
            continue
        try:
            vmag = float(props["mag"])
            if vmag > mag_limit:
                continue
            hip = int(feat.get("id", 0))
            ra = float(coords[0])
            dec = float(coords[1])
            bv_raw = props.get("bv")
            bv = float(bv_raw) if bv_raw not in (None, "") else 0.35
        except (ValueError, KeyError, TypeError):
            continue
        hips.append(hip)
        ras.append(ra)
        decs.append(dec)
        mags.append(vmag)
        bvs.append(bv)

    if not hips:
        raise RuntimeError("El espejo de d3-celestial no devolvió estrellas válidas.")
    return _pack_catalog(hips, ras, decs, mags, bvs)


def main() -> None:
    print(f"Construyendo catálogo Hipparcos local (Vmag <= {MAG_LIMIT})...")
    try:
        catalog = _fetch_from_vizier_tap(MAG_LIMIT)
        source = "VizieR TAP (I/239/hip_main)"
    except Exception as exc:
        print(f"VizieR TAP no disponible ({exc}); usando espejo Hipparcos d3-celestial...")
        catalog = _fetch_from_d3_celestial(MAG_LIMIT)
        source = "Hipparcos mirror (d3-celestial stars.8.json)"

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(OUTPUT_PATH, **catalog)
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Catálogo guardado en {OUTPUT_PATH} desde {source}: {len(catalog['hip'])} estrellas ({size_kb:.1f} KB).")


if __name__ == "__main__":
    main()
