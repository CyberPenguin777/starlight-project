"""
Exporta los catálogos estáticos de Starlight desde Python hacia JSON compacto
para empaquetarlos directamente dentro de Next.js (`sky_web/src/data/`):

1. `hipparcos.json`        : 8 874 estrellas ordenadas por brillo en formato columnar.
2. `constellations.json`   : 893 vértices y 89 centroides esféricos ICRS.
3. `celestial_curves.json` : 96 puntos de la eclíptica y 96 del ecuador galáctico.

Uso:
    .venv/bin/python scripts/export_ts_catalog.py
"""

import json
from pathlib import Path
import sys
import numpy as np

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from sky_backend.constellations import load_constellation_geometry
from sky_backend.projection import _ecliptic_unit_xyz, _galactic_plane_unit_xyz
from sky_backend.stars import load_star_catalog

OUT_DIR = ROOT_DIR / "sky_web" / "src" / "data"


def export_hipparcos() -> Path:
    cat = load_star_catalog()
    eq = cat["eq_xyz"]
    names_map: dict[str, str] = {}
    for hip, name in zip(cat["hip"].tolist(), cat["names"].tolist()):
        if name:
            names_map[str(hip)] = name

    payload = {
        "hip": cat["hip"].tolist(),
        "mag": np.round(cat["vmag"].astype(np.float64), 2).tolist(),
        "bv": np.round(cat["bv"].astype(np.float64), 2).tolist(),
        "x": np.round(eq[:, 0], 5).tolist(),
        "y": np.round(eq[:, 1], 5).tolist(),
        "z": np.round(eq[:, 2], 5).tolist(),
        "names": names_map,
    }
    out = OUT_DIR / "hipparcos.json"
    out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return out


def export_constellations() -> Path:
    geom = load_constellation_geometry()
    v = geom["vertex_eq_xyz"]
    c = geom["centroid_eq_xyz"]
    payload = {
        "vx": np.round(v[:, 0], 5).tolist(),
        "vy": np.round(v[:, 1], 5).tolist(),
        "vz": np.round(v[:, 2], 5).tolist(),
        "cx": np.round(c[:, 0], 5).tolist(),
        "cy": np.round(c[:, 1], 5).tolist(),
        "cz": np.round(c[:, 2], 5).tolist(),
        "records": [
            {
                "id": rec["id"],
                "name": rec["name"],
                "centroidIndex": rec["centroid_index"],
                "segments": [[s, e] for s, e in rec["segments"]],
            }
            for rec in geom["records"]
        ],
    }
    out = OUT_DIR / "constellations.json"
    out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return out


def export_curves() -> Path:
    ecl = _ecliptic_unit_xyz(96)
    gal = _galactic_plane_unit_xyz(96)
    payload = {
        "ecliptic": {
            "x": np.round(ecl[:, 0], 5).tolist(),
            "y": np.round(ecl[:, 1], 5).tolist(),
            "z": np.round(ecl[:, 2], 5).tolist(),
        },
        "galactic": {
            "x": np.round(gal[:, 0], 5).tolist(),
            "y": np.round(gal[:, 1], 5).tolist(),
            "z": np.round(gal[:, 2], 5).tolist(),
        },
    }
    out = OUT_DIR / "celestial_curves.json"
    out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for fn in (export_hipparcos, export_constellations, export_curves):
        path = fn()
        print(f"Exportado {path.name}: {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
