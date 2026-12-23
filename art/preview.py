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


# ---------- stage 3: sáu ảnh ở cỡ iPhone 14 Pro Max (430x932 @3) ----------
BIG = (1290, 2796)
S3_ZOOM = 5                               # tầm nhìn mặc định của game trên máy này
NIGHT = (43, 34, 56, 255)


def label(img, x, y, text, size=56, color="#fff6e8", centre=False):
    """Chữ chú thích của ảnh xem thử (không nằm trong game): Dongle, có đủ dấu tiếng Việt."""
    from PIL import ImageFont

    font = ImageFont.truetype(str(ROOT / "art" / "fonts" / "Dongle-Regular.ttf"), size)
    d = ImageDraw.Draw(img)
    if centre:
        x -= int(d.textlength(text, font=font)) // 2
    d.text((x, y), text, font=font, fill=color)


def big(img, zoom):
    return img.resize((img.width * zoom, img.height * zoom), Image.NEAREST)


def s3_scene(assets, area, people, new=()):
    """Một phòng như game vẽ: nền, đồ mới, người, lớp che, đồ mới ở mặt trước kệ."""
    base = Image.open(assets / "area" / f"{area}.png").convert("RGBA")
    rows = dict(chars.SHEET)
    atlas = Image.open(assets / "s3" / "room.png").convert("RGBA")
    meta = json.loads((assets / "s3" / "room.json").read_text(encoding="utf-8"))

    def put(name):
        x, y, w, h = meta[name]["frame"]
        base.alpha_composite(atlas.crop((x, y, x + w, y + h)), tuple(meta[name]["at"]))

    for name in new:
        if not meta[name]["aboveOver"]:
            put(name)
    for who, (tx, ty), facing in sorted(people, key=lambda a: a[1][1]):
        cx, feet = tx * T + 8, ty * T + 13
        shade = Image.new("RGBA", (16, 5), (0, 0, 0, 0))
        ImageDraw.Draw(shade).ellipse([0, 0, 15, 4], fill=(40, 25, 55, 56))
        base.alpha_composite(shade, (cx - 8, feet - 2))
        base.alpha_composite(chars.sprite(rows[who], facing, 0), (cx - chars.CX, feet - chars.FEET))
    base.alpha_composite(Image.open(assets / "area" / f"{area}.over.png").convert("RGBA"))
    for name in new:
        if meta[name]["aboveOver"]:
            put(name)
    return base


