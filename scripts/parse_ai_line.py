#!/usr/bin/env python3
"""
Parse an Assetto Corsa AI line (fast_lane.ai, format version 7) into the JSON
the Lap Explorer loads.

Usage:
    python scripts/parse_ai_line.py path/to/fast_lane.ai public/data/nordschleife.json --name "Nürburgring Nordschleife"

File layout (little-endian):
    int32 version (7), int32 count, int32 _, int32 _
    count x { float x, y, z; float length; int32 id }          -- the line itself
    int32 extraCount
    extraCount x 18 floats:
        speed, gas, brake, obsoleteLatG, radius, sideLeft, sideRight, camber,
        direction, normalX, normalY, normalZ, length, forwardX, forwardY,
        forwardZ, tag, grade

AC's world is left-handed: x east-ish, y UP, z forward.  We keep the app's
"path frame" as (x, z) for the horizontal plane and y as height; the renderer
maps that to three.js as (x, y, -z), which preserves turn directions.

sideLeft / sideRight are the distances from the AI line to the track edges,
which is exactly what we need to extrude the road surface.
"""
import json
import struct
import sys


def parse(path):
    data = open(path, "rb").read()
    version, count, _, _ = struct.unpack_from("<iiii", data, 0)
    assert version == 7, f"unexpected AI line version {version}"
    off = 16
    pts = []
    for _ in range(count):
        x, y, z, length, _idx = struct.unpack_from("<ffffi", data, off)
        off += 20
        pts.append((x, y, z, length))
    extra_count, = struct.unpack_from("<i", data, off)
    off += 4
    extras = []
    for _ in range(extra_count):
        extras.append(struct.unpack_from("<18f", data, off))
        off += 72
    return pts, extras


def main():
    src, dst = sys.argv[1], sys.argv[2]
    name = "Track"
    if "--name" in sys.argv:
        name = sys.argv[sys.argv.index("--name") + 1]
    every = 2  # keep every Nth point (~3 m spacing for the Nordschleife)

    pts, extras = parse(src)
    out = []
    for i in range(0, len(pts), every):
        x, y, z, s = pts[i]
        e = extras[i]
        out.append([
            round(x, 2), round(z, 2), round(y, 2), round(s, 1),
            round(e[5], 2), round(e[6], 2), round(e[0], 1),
        ])
    doc = {
        "name": name,
        "source": "Assetto Corsa AI line (fast_lane.ai)",
        "length": round(pts[-1][3], 1),
        "columns": ["x", "y", "h", "s", "wl", "wr", "aiSpeed"],
        "points": out,
    }
    json.dump(doc, open(dst, "w"), separators=(",", ":"))
    print(f"wrote {len(out)} points, lap {doc['length']} m -> {dst}")


if __name__ == "__main__":
    main()
