"""Ảnh xem thử cho chủ game: cả phố 2x và ba khung cỡ điện thoại, nhân vật đứng đúng chỗ.

Chỉ để xem; game tự vẽ nhân vật, bóng và thứ tự trước sau.
"""
import json

from PIL import Image, ImageDraw

import chars
from build import PREVIEW, ROOT, T

VIEW = (130, 282)                         # phần nhìn thấy trên iPhone (ảnh gốc), phóng 6 lần
SHOTS = {"crop_album_shop": (16.0, 7.0), "crop_crossing": (16.5, 11.0), "crop_cafe_queue": (17.0, 16.5)}
# người qua đường đứng thử: (kiểu, ô x, ô y, hướng, khung)
WALKERS = [
    (0, 5, 8, "right", 1), (1, 22, 7, "down", 0), (4, 11, 8, "down", 1), (5, 29, 8, "left", 1),
    (3, 19, 11, "up", 1), (2, 22, 11, "left", 1), (5, 6, 11, "down", 2), (0, 11, 14, "up", 2),
    (4, 27, 16, "left", 0), (1, 10, 19, "right", 1), (3, 22, 19, "left", 1), (2, 3, 18, "right", 1),
    (0, 14, 24, "right", 1), (5, 24, 25, "left", 1), (2, 16, 27, "down", 1), (4, 8, 30, "right", 2),
    (1, 23, 29, "left", 1), (3, 28, 30, "up", 1),
]


def actors(area):
    cast = json.loads((ROOT / "content" / "walk" / "cast.json").read_text(encoding="utf-8"))
    rows = {name: spec for name, spec in chars.SHEET}
    out = [(rows["you"], area["spots"][cast["start"]], "down", 0)]
    out += [(rows[p["sprite"]], area["spots"][p["spot"]], p["facing"], 0) for p in cast["people"]]
    out += [(chars.PASSERS[i], (x, y), d, f) for i, x, y, d, f in WALKERS]
    return out


def scene(area, base, over):
    img = base.copy()
    for spec, (x, y), d, f in sorted(actors(area), key=lambda a: a[1][1]):
        cx, feet = x * T + 8, y * T + 13
        shade = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(shade).ellipse([cx - 8, feet - 2, cx + 7, feet + 2], fill=(40, 25, 55, 56))
        img.alpha_composite(shade)
        sprite = chars.sprite(spec, d, f)
        img.alpha_composite(sprite, (cx - chars.CX, feet - chars.FEET))
    img.alpha_composite(over)
    return img


def make(area, base, over, sheet):
    if area["id"] != "town.street":
        return
    full = scene(area, base, over)
    full.resize((full.width * 2, full.height * 2), Image.NEAREST).convert("RGB").save(
        PREVIEW / "street_full.png", optimize=True)
    for name, (tx, ty) in SHOTS.items():
        left = max(0, min(full.width - VIEW[0], int(tx * T) - VIEW[0] // 2))
        top = max(0, min(full.height - VIEW[1], int(ty * T) - VIEW[1] // 2))
        crop = full.crop((left, top, left + VIEW[0], top + VIEW[1]))
        crop.resize((780, VIEW[1] * 6), Image.NEAREST).crop((0, 0, 780, 1688)).convert("RGB").save(
            PREVIEW / f"{name}.png", optimize=True)
