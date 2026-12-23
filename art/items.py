"""Đồ của stage 3: album (nguyên seal, xé seal, mở), trang binder, khung STAGE CLEAR hai kết quả,
biểu tượng túi, binder, điện thoại, xu, nhiệm vụ. Không có chữ trong tranh (game hai thứ tiếng).
"""
import random

from PIL import Image, ImageDraw

import cards
from pixel import Canvas, dark, light, mix, outline, rgb

LINE = "#33223a"
NIGHT, NIGHT2, LAMP = "#2b2f5e", "#454a8a", "#ffe39a"
A = 112                                   # cạnh khung album


# ---------- album ----------
def cover(w, h):
    """Bìa: đêm xanh, đèn bàn còn sáng, nửa trăng có chấm."""
    c = Canvas(w, h, NIGHT)
    for i in range(6):
        c.blend(0, h - (i + 1) * h // 10, w, h // 10, NIGHT2, 0.9 - i * 0.14)
    rng = random.Random(11)
    for _ in range(30):
        c.px(rng.randrange(2, w - 2), rng.randrange(2, h * 2 // 3), "#fff6e8")
    cards.fermata(c.img, w // 2 - w // 10, h // 3, w // 2, LAMP)
    # đèn bàn: đế, cần gập, chao đèn chúc xuống, vũng sáng trên mặt bàn
    ty = h - h // 7                                # mặt bàn
    c.rect(0, ty, w, h - ty, "#1e2148")
    bx = w * 9 // 16                               # chân đèn, nằm trọn bên trái dải seal
    sx, sy = bx - w // 6, ty - h // 3              # chao đèn
    beam = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(beam).polygon([(sx - 3, sy + 7), (sx + 6, sy + 4), (sx + 10, ty), (sx - w // 4, ty)],
                                 fill=(255, 227, 154, 46))
    c.paste(beam, 0, 0)
    c.ellipse(sx - w // 4, ty - 2, w // 4 + 11, 5, mix("#1e2148", LAMP, 0.75))
    c.line(bx, ty - 2, bx + w // 12, ty - h // 5, "#c9c4e8")
    c.line(bx + 1, ty - 2, bx + w // 12 + 1, ty - h // 5, "#c9c4e8")
    c.line(bx + w // 12, ty - h // 5, sx + 4, sy + 1, "#c9c4e8")
    c.line(bx + w // 12, ty - h // 5 + 1, sx + 4, sy + 2, "#c9c4e8")
    c.poly([(sx + 1, sy - 3), (sx + 7, sy), (sx + 6, sy + 5), (sx - 4, sy + 8)], "#ff8fa3")
    c.line(sx - 3, sy + 8, sx + 5, sy + 5, "#fff6d8")
    c.rect(bx - 4, ty - 2, 10, 2, "#c9c4e8")
    c.ellipse(bx + w // 12 - 1, ty - h // 5 - 1, 3, 3, "#ff8fa3")
    return c.img


def box(c, x, y, s):
    """Hộp album nhìn thẳng, có cạnh dày bên phải và dưới."""
    d = 7
    c.poly([(x + s, y), (x + s + d, y + d), (x + s + d, y + s + d), (x + s, y + s)], "#1e2148")
    c.poly([(x, y + s), (x + s, y + s), (x + s + d, y + s + d), (x + d, y + s + d)], "#181a3a")
    c.paste(cover(s, s), x, y)


def wrap(img, x, y, s, loose=False):
    """Màng co: vệt bóng và viền mỏng; loose là màng đã rách, hở khỏi hộp."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for a, w in ((14, 9), (30, 3), (s + 4, 6)):
        d.polygon([(x + a, y), (x + a + w, y), (x, y + a + w), (x, y + a)], fill=(255, 255, 255, 40))
    if not loose:
        d.rectangle([x - 1, y - 1, x + s + 7, y + s + 7], outline=(225, 244, 255, 150))
        for cx, cy in ((x - 1, y - 1), (x + s + 7, y + s + 7), (x - 1, y + s + 7)):
            d.line([cx - 2, cy, cx + 2, cy], fill=(255, 255, 255, 190))
            d.line([cx, cy - 2, cx, cy + 2], fill=(255, 255, 255, 190))
    img.alpha_composite(layer)


def seal_strip(c, x, y0, y1):
    c.rect(x, y0, 10, y1 - y0, "#ffd66b")
    c.rect(x, y0, 1, y1 - y0, "#c9973a")
    c.rect(x + 9, y0, 1, y1 - y0, "#c9973a")
    for yy in range(y0 + 4, y1 - 4, 12):
        c.rect(x + 3, yy, 4, 1, "#fff6e8")
        c.rect(x + 2, yy + 1, 1, 2, "#fff6e8"); c.rect(x + 7, yy + 1, 1, 2, "#fff6e8")
        c.rect(x + 4, yy + 3, 2, 2, "#fff6e8")


def album(stage):
    """stage 0: nguyên seal; 1, 2: đang xé; 3: xé xong, màng lỏng."""
    c = Canvas(A, A)
    x, y, s = 10, 10, 84
    c.shadow(x + s // 2 + 4, y + s + 8, s + 8, 8, 0.3)
    box(c, x, y, s)
    wrap(c.img, x, y, s, loose=stage == 3)
    sx = x + s - 22
    if stage < 3:
        top = y - 1 + stage * 28
        seal_strip(c, sx, top, y + s + 1)
        if stage == 0:
            c.rect(sx + 1, y - 7, 8, 7, "#ff8fa3"); c.rect(sx + 3, y - 5, 4, 2, "#fff6e8")   # lẫy kéo
        else:
            # đầu băng đã xé cuộn sang phải, khe màng hở
            c.rect(sx, y - 1, 10, top - y + 1, "#20234a")
            c.blend(sx, y - 1, 10, top - y + 1, "#ffffff", 0.18)
            for k in range(14):
                c.rect(sx + 8 + k, top - 2 - k // 2 - (k > 9) * (k - 9), 3, 5, "#ffd66b" if k % 5 else "#ffe9a8")
            c.rect(sx + 20, top - 14, 6, 6, "#ff8fa3")
            for dx, dy in ((-4, -3), (13, 4), (-2, 6)):
                c.rect(sx + dx, top + dy, 2, 2, "#fff6e8")
    else:
        for dx, dy, col in ((2, 92, "#ffd66b"), (86, 4, "#ffd66b"), (92, 62, "#ffffff")):
            for k in range(10):
                c.rect(dx + k, dy + (k % 4 < 2) * 2, 3, 3, col)
        for pts in ([(x - 4, y - 3), (x + 16, y - 6), (x + 6, y + 6)],
                    [(x + s + 4, y + s + 2), (x + s + 16, y + s - 12), (x + s + 12, y + s + 10)]):
            c.poly(pts, (225, 244, 255, 120), (255, 255, 255, 200))
    return outline(c.img, LINE)


def album_open():
    c = Canvas(A, A)
    c.shadow(56, 106, 100, 10, 0.3)
    # nắp dựng phía sau
    lid = cover(84, 84).resize((84, 42), Image.NEAREST)
    c.rect(13, 3, 86, 44, "#181a3a")
    c.paste(lid, 14, 4)
    # khay dưới
    c.poly([(14, 47), (98, 47), (106, 98), (6, 98)], "#3a3f78")
    c.poly([(18, 50), (94, 50), (100, 94), (12, 94)], "#e9e4fb")
    c.rect(6, 98, 101, 6, "#1e2148")
    # sách ảnh
    c.rect(20, 54, 40, 36, "#8a74c8"); c.rect(22, 56, 36, 32, "#b79cf0")
    cards.fermata(c.img, 40, 70, 24, "#fff6e8")
    c.rect(20, 54, 3, 36, "#6a55a8")
    # card úp và tấm gấp
    c.rect(72, 58, 22, 30, "#d6cff2")
    c.paste(cards.back(0.5).resize((24, 34), Image.NEAREST), 62, 56)
    for x, y in ((8, 30), (100, 22), (104, 60)):
        c.rect(x, y - 2, 2, 6, "#ffe39a"); c.rect(x - 2, y, 6, 2, "#ffe39a")
    return outline(c.img, LINE)


def albums():
    frames = [album(0), album(1), album(2), album(3), album_open()]
    out = Image.new("RGBA", (A * len(frames), A), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f, (i * A, 0))
    return out, {n: [i * A, 0, A, A] for i, n in enumerate(("sealed", "tear1", "tear2", "torn", "open"))}


# ---------- trang binder ----------
POCKET = (44, 60)


def binder():
    """Hai cột ba hàng; năm ô cho năm thành viên, ô thứ sáu để sticker và thư."""
    w, h = 112, 200
    c = Canvas(w, h)
    c.round(0, 0, w, h, 6, "#7a5ea8", LINE)
    c.round(8, 4, w - 12, h - 8, 4, "#fbf6ff", "#5a4488")
    for y in (20, 60, 100, 140, 180):
        c.ellipse(2, y - 3, 10, 7, "#d8d4ea", LINE)
        c.rect(5, y - 1, 4, 2, "#6a6488")
    slots = []
    for i in range(6):
        x, y = 14 + (i % 2) * 48, 7 + (i // 2) * 63
        c.rect(x, y, *POCKET, "#ece4fb")
        c.rect(x, y, POCKET[0], 1, "#c9bcea"); c.rect(x, y, 1, POCKET[1], "#c9bcea")
        c.rect(x + POCKET[0] - 1, y, 1, POCKET[1], "#c9bcea"); c.rect(x, y + POCKET[1] - 1, POCKET[0], 1, "#a996d8")
        slots.append([x + 2, y + 2])
    names = list(cards.MEMBERS) + ["extra"]
    return c.img, {"page": [0, 0, w, h]}, dict(zip(names, slots))


# ---------- STAGE CLEAR ----------
CW, CH = 144, 200
CARD_AT = (32, 56)                        # card cỡ lớn 80 x 112 đặt ở đây


def clear_frame(sky_top, sky_bottom, banner, banner_dark):
    """Khung ảnh kỷ niệm, dải băng trống ở trên cho giao diện viết chữ."""
    c = Canvas(CW, CH)
    c.round(0, 6, CW, CH - 6, 8, "#fffaf2", LINE)
    c.round(3, 9, CW - 6, CH - 12, 6, "#fffaf2", "#ffd66b")
    for i in range(12):
        c.rect(8, 40 + i * 12, CW - 16, 12, mix(sky_top, sky_bottom, i / 11))
    # dải băng
    for x, flip in ((0, 1), (CW - 20, -1)):
        pts = [(x, 12), (x + 20, 12), (x + 20, 34), (x, 34), (x + 7 if flip == 1 else x + 13, 23)]
        if flip == -1:
            pts = [(x, 12), (x + 20, 12), (x + 13, 23), (x + 20, 34), (x, 34)]
        c.poly(pts, banner_dark, LINE)
    c.round(12, 2, CW - 24, 30, 5, banner, LINE)
    c.rect(16, 5, CW - 32, 2, light(banner, 0.4))
    return c


def sparkle(c, x, y, col, r=3):
    c.rect(x, y - r, 2, 2 * r + 2, col); c.rect(x - r, y, 2 * r + 2, 2, col)


def letter(c, x, y):
    c.rect(x, y, 30, 20, "#fff6e4")
    c.line(x, y, x + 15, y + 11, "#d9b98c"); c.line(x + 29, y, x + 15, y + 11, "#d9b98c")
    c.rect(x, y, 30, 1, "#d9b98c"); c.rect(x, y + 19, 30, 1, "#d9b98c")
    c.ellipse(x + 11, y + 7, 8, 8, "#ff8fa3")


def sticker(c, x, y):
    """Sticker trăng tự cắt tay, hơi lệch."""
    c.ellipse(x, y, 22, 22, "#ffffff", "#c9bcea")
    cards.fermata(c.img, x + 11, y + 10, 16, "#f2b84b")
    c.rect(x + 15, y + 14, 2, 2, "#ff8fa3")


def clear_got():
    c = clear_frame("#ffe9c8", "#ffc4d0", "#ff8fa3", "#d9607a")
    rng = random.Random(5)
    for _ in range(46):
        x, y = rng.randrange(10, CW - 13), rng.randrange(42, 180)
        c.rect(x, y, rng.choice((2, 3)), rng.choice((2, 3)), rng.choice(("#ffd66b", "#8fd1b8", "#b79cf0", "#ff6f86")))
    for x, y in ((18, 56), (122, 66), (20, 120), (124, 128), (72, 46)):
        sparkle(c, x, y, "#ffffff", 4)
    glow = Canvas(CW, CH)
    for i, a in enumerate((60, 80, 110)):
        glow.round(CARD_AT[0] - 9 + i * 3, CARD_AT[1] - 9 + i * 3, 98 - i * 6, 130 - i * 6, 10, (255, 255, 255, a))
    c.paste(glow.img, 0, 0)
    return c.img


def clear_got_front():
    """Hai bàn tay (mình tay áo tím, Tess tay áo hồng) đặt đè lên hai góc dưới của card."""
    c = Canvas(CW, CH)
    skin, sd = "#ffd9b8", "#e0aa88"
    m = 8                                          # hai tay nhích vào trong, che trọn góc dưới card
    # tay mình bên trái
    c.poly([(8 + m, 198), (8 + m, 178), (22 + m, 162), (40 + m, 174), (34 + m, 198)], "#b79cf0")
    c.round(20 + m, 150, 22, 24, 8, skin)
    c.round(28 + m, 146, 20, 10, 5, skin); c.rect(30 + m, 155, 14, 1, sd)
    for y in (160, 167):
        c.rect(22 + m, y, 12, 1, sd)
    # tay Tess bên phải
    c.poly([(136 - m, 198), (136 - m, 178), (122 - m, 162), (104 - m, 174), (110 - m, 198)], "#f59ab0")
    c.round(102 - m, 150, 22, 24, 8, skin)
    c.round(96 - m, 146, 20, 10, 5, skin); c.rect(100 - m, 155, 14, 1, sd)
    for y in (160, 167):
        c.rect(110 - m, y, 12, 1, sd)
    out = outline(c.img, LINE)
    deco = Canvas(CW, CH)
    sticker(deco, 10, 40)
    letter(deco, 57, 174)
    out.alpha_composite(outline(deco.img, LINE))
    return out


def clear_miss():
    c = clear_frame("#4b4f8c", "#b79cf0", "#b79cf0", "#8a6fc0")
    for x, y in ((18, 54), (30, 76), (122, 50), (126, 92), (16, 110)):
        sparkle(c, x, y, "#fff1c4", 2)
    cards.fermata(c.img, 127, 70, 14, "#ffe39a")
    c.glow(20, 168, 56, "#ffe39a", 0.55)
    # trang binder với ô trống
    c.round(CARD_AT[0] - 7, CARD_AT[1] - 7, 94, 126, 5, "#fbf6ff", LINE)
    c.paste(cards.empty_slot(1), *CARD_AT)
    out = c.img
    deco = Canvas(CW, CH)
    sticker(deco, 86, 134)
    letter(deco, 100, 170)
    # đèn bàn nhỏ: còn sáng, còn chờ
    deco.rect(20, 160, 3, 28, "#c9c4e8"); deco.rect(13, 188, 18, 4, "#c9c4e8")
    deco.poly([(10, 164), (18, 148), (30, 154), (31, 164)], "#ff8fa3")
    deco.rect(14, 164, 16, 3, "#fff1c4")
    out.alpha_composite(outline(deco.img, LINE))
    return out


def clears():
    frames = [("got", clear_got()), ("got.front", clear_got_front()), ("miss", clear_miss())]
    out = Image.new("RGBA", (CW * len(frames), CH), (0, 0, 0, 0))
    for i, (_, f) in enumerate(frames):
        out.paste(f, (i * CW, 0))
    return out, {n: [i * CW, 0, CW, CH] for i, (n, _) in enumerate(frames)}


# ---------- biểu tượng 16 x 16 ----------
def icon_bag(c):
    c.rect(5, 2, 1, 4, "#7a5ea8"); c.rect(10, 2, 1, 4, "#7a5ea8"); c.rect(6, 1, 4, 1, "#7a5ea8")
    c.poly([(3, 5), (12, 5), (13, 14), (2, 14)], "#ffd66b")
    cards.fermata(c.img, 8, 9, 8, "#7a5ea8")


def icon_binder(c):
    c.rect(3, 2, 11, 13, "#7a5ea8"); c.rect(5, 4, 8, 9, "#fbf6ff")
    for y in (4, 8, 12):
        c.rect(2, y, 3, 1, "#d8d4ea")
    c.rect(6, 5, 3, 4, "#ff8fa3"); c.rect(10, 5, 2, 4, "#8fd1b8"); c.rect(6, 10, 3, 2, "#ffd66b")


def icon_phone(c):
    c.round(4, 1, 8, 14, 2, "#3d3760"); c.rect(5, 3, 6, 9, "#9fd8ff")
    c.rect(6, 4, 3, 1, "#ffffff"); c.rect(7, 13, 2, 1, "#c9c4e8")


def icon_coin(c):
    c.ellipse(2, 2, 12, 12, "#ffd66b"); c.ellipse(4, 4, 8, 8, "#f2b84b")
    cards.fermata(c.img, 8, 8, 6, "#fff6d8")


def icon_quest(c):
    c.rect(3, 2, 10, 13, "#fff6e4"); c.rect(6, 1, 4, 3, "#b9744f")
    for y, done in ((5, True), (8, True), (11, False)):
        c.rect(5, y, 2, 2, "#4fb487" if done else "#c9bcea")
        c.rect(8, y, 4, 1, "#7a7192")


def icon_album(c):
    c.rect(2, 2, 12, 12, "#2b2f5e"); c.rect(2, 2, 2, 12, "#454a8a")
    cards.fermata(c.img, 9, 7, 8, "#ffe39a"); c.rect(11, 2, 2, 12, "#ffd66b")


def icon_sleeve(c):
    c.rect(4, 2, 9, 12, "#cdeaff"); c.rect(5, 4, 7, 9, "#b79cf0")
    c.line(5, 11, 11, 5, "#ffffff")


def icon_toploader(c):
    c.round(3, 1, 11, 14, 2, "#8fc4ee"); c.rect(5, 3, 7, 10, "#e9f6ff"); c.rect(6, 4, 5, 8, "#ff8fa3")
    c.rect(7, 1, 3, 1, "#33223a"); c.line(6, 10, 10, 6, "#ffffff")


def icon_sticker(c):
    c.ellipse(2, 2, 12, 12, "#ffffff")
    cards.fermata(c.img, 8, 8, 10, "#f2b84b")


def icon_letter(c):
    c.rect(2, 4, 12, 9, "#fff6e4")
    c.line(2, 4, 8, 9, "#c99a6c"); c.line(13, 4, 8, 9, "#c99a6c")
    c.rect(7, 8, 2, 2, "#ff6f86")


ICONS = (("bag", icon_bag), ("binder", icon_binder), ("phone", icon_phone), ("coin", icon_coin),
         ("quest", icon_quest), ("album", icon_album), ("sleeves", icon_sleeve),
         ("toploader", icon_toploader), ("sticker", icon_sticker), ("note", icon_letter))


def icons():
    """Hàng biểu tượng 16 px, sau cùng là nền dải nhiệm vụ 24 x 20 (cắt 9 mảnh, mép 6)."""
    out = Image.new("RGBA", (16 * len(ICONS) + 24, 20), (0, 0, 0, 0))
    frames = {}
    for i, (name, draw) in enumerate(ICONS):
        c = Canvas(16, 16)
        draw(c)
        out.paste(outline(c.img, LINE), (i * 16, 0))
        frames[name] = [i * 16, 0, 16, 16]
    c = Canvas(24, 20)
    c.round(0, 0, 24, 20, 5, "#fff6e4", LINE)
    c.round(2, 2, 20, 16, 3, "#fff6e4", "#ffd66b")
    out.paste(c.img, (16 * len(ICONS), 0))
    frames["strip"] = [16 * len(ICONS), 0, 24, 20]
    return out, frames


# ---------- xuất ----------
def build(assets):
    """Ghi src/assets/s3/*.png và index.json (khung [x, y, rộng, cao] theo tên)."""
    import json

    folder = assets / "s3"
    folder.mkdir(parents=True, exist_ok=True)
    index, outputs = {}, []

    def save(name, img, frames, **more):
        path = folder / f"{name}.png"
        img.save(path, optimize=True)
        outputs.append(path)
        index[name] = {"file": f"{name}.png", "frames": frames, **more}

    save("cards.large", *cards.sheet(1))
    save("cards.small", *cards.sheet(0.5))
    img, frames, offset = cards.covers(1)
    save("covers.large", img, frames, offset=offset)
    img, frames, offset = cards.covers(0.5)
    save("covers.small", img, frames, offset=offset)
    save("album", *albums())
    img, frames, slots = binder()
    save("binder", img, frames, slots=slots)
    save("clear", *clears(), cardAt=list(CARD_AT))
    save("icons", *icons(), stripSlice=6)

    path = folder / "index.json"
    path.write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    outputs.append(path)
    return outputs
