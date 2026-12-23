"""Hai phòng trong nhà: phòng của fan (content/areas/home.room.json) và trong tiệm album
(town.shop.json): nền, tường, đồ đạc. Đồ mới sau stage là tranh riêng (src/assets/s3/room.png).

Không có chữ trong tranh. Người đứng sau đồ vẫn thấy được vì lớp che để trong (build.py), riêng quầy
thu ngân che đặc.
"""
import random

from PIL import Image, ImageFilter

import cards
import chars
from pixel import Canvas, dark, light, mix, outline, rgb
from props import item

T = 16
LN = "#4a2c44"
WOOD, WOOD_HI, WOOD_LO = "#c98e66", "#dca57c", "#a86d4e"


# ---------- phần dùng chung ----------
def size(area):
    return len(area["rows"][0]) * T, len(area["rows"]) * T


def walls(c, area, top_col, cap):
    """Tường hai bên và tường trước (nhìn từ trên), chừa cửa ở hàng cuối."""
    w, h = size(area)
    door = area["rows"][-1].index(".") * T
    for x in (0, w - T):
        c.rect(x, 0, T, h, top_col)
        c.rect(x + (T - 3 if x == 0 else 0), 30, 3, h - 30, cap)
        c.rect(x + (T - 1 if x == 0 else 0), 30, 1, h - 30, LN)
    c.rect(0, h - T, w, T, top_col)
    c.rect(T, h - T, w - 2 * T, 3, cap)
    c.rect(T - 1, h - T, w - 2 * T + 2, 1, LN)
    # khung cửa và thảm chùi chân
    c.rect(door, h - T, T, T, "#e9d2b4")
    c.rect(door - 2, h - T, 2, T, LN); c.rect(door + T, h - T, 2, T, LN)
    c.rect(door + 1, h - T + 2, T - 2, 10, "#8fd1b8"); c.rect(door + 3, h - T + 4, T - 6, 6, "#b6e4d3")
    return door


def moons(c, x0, y0, x1, y1, col):
    for j, y in enumerate(range(y0, y1, 9)):
        for x in range(x0 + (j % 2) * 8, x1, 17):
            c.rect(x + 1, y, 3, 1, col); c.rect(x, y + 1, 1, 1, col); c.rect(x + 4, y + 1, 1, 1, col)
            c.rect(x + 2, y + 2, 1, 1, col)