def two_screens(top, bottom, names):
    """Hai cảnh trong một khung máy, mỗi điểm tranh phóng đúng như trong game."""
    out = Image.new("RGBA", BIG, NIGHT)
    y = 120
    for img, name in zip((top, bottom), names):
        label(out, BIG[0] // 2, y - 70, name, 64, centre=True)
        part = big(img, S3_ZOOM)
        out.alpha_composite(part, ((BIG[0] - part.width) // 2, y + 10))
        y += part.height + 150
    return out


def atlas_frame(assets, sheet, name):
    index = json.loads((assets / "s3" / "index.json").read_text(encoding="utf-8"))
    x, y, w, h = index[sheet]["frames"][name]
    return Image.open(assets / "s3" / index[sheet]["file"]).convert("RGBA").crop((x, y, x + w, y + h)), index[sheet]


MEMBERS = ("seoju", "yeoun", "hwimo", "dodam", "raon")


def s3_cards(assets):
    out = Image.new("RGBA", BIG, (243, 226, 232, 255))
    ink = "#4a2c44"
    label(out, 16, 0, "Card album (trái) và card đặt trước (phải)", 56, ink)
    for row, m in enumerate(MEMBERS):
        for col, v in enumerate(("std", "pob")):
            img = big(atlas_frame(assets, "cards.large", f"card.{m}.{v}")[0], 2)
            out.alpha_composite(img, (16 + col * 332, 74 + row * 466))

    def framed(name):
        card = atlas_frame(assets, "cards.large", "card.yeoun.std")[0]
        cover, info = atlas_frame(assets, "covers.large", name)
        dx, dy = info["offset"][name]
        both = Image.new("RGBA", (max(card.width - dx, cover.width), max(card.height - dy, cover.height)), (0, 0, 0, 0))
        both.alpha_composite(card, (-dx, -dy))
        both.alpha_composite(cover, (0, 0))
        return both

    for i, (img, text) in enumerate(((atlas_frame(assets, "cards.large", "back")[0], "mặt sau"),
                                     (atlas_frame(assets, "cards.large", "empty")[0], "ô trống"),
                                     (framed("sleeve"), "có sleeve"), (framed("toploader"), "trong toploader"))):
        x, y = 690 + (i % 2) * 300, 74 + (i // 2) * 540
        out.alpha_composite(big(img, 1) if i < 2 else img, (x + 30, y + 40))
        label(out, x + 120, y + 300, text, 52, ink, True)
    label(out, 990, 1150, "Card nhỏ (trong binder)", 52, ink, True)
    for row, m in enumerate(MEMBERS):
        for col, v in enumerate(("std", "pob")):
            out.alpha_composite(big(atlas_frame(assets, "cards.small", f"card.{m}.{v}")[0], 2),
                                (810 + col * 200, 1230 + row * 250))
    return out


def s3_album(assets):
    out = Image.new("RGBA", BIG, (214, 198, 226, 255))
    ink = "#4a2c44"
    names = (("sealed", "còn seal"), ("tear1", "xé 1"), ("tear2", "xé 2"), ("torn", "xé xong"), ("open", "mở nắp"))
    for i, (name, text) in enumerate(names):
        x, y = 60 + (i % 2) * 610, 30 + (i // 2) * 610
        out.alpha_composite(big(atlas_frame(assets, "album", name)[0], 5), (x, y))
        label(out, x + 280, y + 548, text, 56, ink, True)
    label(out, 950, 1290, "biểu tượng", 56, ink, True)
    for i, name in enumerate(("bag", "binder", "phone", "coin", "quest", "album", "sleeves", "toploader", "sticker", "note")):
        out.alpha_composite(big(atlas_frame(assets, "icons", name)[0], 5), (740 + (i % 4) * 110, 1370 + (i // 4) * 110))
    page, info = atlas_frame(assets, "binder", "page")
    shown = big(page, 2)                                         # trang và card nhỏ cùng độ mịn
    for member, at in info["slots"].items():
        if member == "extra":
            continue
        have = {"seoju": "std", "hwimo": "pob", "raon": "std"}.get(member)
        name = f"card.{member}.{have}" if have else "empty"
        shown.alpha_composite(big(atlas_frame(assets, "cards.small", name)[0], 2), (at[0] * 2, at[1] * 2))
    empty_bias = info["slots"]["yeoun"]                          # lỡ card bias: sticker nằm trên ô trống
    shown.alpha_composite(big(atlas_frame(assets, "binder", "slot.sticker")[0], 2), (empty_bias[0] * 2, empty_bias[1] * 2))
    out.alpha_composite(shown, (60, 1900))
    label(out, 560, 2100, "trang binder:", 60, ink)
    label(out, 560, 2160, "5 ô cho 5 thành viên,", 60, ink)
    label(out, 560, 2220, "ô thứ 6 cho bản card thứ hai", 60, ink)
    return out


def s3_people(assets):
    out = Image.new("RGBA", BIG, (233, 214, 200, 255))
    ink = "#4a2c44"
    sheet = Image.open(assets / "chars" / "street.png").convert("RGBA")
    order = [n for n, _ in chars.SHEET]
    who = [("tess", "Tess (giữ nguyên)"), ("keeper", "chủ tiệm"), ("trader.1", "đổi card 1"),
           ("trader.2", "đổi card 2"), ("trader.3", "đổi card 3"), ("trader.4", "đổi card 4"),
           ("trader.5", "đổi card 5"), ("trader.6", "đổi card 6"), ("passer.g", "qua đường g"),
           ("passer.h", "qua đường h"), ("passer.i", "qua đường i"), ("passer.j", "qua đường j")]

    def frame(name, col):
        y = order.index(name) * chars.CH
        return sheet.crop((col * chars.CW, y, (col + 1) * chars.CW, y + chars.CH))

    for i, (name, text) in enumerate(who):
        x, y = 20 + (i % 4) * 315, 40 + (i // 4) * 330
        out.alpha_composite(big(frame(name, 0), 7), (x + 60, y - 20))
        label(out, x + 150, y + 250, text, 52, ink, True)
    label(out, 645, 1070, "Cỡ thật trong game (xuống, ngang, lên):", 56, ink, True)
    for i, (name, _) in enumerate(who):
        x, y = 40 + (i % 3) * 420, 1150 + (i // 3) * 220
        for k, col in enumerate((0, 3, 6)):
            out.alpha_composite(big(frame(name, col), S3_ZOOM), (x + k * 130, y))
    label(out, 645, 2060, "Bóng đen (phân biệt bằng dáng):", 56, ink, True)
    for i, (name, _) in enumerate(who):
        x, y = 40 + (i % 6) * 210, 2150 + (i // 6) * 240
        out.alpha_composite(big(chars.silhouette(frame(name, 0)), S3_ZOOM), (x + 30, y))
    return out


def s3_clear(assets):
    out = Image.new("RGBA", BIG, NIGHT)
    at = atlas_frame(assets, "clear", "got")[1]["cardAt"]
    front = big(atlas_frame(assets, "clear", "got.front")[0], 3)
    y = 90
    for frame, card, text in (("got", "card.yeoun.std", "Có card (chữ do game viết lên dải băng)"),
                              ("miss", None, "Lỡ: ô trống, sticker và thư của Tess")):
        label(out, 645, y - 75, text, 60, centre=True)
        part = big(atlas_frame(assets, "clear", frame)[0], 3)          # đúng cỡ trên iPhone 430 @3
        if card:
            part.alpha_composite(big(atlas_frame(assets, "cards.large", card)[0], 3), (at[0] * 3, at[1] * 3))
            part.alpha_composite(front)
        out.alpha_composite(part, ((BIG[0] - part.width) // 2, y))
        y += part.height + 130
    return out


HALF = (645, 1398)                        # nửa khung 430x932 @3: điểm tranh phóng 4 (trên máy là 8)


def phone(assets, area, room):
    """Cả màn hình: phông, phòng ở giữa, các hộp giao diện phác lên trên."""
    info = json.loads((assets / "s3" / "index.json").read_text(encoding="utf-8"))[f"backdrop.{area}"]
    back = Image.open(assets / "s3" / info["file"]).convert("RGBA")
    surround = json.loads((ROOT / "content" / "areas" / f"{area}.json").read_text(encoding="utf-8"))["surround"]
    out = Image.new("RGBA", HALF, surround)
    z = 4
    x, y = (HALF[0] - room.width * z) // 2, (HALF[1] - room.height * z) // 2
    rx, ry = info["room"]
    full = big(back, z)
    out.paste(full, (x - rx * z, y - ry * z), full)
    out.alpha_composite(big(room, z), (x, y))
    d = ImageDraw.Draw(out)
    cream, edge = "#fff6e6", "#3d2440"
    px = 1.5                                                     # một điểm CSS trên ảnh này
    for box in ((12, 56, 358, 104), (374, 56, 420, 104), (12, 114, 92, 152),
                (12, 830, 72, 890), (358, 830, 418, 890)):
        d.rounded_rectangle([v * px for v in box], radius=12, fill=cream, outline=edge, width=4)
    label(out, 40, 92, "Go pick up your preorder", 40, edge)
    return out


def small(img, name):
    """Lưu bằng bảng 256 màu, không rải hạt: tranh ít màu nên nhìn y nguyên mà nhẹ hơn nhiều."""
    img.convert("RGB").quantize(colors=256, dither=Image.Dither.NONE).save(PREVIEW / f"{name}.png", optimize=True)


def stage3(assets):
    you = "you"
    before = s3_scene(assets, "home.room", [(you, (3, 4), "down")])
    after = s3_scene(assets, "home.room", [(you, (6, 3), "up")], ("albums", "frame.hwimo", "sticker", "note"))
    small(two_screens(before, after, ("Phòng lúc thức dậy", "Sau stage: kệ có album, card đóng khung, sticker, thư")),
          "s3_room")
    staff = [("keeper", (3, 2), "down")]
    first = s3_scene(assets, "town.shop", staff + [(you, (3, 4), "up"), ("tess", (2, 12), "up")])
    crowd = [("trader.1", (3, 6), "down"), ("trader.2", (6, 6), "down"), ("trader.3", (3, 8), "right"),
             ("trader.4", (6, 8), "left"), ("trader.5", (3, 10), "down"), ("trader.6", (6, 10), "down")]
    trade = s3_scene(assets, "town.shop", staff + crowd + [(you, (5, 7), "left")])
    small(two_screens(first, trade, ("Tiệm album: nhận hàng", "Buổi đổi card: sáu người")), "s3_shop")
    small(phone(assets, "home.room", s3_scene(assets, "home.room", [(you, (3, 4), "down")])), "backdrop_home")
    small(phone(assets, "town.shop", trade), "backdrop_shop")
    for name, make_one in (("cards", s3_cards), ("album", s3_album), ("people", s3_people), ("clear", s3_clear)):
        small(make_one(assets), f"s3_{name}")
