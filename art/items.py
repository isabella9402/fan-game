"""Đồ của stage 3: album (nguyên seal, xé seal, mở), trang binder, khung STAGE CLEAR hai kết quả,
biểu tượng túi, binder, điện thoại, xu, nhiệm vụ. Không có chữ trong tranh (game hai thứ tiếng).
"""
import math
import random

from PIL import Image, ImageChops, ImageDraw

import backdrops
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
    c.rect(61, 55, 26, 36, LINE); c.rect(62, 56, 24, 34, "#fffaf2"); c.rect(64, 58, 20, 30, "#5a4a98")
    c.ellipse(67, 66, 14, 14, "#fffaf2"); c.ellipse(68, 67, 12, 12, "#4c3c88")
    cards.fermata(c.img, 74, 73, 8, cards.GOLD)
    for x, y in ((67, 61), (80, 62), (68, 84), (79, 83)):
        c.rect(x, y - 1, 1, 3, "#a894e0"); c.rect(x - 1, y, 3, 1, "#a894e0")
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
# một điểm của trang = một điểm của card nhỏ (80 x 112), giao diện đặt card theo đúng cỡ đó
BW, BH = 224, 400
POCKET = (88, 120)


def binder():
    """Hai cột ba hàng; năm ô cho năm thành viên (viền màu riêng, bóng chờ), ô thứ sáu cho bản card thứ hai."""
    c = Canvas(BW, BH)
    c.round(0, 0, BW, BH, 12, "#7a5ea8", LINE)
    c.round(3, 3, BW - 6, BH - 6, 10, "#8c6fba")
    c.round(16, 8, BW - 24, BH - 16, 8, "#fbf6ff", "#5a4488")
    for x in range(22, BW - 16, 7):                              # đường chỉ may
        c.rect(x, 11, 4, 1, "#d8ccf2"); c.rect(x, BH - 12, 4, 1, "#d8ccf2")
    for y in (40, 120, 200, 280, 360):                           # khuyên kim loại
        c.ellipse(16, y - 4, 9, 9, "#c9bcea")
        c.round(4, y - 4, 19, 9, 4, "#e6e2f4", LINE)
        c.rect(7, y - 2, 13, 2, "#ffffff"); c.rect(7, y + 2, 13, 1, "#a9a4c4")
    names = list(cards.MEMBERS) + ["extra"]
    slots = []
    for i, name in enumerate(names):
        x, y = 28 + (i % 2) * 96, 14 + (i // 2) * 126
        col = cards.COLOR.get(name, "#f2b84b")
        right, low = x + POCKET[0] - 1, y + POCKET[1] - 1
        c.round(x, y, *POCKET, 4, mix(col, "#ffffff", 0.72), mix(col, "#ffffff", 0.2))
        if name in cards.MEMBERS:                                # chưa có card thì thấy bóng chờ
            c.paste(cards.empty_slot(cards.SMALL), x + 4, y + 4)
        else:
            c.ellipse(x + 24, y + 40, 40, 40, "#ffffff", mix(col, "#ffffff", 0.3))
            c.poly(cards.star_shape(x + 44, y + 60, 14), mix(col, "#ffffff", 0.25))
        for cx, cy, dx, dy in ((x, y, 1, 1), (right, y, -1, 1), (x, low, 1, -1), (right, low, -1, -1)):
            for i2 in range(12):                                 # góc ghim màu thành viên, ló ra quanh card
                for j2 in range(12 - i2):
                    if i2 + j2 > 0:
                        c.px(cx + dx * i2, cy + dy * j2, col if i2 + j2 < 10 else mix(col, "#ffffff", 0.35))
        c.line(x + 12, low - 6, right - 6, y + 12, (255, 255, 255, 110))
        c.rect(x + 6, low, POCKET[0] - 12, 1, col)
        slots.append([x + 4, y + 4])
    # sticker trăng nằm trên ô bias còn trống (kết cục lỡ card): cỡ bằng card nhỏ, đặt đúng chỗ card
    note = Canvas(cards.W, cards.H)
    note.ellipse(29, 62, 44, 44, (74, 44, 68, 60))                # bóng đổ
    sticker(note, 26, 58)
    out = Image.new("RGBA", (BW + cards.W, BH), (0, 0, 0, 0))
    out.paste(c.img, (0, 0))
    out.alpha_composite(outline(note.img, "#8d7cb8"), (BW, 0))
    frames = {"page": [0, 0, BW, BH], "slot.sticker": [BW, 0, cards.W, cards.H]}
    return out, frames, dict(zip(names, slots))


# ---------- STAGE CLEAR ----------
CW, CH = 288, 400                          # một điểm của khung = một điểm của card lớn (160 x 224)
CARD_AT = (64, 112)


def clear_frame(sky_top, sky_bottom, banner, banner_dark):
    """Khung ảnh kỷ niệm, dải băng trống ở trên cho giao diện viết chữ."""
    c = Canvas(CW, CH)
    c.round(0, 12, CW, CH - 12, 16, "#fffaf2", LINE)
    c.round(6, 18, CW - 12, CH - 24, 12, "#fffaf2", "#ffd66b")
    c.round(9, 21, CW - 18, CH - 30, 10, "#fffaf2", "#ffe9a8")
    for i in range(24):
        c.rect(16, 80 + i * 12, CW - 32, 12, mix(sky_top, sky_bottom, i / 23))
    # dải băng
    for pts in ([(0, 24), (40, 24), (40, 68), (0, 68), (15, 46)], [(CW - 40, 24), (CW, 24), (CW - 15, 46),
                                                                   (CW, 68), (CW - 40, 68)]):
        c.poly(pts, banner_dark, LINE)
    c.round(24, 4, CW - 48, 60, 10, banner, LINE)
    c.round(28, 8, CW - 56, 52, 8, banner, mix(banner, "#ffffff", 0.45))
    c.rect(36, 11, CW - 72, 2, light(banner, 0.4))
    return c


def holo_frame(c):
    """Dải ánh cầu vồng quanh ảnh, cùng kiểu với card đặt trước."""
    for y in range(80, 368):
        for x in range(16, CW - 16):
            if x < 22 or x >= CW - 22 or y < 86 or y >= 362:
                c.px(x, y, cards.holo_at(x, y, 2))


def sparkle(c, x, y, col, r=8, rim=None):
    if rim:
        c.poly(cards.star_shape(x, y, r + 2), rim)
    c.poly(cards.star_shape(x, y, r), col)


def letter(c, x, y):
    c.round(x, y, 60, 40, 3, "#fff6e4")
    for dy in (0, 1):
        c.line(x + 1, y + dy, x + 30, y + 22 + dy, "#d9b98c"); c.line(x + 58, y + dy, x + 30, y + 22 + dy, "#d9b98c")
    c.rect(x + 2, y + 38, 56, 1, "#e8d0a8")
    c.ellipse(x + 22, y + 14, 17, 17, "#ff8fa3", "#d9607a")
    c.poly(cards.spline(cards.heart_shape(x + 30, y + 23, 5)), "#fff0f2")


def sticker(c, x, y):
    """Sticker trăng tự cắt tay, hơi lệch."""
    c.ellipse(x, y, 44, 44, "#ffffff", "#c9bcea")
    cards.fermata(c.img, x + 22, y + 20, 32, "#f2b84b")
    c.poly(cards.spline(cards.heart_shape(x + 32, y + 31, 5)), "#ff8fa3")


def peeks(c, closed=False):
    """Năm thành viên ló đầu sau card: ba người giữa đứng cao hơn để thấy đủ mặt."""
    for i, name in enumerate(cards.MEMBERS):
        img = cards.peek(name, closed)
        low = (124, 111, 109, 111, 124)[i] - (6 if closed else 0)
        c.img.alpha_composite(img, (52 + i * 46 - img.width // 2, low - img.height))


def clear_got():
    c = clear_frame("#ffe9c8", "#ffc4d0", "#ff8fa3", "#d9607a")
    rays = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(rays)
    for i in range(10):                                          # tia sáng toả sau card
        a = i / 10 * 6.2832 + 0.2
        d.polygon([(144, 224)] + [(144 + 260 * math.cos(a + e), 224 + 260 * math.sin(a + e)) for e in (-0.13, 0.13)],
                  fill=(255, 250, 220, 96))
    sky = Image.new("L", (CW, CH), 0)
    ImageDraw.Draw(sky).rectangle([16, 80, CW - 17, 367], fill=255)
    rays.putalpha(ImageChops.multiply(rays.getchannel("A"), sky))
    c.img.alpha_composite(rays)
    rng = random.Random(5)
    for _ in range(70):
        x, y = rng.randrange(26, CW - 32), rng.randrange(92, 352)
        col = rng.choice(("#ffd66b", "#8fd1b8", "#b79cf0", "#ff6f86", "#ffffff"))
        if rng.random() < 0.5:
            c.rect(x, y, rng.choice((3, 4)), rng.choice((3, 4)), col)
        else:
            c.poly([(x, y), (x + 3, y - 3), (x + 7, y + 1), (x + 4, y + 4)], col)
    for x, y, r in ((40, 140, 13), (250, 168, 15), (42, 256, 10), (246, 268, 11), (34, 108, 7), (256, 106, 7)):
        sparkle(c, x, y, "#fff3a8", r, "#d9a03c")
    for x, y in ((40, 200), (248, 218)):
        c.poly(cards.spline(cards.heart_shape(x, y, 13)), "#ff6f8e", LINE)
        c.ellipse(x - 8, y - 8, 6, 5, "#ffc2cc")
    glow = Canvas(CW, CH)
    for i, a in enumerate((60, 90, 130)):
        glow.round(CARD_AT[0] - 12 + i * 4, CARD_AT[1] - 12 + i * 4, 184 - i * 8, 248 - i * 8, 16, (255, 255, 255, a))
    c.paste(glow.img, 0, 0)
    holo_frame(c)
    peeks(c)
    return c.img


def clear_got_front():
    """Hai bàn tay chibi (mình tay áo tím, Tess tay áo hồng) giữ hai góc dưới của card."""
    f = cards.Fig("seoju", "std", 2, size=(CW // 2, CH // 2))    # toạ độ bằng nửa khung, nét mịn như card
    for side, sleeve in ((1, cards.LILAC), (-1, cards.PINK)):
        def X(x, side=side):
            return x if side > 0 else CW // 2 - x

        f.cloth(cards.capsule((X(12), 198), (X(30), 178), 11, 8.5), sleeve)
        f.cloth(cards.capsule((X(27), 181), (X(32), 176), 9.5), sleeve, rim=(1, 1))
        cards.mitten(f, (X(33), 165), 10, thumb=((X(35), 164), (X(43), 153)))
    out = outline(f.img, LINE)
    deco = Canvas(CW, CH)
    sticker(deco, 16, 272)
    letter(deco, 114, 346)
    out.alpha_composite(outline(deco.img, LINE))
    return out


def clear_miss():
    c = clear_frame("#4b4f8c", "#b79cf0", "#b79cf0", "#8a6fc0")
    for x, y, r in ((36, 134, 8), (54, 182, 6), (248, 128, 7), (254, 200, 8), (30, 240, 6), (262, 262, 5)):
        sparkle(c, x, y, "#fff1c4", r)
    cards.fermata(c.img, 252, 156, 26, "#ffe39a")
    c.glow(40, 336, 112, "#ffe39a", 0.55)
    peeks(c, closed=True)
    # trang binder với ô trống
    c.round(CARD_AT[0] - 8, CARD_AT[1] - 6, 176, 236, 10, "#fbf6ff", LINE)
    c.paste(cards.empty_slot(cards.LARGE), *CARD_AT)
    out = c.img
    deco = Canvas(CW, CH)
    sticker(deco, 188, 278)
    letter(deco, 204, 342)
    # đèn bàn nhỏ: còn sáng, còn chờ
    deco.rect(40, 320, 5, 56, "#c9c4e8"); deco.rect(41, 320, 2, 56, "#ece8ff")
    deco.round(26, 374, 36, 8, 3, "#c9c4e8")
    deco.poly([(18, 330), (24, 308), (34, 298), (48, 298), (60, 308), (66, 330)], "#ff8fa3")
    deco.line(26, 312, 36, 302, "#ffc2cc")
    deco.round(28, 327, 30, 7, 3, "#fff1c4")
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

    save("cards.large", *cards.sheet(cards.LARGE))
    save("cards.small", *cards.sheet(cards.SMALL))
    img, frames, offset = cards.covers(cards.LARGE)
    save("covers.large", img, frames, offset=offset)
    img, frames, offset = cards.covers(cards.SMALL)
    save("covers.small", img, frames, offset=offset)
    save("album", *albums())
    img, frames, slots = binder()
    save("binder", img, frames, slots=slots)
    save("clear", *clears(), cardAt=list(CARD_AT))
    save("icons", *icons(), stripSlice=6)
    paths, entries = backdrops.build(folder)
    outputs.extend(paths)
    index.update(entries)

    path = folder / "index.json"
    path.write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    outputs.append(path)
    return outputs
