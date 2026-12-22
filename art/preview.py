"""Ảnh xem thử cho chủ game: cả khu phố và bốn khung đúng cỡ iPhone 390x844, nhân vật đứng đúng chỗ.

Chỉ để xem; game tự vẽ nhân vật, bóng và thứ tự trước sau.
"""
import json

from PIL import Image, ImageDraw

import chars
from build import PREVIEW, ROOT

T = 16
ZOOM, SCREEN = 5, (1170, 2532)            # 390x844 ở 3x, tầm nhìn 14 ô: mỗi điểm ảnh gốc là 5 điểm máy
# tâm khung, tính bằng ô
SHOTS = {
    "town_residential": (14.5, 14.0),
    "town_food_street": (39.0, 14.0),
    "town_fan_plaza": (8.5, 33.0),
    "town_bus_terminal": (56.5, 55.0),
}
# người đi đường đứng thử ở các điểm thật của tuyến: (spot, kiểu, hướng, khung)
WALKERS = [
    ("residential.1", 0, "right", 1), ("residential.2", 3, "left", 1), ("residential.3", 2, "up", 2),
    ("residential.4", 4, "right", 2), ("house-1-door", 1, "down", 0), ("house-4-door", 5, "up", 0),
    ("garden.2", 0, "down", 0), ("garden.1", 3, "right", 1),
    ("food-street.1", 1, "right", 1), ("food-street.2", 4, "left", 1), ("food-street.3", 2, "left", 2),
    ("food-street.4", 5, "right", 2), ("noodle-door", 0, "up", 0), ("chicken-door", 3, "down", 0),
    ("fan-plaza.1", 2, "right", 1), ("fan-plaza.2", 4, "down", 0), ("fan-plaza.3", 0, "left", 1),
    ("fan-plaza.4", 1, "up", 2), ("fan-plaza.5", 5, "right", 0), ("cross-west.6", 3, "down", 1),
    ("terminal-door", 5, "up", 0), ("terminal.1", 2, "down", 1), ("terminal.2", 0, "down", 2),
    ("terminal.3", 1, "up", 1), ("terminal.4", 4, "right", 1),
    ("east-square.1", 1, "down", 0), ("east-square.3", 2, "left", 1), ("east-shops.1", 4, "down", 0),
    ("east-shops.3", 5, "left", 1), ("post-door", 0, "up", 0), ("park.1", 3, "right", 1), ("park.4", 1, "left", 1),
    ("pond.2", 2, "down", 0), ("park-south.2", 4, "right", 2), ("far-pavement.1", 5, "right", 1),
    ("street-north.1", 0, "right", 1), ("street-south.2", 2, "left", 1),
]


def actors(area):
    cast = json.loads((ROOT / "content" / "walk" / "cast.json").read_text(encoding="utf-8"))
    rows = {name: spec for name, spec in chars.SHEET}
    out = [(rows["you"], area["spots"][cast["start"]], "down", 0)]
    out += [(rows[p["sprite"]], area["spots"][p["spot"]], p["facing"], 0) for p in cast["people"]]
    out += [(chars.PASSERS[i], area["spots"][s], d, f) for s, i, d, f in WALKERS if s in area["spots"]]
    return out


def scene(area, base, over):
    img = base.copy()
    for spec, (x, y), d, f in sorted(actors(area), key=lambda a: a[1][1]):
        cx, feet = x * T + 8, y * T + 13
        shade = Image.new("RGBA", (16, 5), (0, 0, 0, 0))
        ImageDraw.Draw(shade).ellipse([0, 0, 15, 4], fill=(40, 25, 55, 56))
        img.alpha_composite(shade, (cx - 8, feet - 2))
        img.alpha_composite(chars.sprite(spec, d, f), (cx - chars.CX, feet - chars.FEET))
    img.alpha_composite(over)
    return img


def crop(full, tx, ty):
    """Một màn iPhone quanh ô (tx, ty), phóng nguyên 5 lần như trong game."""
    w, h = -(-SCREEN[0] // ZOOM), -(-SCREEN[1] // ZOOM)
    left = max(0, min(full.width - w, int(tx * T) - w // 2))
    top = max(0, min(full.height - h, int(ty * T) - h // 2))
    part = full.crop((left, top, left + w, top + h))
    return part.resize((w * ZOOM, h * ZOOM), Image.NEAREST).crop((0, 0, *SCREEN))


def make(area, base, over, sheet):
    if area["id"] != "town.street":
        return
    full = scene(area, base, over)
    full.convert("RGB").save(PREVIEW / "town_full.png", optimize=True)
    for name, (tx, ty) in SHOTS.items():
        crop(full, tx, ty).convert("RGB").save(PREVIEW / f"{name}.png", optimize=True)
