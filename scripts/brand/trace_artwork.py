"""
Vectorises the artwork that the certificate and Instagram Story need but that
was not supplied as vector files, and writes lib/brand/artwork.ts.

Sources (see docs in lib/brand/artwork.ts):
  - PEP Running Box mark ......... EXAMPLES/Certificado · participante (2x)
  - Macor mark ................... EXAMPLES/Historia de Instagram · participante (2x)
  - Operation Smile globe ........ public/branding/operation-smile-ccs.png
  - Fundación Operación Sonrisa
    Bolivia (ink + red layers) ... assets/os-bolivia-source.jpg
  - Infinity sign ("Sonrisas
    Infinitas") .................. EXAMPLES/Historia de Instagram · participante (2x)
  - 5K route map layers .......... EXAMPLES/Historia de Instagram · participante (2x),
                                   the organizer's drawing of the official route
                                   ("el RECORRIDO" post)

Dev-only tool, not part of the build. Needs Python 3 with
`pip install potracer pillow numpy scipy`. Run from the repo root:

    python3 scripts/brand/trace_artwork.py

Replace a traced mark with the official vector file as soon as the organizer
supplies it (keep the export name and update the size).
"""
import json
import math
import os
import sys

import numpy as np
import potrace
from PIL import Image
from scipy.ndimage import distance_transform_edt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CERT = os.path.join(ROOT, "EXAMPLES", "Certificado · participante (A4 horizontal)@2x.png")
STORY = os.path.join(ROOT, "EXAMPLES", "Historia de Instagram · participante (1080×1920)@2x.png")
OUT = os.path.join(ROOT, "lib", "brand", "artwork.ts")


def load(path, box=None, mode="RGB"):
    im = Image.open(path).convert(mode)
    return im.crop(box) if box else im


def up(im, k):
    return im.resize((im.width * k, im.height * k), Image.BICUBIC)


