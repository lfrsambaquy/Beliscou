#!/usr/bin/env python3
"""Draw geo.json, the map used where tiles are blocked. Run it only to change the map: pip install shapely, then python3 artifact/geo.py

Every polygon is a list of rings of [lng, lat]; the first ring is the outline and the rest are holes. What no polygon covers is water.
"""
import json, urllib.request
from pathlib import Path

import shapely
from shapely.geometry import box, shape

EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
TOWNS = "https://raw.githubusercontent.com/tbrugz/geodata-br/master/geojson/geojs-43-mun.json"   # 43 is Rio Grande do Sul
FRAME = box(-60, -36, -47, -25.5)
ROUGH_COAST = box(-59, -36, -49.9, -29.4)   # Natural Earth's Brazil is too coarse here and would cover the lagoons


def features(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)["features"]


def polygons(g):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area > 2e-5]


def line(coords):
    return [[round(x, 3), round(y, 3)] for x, y in coords]


def rings(p):
    return [line(p.exterior.coords), *[line(i.coords) for i in p.interiors if shapely.Polygon(i).area > 1e-3]]


def main():
    towns = [shapely.make_valid(shape(f["geometry"])) for f in features(TOWNS)]
    towns = shapely.coverage_simplify(shapely.set_precision(towns, 1e-5), .012)   # neighbours keep the same border
    state = shapely.union_all([t.buffer(1e-4) for t in towns])

    around = {}
    for f in features(EARTH + "ne_10m_admin_0_countries.geojson"):
        if f["properties"].get("ADM0_A3") in ("ARG", "URY", "PRY", "BRA"):
            around[f["properties"]["ADM0_A3"]] = shapely.make_valid(shape(f["geometry"])).intersection(FRAME)
    around["BRA"] = around["BRA"].difference(ROUGH_COAST)
    near = [p for g in around.values() for p in polygons(g.simplify(.015).difference(state))]
    lake = [p for f in features(EARTH + "ne_10m_lakes.geojson") if f["properties"].get("name") == "Lagoa Mirim"
            for p in polygons(shape(f["geometry"]).simplify(.01))]
    borders = shapely.line_merge(shapely.union_all([t.boundary for t in towns]))   # each border once

    out = dict(credit="IBGE (geodata-br), Natural Earth", near=[rings(p) for p in near], state=[rings(p) for p in polygons(state.simplify(.004))],
               lake=[rings(p) for p in lake], borders=[line(b.coords) for b in getattr(borders, "geoms", [borders])])
    Path(__file__).with_name("geo.json").write_text(json.dumps(out, separators=(",", ":")))
    print({k: len(v) for k, v in out.items() if k != "credit"})


if __name__ == "__main__":
    main()