# ---------- phòng của fan ----------
def draw_room(c, area):
    w, h = size(area)
    rnd = random.Random(21)
    for y in range(2 * T, h - T, 8):                     # sàn gỗ ván dài
        off = (y // 8 % 3) * 20
        c.rect(T, y, w - 2 * T, 8, rnd.choice(("#e8bd92", "#e3b58a", "#ecc49b")))
        c.rect(T, y + 7, w - 2 * T, 1, "#cf9e76")
        for x in range(T + off, w - T, 56):
            c.rect(x, y, 1, 7, "#cf9e76")
    c.rect(T, 0, w - 2 * T, 2 * T, "#d9ccf2")            # tường sau
    moons(c, T + 4, 4, w - T - 6, 24, "#c3b0ea")
    c.rect(T, 27, w - 2 * T, 5, "#fff6e8"); c.rect(T, 31, w - 2 * T, 1, "#b98c74")
    c.blend(T, 32, w - 2 * T, 3, "#5a3a50", 0.18)
    # cửa sổ có rèm
    c.box(19, 4, 24, 21, "#a9d4f2", LN)
    c.rect(20, 17, 22, 7, "#c7e3f7"); c.ellipse(32, 7, 7, 7, "#fff1c4")
    c.rect(30, 5, 1, 19, "#fff6e8"); c.rect(20, 14, 22, 1, "#fff6e8")
    for x in (17, 40):
        c.box(x, 3, 6, 23, "#ff9db0", LN, 2)
    c.rect(16, 2, 31, 2, "#8a5a44")
    # thảm tròn
    c.ellipse(34, 82, 76, 58, "#f6b9c6"); c.ellipse(40, 87, 64, 48, "#fbd3da"); c.ellipse(52, 96, 40, 30, "#f6b9c6")
    cards.fermata(c.img, 72, 110, 22, "#fff6e8")
    walls(c, area, "#7b6899", "#a593c4")
    # dép ở cửa
    for x in (81, 88):
        c.round(x, 164, 6, 9, 2, "#b79cf0", LN)


def head(c, who, x, y):
    """Đầu chibi 14 x 11 có viền, góc trên trái của đầu ở (x, y)."""
    big = Image.new("RGBA", (16, 13), (0, 0, 0, 0))
    big.paste(cards.mini(who), (1, 1))
    c.paste(outline(big, LN), x - 1, y - 1)


def room_poster():
    """Áp phích nhóm: năm đầu chibi xếp so le."""
    c = Canvas(32, 32)
    c.box(0, 0, 32, 31, "#3d4488", LN)
    for y in range(2, 30, 4):
        c.rect(1, y, 30, 1, "#4a529a")
    for who, x, y in (("seoju", 2, 3), ("yeoun", 16, 3), ("hwimo", 2, 19), ("raon", 16, 19), ("dodam", 9, 11)):
        c.ellipse(x - 1, y - 1, 16, 13, mix(cards.COLOR[who], "#ffffff", 0.45))
        head(c, who, x, y)
    c.rect(1, 1, 3, 2, "#fff6e8"); c.rect(28, 1, 3, 2, "#fff6e8")       # băng dính
    return item(c, flat=True)


def room_desk():
    c = Canvas(48, 30)
    c.box(0, 12, 48, 8, WOOD_HI, LN)
    c.box(1, 19, 15, 11, WOOD, LN); c.rect(5, 22, 7, 1, LN); c.rect(5, 26, 7, 1, LN)
    for x in (43, 18):
        c.rect(x, 20, 3, 10, WOOD_LO); c.rect(x, 29, 3, 1, LN)
    # đèn bàn
    c.rect(6, 6, 1, 9, "#6a6488"); c.rect(3, 14, 7, 2, "#6a6488")
    c.poly([(2, 7), (5, 1), (11, 1), (13, 7)], "#ff8fa3", LN); c.rect(4, 8, 8, 2, "#fff1c4")
    # máy tính xách tay
    c.box(18, 1, 18, 12, "#4a4668", LN, 1); c.rect(20, 3, 14, 8, "#9fd8ff"); c.rect(21, 4, 5, 3, "#ffffff")
    cards.fermata(c.img, 29, 8, 8, "#5a78c8")
    c.box(16, 12, 22, 4, "#c9c4e8", LN)
    # ống bút
    c.box(40, 7, 6, 9, "#8fd1b8", LN); c.rect(41, 3, 1, 5, "#ffd66b"); c.rect(43, 2, 1, 6, "#ff6f86")
    return item(c, shadow=(48, 6))


def room_bed():
    c = Canvas(32, 56)
    c.box(1, 0, 30, 14, WOOD, LN, 3); c.rect(4, 3, 24, 2, WOOD_HI)
    c.box(2, 8, 28, 46, "#fff6ee", LN, 2)
    c.box(6, 11, 20, 10, "#ffffff", LN, 3); c.rect(9, 17, 14, 2, "#e4defa")
    c.box(2, 22, 28, 30, "#b79cf0", LN, 2); c.rect(3, 23, 26, 4, "#e9e0ff")
    moons(c, 6, 31, 26, 48, "#fff1c4")
    c.box(1, 50, 30, 6, WOOD_LO, LN, 1)
    # gối hình nửa trăng
    c.ellipse(17, 14, 11, 10, "#ff9db0", LN); c.rect(17, 20, 11, 4, (0, 0, 0, 0)); c.rect(17, 19, 11, 1, LN)
    c.rect(22, 17, 2, 2, "#fff6e8")
    return item(c, shadow=(34, 8))


def room_lightstick():
    c = Canvas(16, 28)
    c.box(2, 17, 12, 4, WOOD_HI, LN); c.rect(3, 21, 2, 7, WOOD_LO); c.rect(11, 21, 2, 7, WOOD_LO)
    c.rect(7, 9, 3, 9, "#e8e4f4"); c.rect(7, 14, 3, 2, "#8a5ad0")
    chars.lightstick_head(c, 5, 4)
    for x, y in ((2, 3), (13, 2), (13, 11)):
        c.rect(x, y - 1, 1, 3, "#ffe39a"); c.rect(x - 1, y, 3, 1, "#ffe39a")
    return item(c, shadow=(16, 5))


def room_binder():
    c = Canvas(18, 22)
    c.box(1, 10, 16, 5, WOOD_HI, LN); c.rect(3, 15, 2, 7, WOOD_LO); c.rect(13, 15, 2, 7, WOOD_LO)
    c.box(0, 3, 18, 9, "#7a5ea8", LN, 1)
    c.rect(2, 4, 6, 6, "#fbf6ff"); c.rect(10, 4, 6, 6, "#fbf6ff"); c.rect(8, 4, 2, 7, "#5a4488")
    for x, y, col in ((3, 5, "#ff8fa3"), (6, 5, "#8fd1b8"), (11, 5, "#ffd66b")):
        c.rect(x, y, 2, 3, col)
    return item(c, shadow=(16, 4), center=True)


def room_cat():
    c = Canvas(18, 16)
    c.ellipse(0, 8, 18, 8, "#8fd1b8", LN)
    o = "#f29a4a"
    c.ellipse(3, 5, 13, 8, o, LN)
    c.ellipse(1, 3, 9, 8, o, LN); c.poly([(2, 4), (2, 0), (5, 3)], o, LN); c.poly([(6, 3), (9, 0), (9, 4)], o, LN)
    c.rect(3, 6, 2, 1, LN); c.rect(7, 6, 2, 1, LN); c.rect(5, 8, 1, 1, "#ff8fa3")
    c.rect(10, 7, 1, 3, dark(o, 0.2)); c.rect(12, 7, 1, 3, dark(o, 0.2))
    c.rect(9, 11, 7, 2, light(o, 0.35))
    return item(c, center=True)


def room_albums():
    """Kệ sát tường phải; hai tầng trên còn chỗ cho album mới (vẽ riêng, xem room_new)."""
    c = Canvas(16, 46)
    c.box(0, 0, 16, 46, WOOD, LN)
    for y in (3, 17, 31):
        c.rect(2, y, 12, 12, "#7a4f42"); c.rect(1, y + 12, 14, 2, WOOD_HI)
    for i, (hh, col) in enumerate(((10, "#8fd1b8"), (8, "#ffd66b"), (11, "#ff8fa3"), (9, "#b79cf0"))):
        c.rect(3 + i * 3, 43 - hh, 2, hh, col)
    c.rect(3, 24, 5, 5, "#d9675a"); c.rect(3, 20, 5, 4, "#6fb58a"); c.rect(4, 19, 2, 1, "#6fb58a")
    return item(c, shadow=(18, 5))


# ---------- đồ mới sau stage (không nằm trong nền) ----------
def new_albums():
    c = Canvas(12, 12)
    for i, x in enumerate((0, 4, 8)):
        c.rect(x, 1, 4, 11, "#2b2f5e"); c.rect(x, 1, 1, 11, "#454a8a"); c.rect(x + 1, 3, 2, 2, "#ffe39a")
        c.rect(x + 1, 9, 2, 1, "#ff8fa3")
    return outline(c.img, LN)


def new_frame(member):
    """Card đóng khung vàng: đúng đầu chibi của thành viên trên card."""
    c = Canvas(18, 18)
    c.rect(1, 1, 16, 16, "#ffd66b"); c.rect(2, 2, 14, 14, mix(cards.COLOR[member], "#ffffff", 0.5))
    c.rect(4, 13, 10, 3, cards.OUTFIT[member]); c.rect(5, 12, 8, 1, cards.OUTFIT[member])
    c.paste(cards.mini(member), 2, 2)
    return outline(c.img, LN)


def new_sticker():
    c = Canvas(11, 11)
    c.ellipse(1, 1, 9, 9, "#ffffff")
    cards.fermata(c.img, 5, 4, 7, "#f2b84b")
    return outline(c.img, LN)


def new_note():
    c = Canvas(11, 8)
    c.rect(1, 1, 9, 6, "#fff6e4")
    c.line(1, 1, 5, 4, "#c99a6c"); c.line(9, 1, 5, 4, "#c99a6c"); c.rect(5, 4, 1, 2, "#ff6f86")
    return outline(c.img, LN)


ABOVE = ("albums",)


def room_new():
    """(tên, ảnh, chỗ đặt [x, y] theo điểm tranh của phòng). Vẽ sau nền, trước người; riêng tên trong
    ABOVE (mặt trước kệ) vẽ sau lớp che để không bị nhạt."""
    out = [("albums", new_albums(), (114, 118))]
    out += [(f"frame.{m}", new_frame(m), (95, 1)) for m in cards.MEMBERS]
    out += [("sticker", new_sticker(), (114, 6)), ("sticker.binder", new_sticker(), (23, 122)),
            ("note", new_note(), (110, 33))]
    return out


# ---------- trong tiệm album ----------
def draw_shop(c, area):
    w, h = size(area)
    for y in range(2 * T, h - T, T):                     # gạch ô cờ kem và bạc hà
        for x in range(T, w - T, T):
            col = "#f6ead8" if (x // T + y // T) % 2 else "#e6f0e4"
            c.rect(x, y, T, T, col)
            c.rect(x, y, T, 1, mix(col, "#b98c74", 0.18)); c.rect(x, y, 1, T, mix(col, "#b98c74", 0.18))
    for y in range(32, 48, 4):                           # sàn sau quầy
        c.rect(T, y, w - 2 * T, 4, "#c59876" if y % 8 else "#bd8f6e")
        c.rect(T, y + 3, w - 2 * T, 1, "#a77c60")
    # chỗ đám đông đổi card: thảm lớn
    c.round(34, 86, 92, 98, 14, "#f6cdd6", "#d99bac")
    c.round(39, 91, 82, 88, 11, "#fbdfe4")
    cards.fermata(c.img, 80, 134, 34, "#f6cdd6")
    # tường sau: hai kệ album và poster sự kiện bốc card ở giữa
    c.rect(T, 0, w - 2 * T, 2 * T, "#a9d8c6")
    c.rect(T, 29, w - 2 * T, 3, "#7a5a50")
    cols = ("#2b2f5e", "#ff8fa3", "#b79cf0", "#ffd66b", "#8fd1b8", "#5a78c8")
    rnd = random.Random(4)
    for x0, x1 in ((18, 54), (106, 142)):
        for y in (2, 15):
            x = x0
            while x < x1 - 3:
                bw = rnd.choice((5, 7, 8))
                bw = min(bw, x1 - x)
                col = rnd.choice(cols)
                c.box(x, y + rnd.choice((0, 1)), bw, 11 - 0, col, LN)
                if bw >= 7:
                    c.rect(x + bw // 2 - 1, y + 4, 2, 2, "#fff6e8")
                x += bw
            c.rect(x0 - 2, y + 11, x1 - x0 + 4, 2, WOOD)
    # poster: xoè ba card có hình thành viên, card giữa phát sáng
    c.box(61, 1, 43, 28, "#6a55a8", LN)
    for x in range(63, 102, 9):
        c.poly([(82, 18), (x, 2), (x + 4, 2)], "#7d68bd")
    c.rect(61, 29, 43, 1, LN)
    for x, who in ((63, "yeoun"), (87, "raon")):
        c.box(x, 9, 15, 19, "#fffaf2", LN); c.rect(x + 1, 10, 13, 17, mix(cards.COLOR[who], "#ffffff", 0.45))
        c.rect(x + 3, 23, 9, 4, cards.OUTFIT[who])
        head(c, who, x, 12)
    c.box(75, 3, 15, 24, "#ffd66b", LN); c.rect(77, 5, 11, 20, "#fff1c4")
    c.rect(78, 19, 9, 6, cards.OUTFIT["seoju"]); c.rect(81, 19, 2, 3, "#5a78c8")
    head(c, "seoju", 75, 8)
    for x, y in ((68, 4), (97, 5), (101, 25), (64, 25)):
        c.rect(x, y - 2, 1, 5, "#fff1c4"); c.rect(x - 2, y, 5, 1, "#fff1c4")
    walls(c, area, "#5f8f86", "#8fc0b4")


def shop_counter():
    """Mặt quầy bắt đầu ngay dưới chân chủ tiệm (đứng ở hàng 2) nên nhìn ra là đứng sau quầy."""
    c = Canvas(128, 28)
    top = 11
    c.box(0, top, 128, 7, "#f4dcc0", LN)
    c.box(0, top + 6, 128, 11, WOOD, LN)
    for x in range(8, 124, 20):
        c.box(x, top + 8, 14, 7, WOOD_HI, WOOD_LO)
    cards.fermata(c.img, 64, top + 11, 12, "#fff6e8")
    # máy tính tiền bên phải, khay card mẫu, túi giấy bên trái
    c.box(76, 3, 18, 11, "#4a4668", LN, 1); c.rect(79, 5, 12, 4, "#9fd8ff"); c.rect(78, 11, 14, 2, "#c9c4e8")
    for i, col in enumerate(("#ff8fa3", "#8fd1b8", "#b79cf0")):
        c.box(96 + i * 8, 9, 7, 6, "#fffaf2", LN); c.rect(98 + i * 8, 11, 3, 2, col)
    c.box(5, 4, 11, 10, "#ffd66b", LN); c.rect(8, 1, 1, 4, LN); c.rect(12, 1, 1, 4, LN)
    cards.fermata(c.img, 10, 9, 7, "#7a5ea8")
    return item(c)


def shop_sign():
    c = Canvas(16, 26)
    c.box(2, 1, 12, 12, "#fffaf2", LN, 2)
    c.rect(5, 4, 6, 6, "#b79cf0"); c.rect(6, 3, 1, 1, LN); c.rect(9, 3, 1, 1, LN); c.rect(6, 2, 4, 1, LN)
    c.rect(7, 13, 2, 2, LN); c.rect(4, 14, 8, 2, LN)
    return item(c)


def shop_standee():
    """Tấm bìa DODAM ôm bánh cá (như card album): viền trắng cắt theo dáng, có chân đế."""
    body = Canvas(22, 36)
    # áo nỉ hồng, hai tay ôm bánh, quần, giày
    body.rect(6, 17, 10, 10, "#ff9cb4"); body.rect(4, 18, 2, 7, "#ff9cb4"); body.rect(16, 18, 2, 7, "#ff9cb4")
    body.rect(6, 26, 10, 1, "#e8728e")
    body.rect(7, 20, 7, 4, "#f0ab4c"); body.rect(14, 21, 2, 2, "#f0ab4c"); body.rect(8, 21, 1, 1, "#4a2414")
    body.rect(11, 21, 1, 2, "#cf7e2c")
    body.rect(5, 22, 2, 2, "#ffe6d2"); body.rect(14, 23, 2, 2, "#ffe6d2")
    body.rect(7, 27, 3, 4, "#8a5a78"); body.rect(12, 27, 3, 4, "#8a5a78")
    body.rect(6, 31, 4, 2, "#fbf0dc"); body.rect(12, 31, 4, 2, "#fbf0dc")
    big = Image.new("RGBA", (16, 13), (0, 0, 0, 0))
    big.paste(cards.mini("dodam"), (1, 1))
    body.img.alpha_composite(outline(big, LN), (3, 5))
    # viền bìa: nới hai điểm rồi co một, lấp các khe của tóc xù cho đường cắt liền
    shape = body.img.getchannel("A").point(lambda v: 255 if v else 0)
    shape = shape.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
    board = Image.new("RGBA", body.img.size, (0, 0, 0, 0))
    board.paste(Image.new("RGBA", body.img.size, (255, 255, 255, 255)), (0, 0), shape)
    board.alpha_composite(body.img)
    cut = outline(board, LN)
    c = Canvas(26, 42)
    c.rect(5, 37, 16, 4, "#8a6a5e"); c.rect(5, 37, 16, 1, "#b98c74"); c.rect(5, 40, 16, 1, LN)
    c.paste(cut, 2, 3)
    for x, y in ((3, 6), (23, 12)):
        c.rect(x, y - 2, 1, 5, "#ffd66b"); c.rect(x - 2, y, 5, 1, "#ffd66b")
    return item(c, shadow=(18, 5), center=True)


def shop_tv():
    """Màn hình chiếu HWIMO đang diễn."""
    c = Canvas(20, 32)
    c.rect(9, 20, 3, 9, "#4a4668"); c.box(3, 28, 14, 4, "#4a4668", LN)
    c.box(0, 1, 20, 20, "#2f2a44", LN, 2)
    c.rect(2, 3, 16, 16, "#35a0ad"); c.rect(2, 3, 16, 5, "#2a7f94")
    c.rect(4, 15, 12, 4, "#33303f"); c.rect(8, 15, 4, 3, "#35b4b8")
    c.paste(cards.mini("hwimo"), 3, 4)
    c.rect(15, 4, 2, 2, "#ffe39a")
    return item(c, shadow=(18, 5), center=True)


def shop_tradeboard():
    """Bảng ghim card "có / muốn" trên giá đứng (không chữ: tim là muốn, dấu chấm là có)."""
    c = Canvas(16, 44)
    c.rect(2, 36, 2, 8, WOOD_LO); c.rect(12, 36, 2, 8, WOOD_LO); c.rect(1, 43, 14, 1, LN)
    c.box(0, 2, 16, 36, WOOD, LN, 1); c.rect(2, 4, 12, 32, "#f6e6c6")
    colors = ("#5a78c8", "#a78be0", "#35a0ad", "#ff8fa3", "#ff8a4c", "#8fd1b8")
    for i, col in enumerate(colors):
        x, y = 3 + (i % 2) * 6, 6 + (i // 2) * 10
        c.box(x, y, 5, 7, "#fffaf2", LN); c.rect(x + 1, y + 1, 3, 5, col)
        c.rect(x + 2, y - 1, 1, 2, "#d6455a")
    c.rect(4, 34, 3, 1, "#d6455a"); c.rect(10, 34, 2, 2, "#4a4668")
    return item(c, shadow=(16, 5))


def shop_shelf():
    c = Canvas(16, 56)
    c.box(0, 0, 16, 56, WOOD, LN)
    rnd = random.Random(9)
    cols = ("#2b2f5e", "#ff8fa3", "#b79cf0", "#ffd66b", "#8fd1b8", "#5a78c8")
    for y in (3, 16, 29, 42):
        c.rect(2, y, 12, 10, "#7a4f42"); c.rect(1, y + 10, 14, 2, WOOD_HI)
        for i in range(4):
            hh = rnd.choice((7, 8, 9, 10))
            c.rect(2 + i * 3, y + 10 - hh, 3, hh, cols[rnd.randrange(6)])
            c.rect(2 + i * 3, y + 10 - hh, 1, hh, "#fff6e8" if i == 0 else LN)
    return item(c, shadow=(18, 6))


def shop_trashbin():
    c = Canvas(16, 20)
    c.box(3, 6, 11, 14, "#8f9fd6", LN, 2); c.box(2, 4, 13, 4, "#a9b6e4", LN)
    for x in (6, 10):
        c.rect(x, 10, 1, 8, "#6f7fb6")
    c.poly([(5, 4), (7, 0), (9, 4)], "#e8f4ff", LN); c.rect(10, 2, 3, 3, "#ffd66b")
    return item(c, shadow=(16, 5))


GROUNDS = {"home.room": draw_room, "town.shop": draw_shop}
PROPS = {f.__name__: f for f in (
    room_poster, room_desk, room_bed, room_lightstick, room_binder, room_cat, room_albums,
    shop_counter, shop_sign, shop_standee, shop_tv, shop_tradeboard, shop_shelf, shop_trashbin)}


def build(assets):
    """Tranh đồ mới trong phòng và chỗ đặt: src/assets/s3/room.png và room.json."""
    import json

    items = room_new()
    out = Image.new("RGBA", (sum(i[1].width for i in items), max(i[1].height for i in items)), (0, 0, 0, 0))
    frames, x = {}, 0
    for name, img, at in items:
        out.paste(img, (x, 0))
        frames[name] = {"frame": [x, 0, img.width, img.height], "at": list(at), "aboveOver": name in ABOVE}
        x += img.width
    folder = assets / "s3"
    folder.mkdir(parents=True, exist_ok=True)
    out.save(folder / "room.png", optimize=True)
    (folder / "room.json").write_text(json.dumps(frames, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    return [folder / "room.png", folder / "room.json"]