def fmt(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def trace(mask, scale, ox=0.0, oy=0.0, turdsize=8, alphamax=1.0, opttolerance=0.2):
    """mask: 2-D bool array. Returns an SVG path in units = px * scale, shifted by (-ox, -oy)."""
    bm = potrace.Bitmap(~mask)  # potracer fills the False pixels
    try:
        plist = bm.trace(turdsize=turdsize, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=alphamax, opticurve=True, opttolerance=opttolerance)
    except ValueError:  # potracer's curve optimiser can hit a math domain error; trace without it
        plist = bm.trace(turdsize=turdsize, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=alphamax, opticurve=False)
    P = lambda p: f"{fmt(p.x * scale - ox)} {fmt(p.y * scale - oy)}"
    out = []
    for curve in plist:
        out.append("M" + P(curve.start_point))
        for seg in curve.segments:
            if seg.is_corner:
                out.append("L" + P(seg.c) + "L" + P(seg.end_point))
            else:
                out.append("C" + P(seg.c1) + " " + P(seg.c2) + " " + P(seg.end_point))
        out.append("Z")
    return "".join(out)


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def logo(masks, k, height=100.0):
    """Several layer masks of one logo (same canvas): crop to the union bbox and scale to `height` units."""
    union = np.zeros_like(masks[0])
    for m in masks:
        union |= m
    x0, y0, x1, y1 = bbox(union)
    s = height / (y1 - y0)
    layers = [trace(m[y0:y1, x0:x1], s) for m in masks]
    return {"width": round((x1 - x0) * s, 2), "height": height, "layers": layers}


def lum(a):
    return a.astype(int).sum(2)


def main():
    art = {}

    # PEP Running Box: black on white, certificate footer.
    im = up(load(CERT, (322, 1408, 462, 1480)), 8)
    a = np.asarray(im).astype(int)
    art["PEP"] = logo([lum(a) < 3 * 130], 8)

    # Macor: white on the story's charcoal.
    im = up(load(STORY, (1722, 3405, 2022, 3485)), 6)
    a = np.asarray(im).astype(int)
    art["MACOR"] = logo([a.min(2) > 140], 6)

    # Infinity sign: yellow on charcoal.
    im = up(load(STORY, (1318, 366, 1502, 454)), 6)
    a = np.asarray(im).astype(int)
    art["INFINITY"] = logo([(a[:, :, 0] > 150) & (a[:, :, 2] < 120)], 6)

    # Operation Smile globe (left part of the Operation Smile CCS logo), alpha + gold hue.
    im = load(os.path.join(ROOT, "public", "branding", "operation-smile-ccs.png"), (0, 0, 236, 261), "RGBA")
    im = up(im, 4)
    a = np.asarray(im).astype(int)
    gold = (a[:, :, 3] > 110) & (a[:, :, 0] > a[:, :, 2] + 60)
    art["OS_GLOBE"] = logo([gold], 4)

    # Fundación Operación Sonrisa Bolivia: blue layer (drawn in ink, as on the certificate) and red layer.
    im = up(load(os.path.join(ROOT, "assets", "os-bolivia-source.jpg")), 2)
    a = np.asarray(im).astype(int)
    blue = (a[:, :, 2] > a[:, :, 0] + 90) & (a[:, :, 2] > 120)
    red = (a[:, :, 0] > a[:, :, 2] + 70) & (a[:, :, 0] > a[:, :, 1] + 70)
    art["OS_BOLIVIA"] = logo([blue, red], 2)

    # 5K route map, panel-local story units (the 2x reference / 2), panel origin at (144, 599) 2x px.
    px0, py0, px1, py1 = 144, 599, 2016, 1801
    K = 2
    im = up(load(STORY, (px0, py0, px1, py1)), K)
    a = np.asarray(im).astype(int)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    sx, sy = xx / K + px0, yy / K + py0  # reference 2x coordinates

    # Areas that are not map: the bib (and its shadow), the badge, and the panel's text labels.
    def inside(poly):
        n = len(poly)
        res = np.zeros((h, w), bool)
        for i in range(n):
            (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
            cond = ((y1 > sy) != (y2 > sy)) & (sx < (x2 - x1) * (sy - y1) / ((y2 - y1) or 1e-9) + x1)
            res ^= cond
        return res

    keep = ~inside([(1160, 1205), (2100, 1300), (2100, 1900), (1120, 1900)])
    ground = keep.copy()  # streets and parks run under the labels
    keep &= ~((sx > 450) & (sx < 1150) & (sy > 680) & (sy < 728))  # PEP RUNNING · SALIDA / META
    keep &= ~((sx > 1170) & (sy > 655) & (sy < 765))  # RECORRIDO · 5 km / location line

    L = lum(a)
    yellow = (a[:, :, 0] > 170) & (a[:, :, 1] > 140) & (a[:, :, 2] < 140) & keep
    white = (a.min(2) > 150) & keep & (sx < 700) & (sy < 820)
    green = (a[:, :, 1] - a[:, :, 2] > 13) & (L < 260) & ground & ~yellow
    street = (L > 150) & (L < 300) & (np.abs(a[:, :, 0] - a[:, :, 2]) < 9) & ground & ~yellow & ~white

    # Casing: dilate yellow ∪ white by ~6 reference px (the dark outline that hides grid and streets).
    def dilate(m, r):
        return distance_transform_edt(~m) <= r

    casing = dilate(yellow | white, 6.5 * K) & keep
    labels = ((sx > 450) & (sx < 1150) & (sy > 680) & (sy < 728)) | ((sx > 1170) & (sy > 655) & (sy < 765))
    halo = dilate((a.min(2) > 120) & labels, 3 * K)
    street &= ~halo
    green &= ~halo
    s = 1 / (2 * K)
    art["ROUTE_5K"] = {
        "width": round((px1 - px0) / 2, 2),
        "height": round((py1 - py0) / 2, 2),
        "green": trace(green, s, turdsize=60),
        "streets": trace(street, s, turdsize=200),
        "casing": trace(casing, s, turdsize=40),
        "route": trace(yellow, s, turdsize=20),
        "start": trace(white, s, turdsize=10),
    }

    lines = [
        "/**",
        " * Vector artwork for the certificate and the Instagram Story, traced by",
        " * scripts/brand/trace_artwork.py. GENERATED: do not edit by hand.",
        " *",
        " * The organizer has not supplied vector files for these marks; they are traced",
        " * from the supplied designs (EXAMPLES/) and logo files (public/branding, assets/).",
        " * Swap in the official SVGs when they arrive (same export names and sizes).",
        " *  - PEP: PEP Running Box (organizer), from the certificate reference.",
        " *  - MACOR: Macor (sponsor), from the Story reference.",
        " *  - OS_GLOBE: Operation Smile globe (Operation Smile CCS logo).",
        " *  - OS_BOLIVIA: Fundación Operación Sonrisa Bolivia, two layers [ink, red].",
        " *  - INFINITY: the ∞ of “Sonrisas Infinitas”.",
        " *  - ROUTE_5K: the 5K route map as drawn in the Story reference (the organizer's",
        " *    “el RECORRIDO” route), panel-local units of the 1080×1920 Story. The grid is",
        " *    generated in code (lib/certificates/story.ts).",
        " */",
        "",
    ]
    for key, val in art.items():
        lines.append(f"export const {key} = {json.dumps(val, ensure_ascii=False)} as const;")
        lines.append("")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    for key, val in art.items():
        size = sum(len(v) for v in val.values() if isinstance(v, str)) + sum(len(x) for x in val.get("layers", []))
        print(f"{key}: {val['width']}×{val['height']}  {size // 1024} KB", file=sys.stderr)


if __name__ == "__main__":
    main()
