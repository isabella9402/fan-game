"""Màn b (phố) và c (sân concert lúc chạng vạng), theo phong cách pastel ấm."""
import random

from chars import EXTRAS, FRIENDS, PLAYER, lightstick_head, place, spec
from hud import INK, bubble, hud, phone_button
from pixel import Canvas, dark, light, mix, rgb, text_width

W, H = 130, 282
LN = "#4a2c44"
THEME = dict(name="cozy")


def awning(c, x, y, w, c1, c2):
    for i, xx in enumerate(range(x, x + w, 8)):
        col = c1 if i % 2 == 0 else c2
        ww = min(8, x + w - xx)
        c.rect(xx, y, ww, 9, col)
        c.ellipse(xx, y + 5, ww, 8, col)
        c.rect(xx, y, 1, 9, dark(col, 0.12))
    c.rect(x, y, w, 2, dark(c1, 0.25))
    c.rect(x - 1, y - 1, w + 2, 1, LN)


def sign(c, x, y, w, text, bg, ink):
    c.box(x, y, w, 13, bg, LN, 2)
    c.text(x + (w - text_width(text, "b")) // 2, y + 3, text, ink, "b")


def album(c, x, y, col, k):
    c.box(x, y, 11, 13, col, LN)
    c.rect(x + 1, y + 1, 9, 1, light(col, 0.45))
    if k % 3 == 0:
        c.ellipse(x + 3, y + 3, 5, 5, "#fff1c4")
        c.rect(x + 2, y + 9, 7, 1, "#fff8ec")
    elif k % 3 == 1:
        c.poly([(x + 2, y + 10), (x + 5, y + 3), (x + 8, y + 10)], "#fff1c4")
    else:
        for i in range(3):
            c.rect(x + 2 + i * 3, y + 4 + i % 2, 2, 6, "#fff8ec")


def album_shop(c, y):
    wall, roof = "#8fb6c9", "#5c7fa3"
    c.box(2, y, 126, 66, wall, LN)
    c.rect(3, y + 1, 124, 6, roof)
    for x in range(8, 126, 10):
        c.rect(x, y + 1, 1, 6, dark(roof, 0.2))
    c.rect(3, y + 7, 124, 2, dark(wall, 0.3))
    sign(c, 24, y + 10, 56, "ALBUMS", "#fff1d6", "#4a3a6e")
    for sx in (14, 90):                                  # dấu nửa trăng hai bên biển
        c.d.pieslice([sx - 6, y + 11, sx + 6, y + 23], 180, 360, fill=rgb("#ffd66b"), outline=rgb(LN))
        c.rect(sx - 1, y + 14, 2, 2, LN)
    awning(c, 5, y + 27, 94, "#f4a9b4", "#fff1e0")
    # tủ kính bên trái, cửa bên phải
    c.box(5, y + 40, 66, 25, "#ffe6b8", LN)
    for k, col in enumerate(("#b79cf0", "#ff8fa3", "#5fb8b0", "#6a78c8", "#f29a62")):
        album(c, 8 + k * 12, y + 47 - (k % 2) * 2, col, k)
    c.rect(6, y + 60, 64, 4, "#b9744f")
    c.line(10, y + 42, 18, y + 42, "#ffffff")
    c.line(8, y + 44, 12, y + 44, "#ffffff")
    c.box(74, y + 39, 24, 27, "#4a5a7e", LN)
    c.box(77, y + 42, 18, 24, "#ffd99a", LN)
    c.rect(86, y + 42, 1, 24, LN)
    c.rect(83, y + 53, 2, 4, LN)
    c.box(77, y + 43, 18, 6, "#fff1d6", LN)
    for x in range(80, 93, 3):
        c.rect(x, y + 45, 2, 2, "#ff8fa3")


def cup(c, x, y, sleeve):
    c.poly([(x, y + 2), (x + 10, y + 2), (x + 8, y + 16), (x + 2, y + 16)], "#fff8ef", LN)
    c.rect(x - 1, y, 13, 3, "#e9dff2")
    c.rect(x - 1, y - 1, 13, 1, LN)
    c.rect(x + 6, y - 5, 2, 4, "#ff8fa3")
    c.rect(x + 1, y + 6, 9, 6, sleeve)
    c.rect(x + 1, y + 6, 9, 1, light(sleeve, 0.35))
    c.d.pieslice([x + 3, y + 7, x + 7, y + 13], 180, 360, fill=rgb("#fff1c4"))


def cafe(c, y):
    wall, roof = "#f6cdb9", "#c9768a"
    c.box(2, y, 126, 66, wall, LN)
    c.rect(3, y + 1, 124, 7, roof)
    for x in range(3, 127, 8):
        c.ellipse(x, y + 4, 8, 8, roof)
    sign(c, 7, y + 13, 42, "CAFE", "#fff1d6", "#8a4456")
    # biển cốc và sleeve sự kiện sinh nhật
    c.box(6, y + 29, 46, 27, "#7a5576", LN, 2)
    for k, col in enumerate(("#b79cf0", "#ffd66b", "#7fd6c8")):
        cup(c, 10 + k * 14, y + 36, col)
    awning(c, 55, y + 14, 70, "#8fd1b8", "#fff1e0")
    c.box(58, y + 29, 34, 30, "#ffe6b8", LN)              # cửa sổ có đèn
    c.rect(75, y + 29, 1, 30, LN)
    c.rect(59, y + 49, 32, 9, "#d99a68")
    for x in (62, 79):
        c.rect(x, y + 43, 7, 6, "#fff8ef")
        c.rect(x, y + 45, 7, 2, "#b79cf0")
    for x in (66, 83):
        c.ellipse(x, y + 33, 6, 6, "#ffd66b")
    c.box(96, y + 29, 26, 37, "#8a5a44", LN)              # cửa
    c.box(100, y + 33, 18, 16, "#ffe6b8", LN, 3)
    c.rect(100, y + 54, 3, 3, "#ffd66b")
    c.rect(3, y + 62, 92, 3, dark(wall, 0.18))


def a_frame(c, x, y):
    c.shadow(x + 9, y + 24, 22, 6, 0.3)
    c.box(x, y, 19, 22, "#b9744f", LN, 1)
    c.rect(x + 2, y + 2, 15, 18, "#3f4a5e")
    cup(c, x + 4, y + 6, "#b79cf0")
    c.rect(x + 1, y + 22, 2, 3, LN)
    c.rect(x + 16, y + 22, 2, 3, LN)


def bunting(c, x0, y0, x1, y1, sag, cols):
    n = x1 - x0
    for i in range(n + 1):
        t = i / n
        y = round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))
        c.rect(x0 + i, y, 1, 1, LN)
        if i % 9 == 4:
            col = cols[(i // 9) % len(cols)]
            c.poly([(x0 + i - 3, y + 1), (x0 + i + 3, y + 1), (x0 + i, y + 7)], col, LN)


def wall_banner(c, x, y):
    """Băng rôn sinh nhật treo trên tường: chỉ có bánh, nến, sao."""
    c.rect(x - 1, y, 27, 3, "#8a5a44")
    c.rect(x - 1, y + 3, 27, 1, LN)
    c.box(x + 1, y + 3, 23, 46, "#b79cf0", LN)
    c.rect(x + 3, y + 5, 19, 42, "#c9b4f6")
    c.poly([(x + 1, y + 48), (x + 12, y + 55), (x + 23, y + 48)], "#b79cf0", LN)
    c.rect(x + 3, y + 46, 19, 3, "#b79cf0")
    c.box(x + 6, y + 27, 13, 11, "#fff1e0", LN)           # bánh sinh nhật
    c.rect(x + 7, y + 31, 11, 2, "#ff8fa3")
    c.box(x + 9, y + 20, 7, 8, "#fff1e0", LN)
    c.rect(x + 12, y + 15, 1, 5, LN)
    c.rect(x + 11, y + 12, 3, 3, "#ffb02e")
    for sx, sy in ((6, 10), (19, 14), (7, 43), (18, 42)):
        c.rect(x + sx, y + sy - 1, 1, 3, "#ffffff")
        c.rect(x + sx - 1, y + sy, 3, 1, "#ffffff")


def balloons(c, x, y):
    for dx, dy, col in ((0, 4, "#ff8fa3"), (8, 0, "#ffd66b"), (15, 6, "#8fd1b8")):
        c.line(x + dx + 4, y + dy + 10, x + 10, y + 27, "#6a5270")
        c.ellipse(x + dx, y + dy, 9, 11, col, LN)
        c.rect(x + dx + 2, y + dy + 2, 2, 3, light(col, 0.5))


def bush(c, x, y):
    c.shadow(x + 8, y + 13, 20, 6, 0.25)
    for dx, dy in ((0, 3), (6, 0), (9, 5), (3, 5)):
        c.ellipse(x + dx, y + dy, 10, 9, "#6fb58a", LN)
    for dx, dy in ((4, 4), (10, 3), (12, 9)):
        c.rect(x + dx, y + dy, 2, 2, "#ffd9e0")


def street():
    c = Canvas(W, H, "#c9c3d6")
    # trời chiều phía trên mái
    for i, col in enumerate(("#8f9fd6", "#a9ade0", "#c8b8e0", "#e9c2d2")):
        c.rect(0, i * 14, W, 14, col)
    for x, y, w in ((8, 8, 20), (88, 2, 26), (52, 48, 18)):
        c.round(x, y, w, 6, 3, "#f4e9f6")
        c.round(x + 4, y - 3, w - 9, 7, 3, "#f4e9f6")

    def paving(y0, y1):
        c.rect(0, y0, W, y1 - y0, "#d9c9c4")
        for j, y in enumerate(range(y0, y1, 8)):
            c.rect(0, y, W, 1, "#c6b1b2")
            for x in range((j % 2) * 8, W, 16):
                c.rect(x, y, 1, min(8, y1 - y), "#c6b1b2")

    album_shop(c, 47)
    paving(113, 135)
    c.blend(0, 113, W, 3, LN, 0.25)
    # đường và vạch qua đường
    c.rect(0, 135, W, 34, "#6f6684")
    c.rect(0, 135, W, 3, "#b7a9b8")
    c.rect(0, 138, W, 1, LN)
    c.rect(0, 166, W, 3, "#b7a9b8")
    for x in range(4, W, 16):
        if not 44 <= x <= 86:
            c.rect(x, 152, 8, 2, "#e8dfe8")
    for x in range(48, 88, 10):
        c.rect(x, 140, 6, 25, "#efe6ea")
    cafe(c, 171)
    paving(237, H)
    c.blend(0, 237, W, 3, LN, 0.25)

    wall_banner(c, 100, 57)
    bush(c, 2, 112)
    bush(c, 108, 113)
    # sự kiện sinh nhật ở quán: cờ treo dưới mái và bóng bay bên cửa
    bunting(c, 3, 173, 126, 173, 2, ("#ff8fa3", "#ffd66b", "#8fd1b8", "#b79cf0"))
    balloons(c, 104, 178)
    a_frame(c, 3, 238)

    # hàng chờ trước quán: bốn fan, mỗi người một dáng
    e = EXTRAS
    place(c, e[2], 108, 243, "up", 0, line=LN)
    place(c, e[0], 90, 248, "right", 0, line=LN)
    place(c, e[1], 68, 251, "down", 0, line=LN)
    place(c, e[3], 45, 251, "right", 0, line=LN)
    # người chơi đang đi qua đường, một bạn đứng trước tiệm album
    place(c, PLAYER, 68, 160, "down", 1, line=LN)
    place(c, FRIENDS[1][1], 42, 128, "up", 0, line=LN)

    c.glow(75, 215, 30, "#ffd99a", 0.18, ry=22)
    bubble(c, 62, 216, ["LAST SLEEVE", "SET TODAY!"], 68)
    hud(c, THEME, "4", "CUPSLEEVES", "GET A SLEEVE SET  0/1")
    phone_button(c, THEME, 103, 248, 5)
    return c


# ---------------- concert ----------------
def venue(c):
    # nhà thi đấu mái vòm, màn hình lớn, cửa vào
    wall = "#6a5a96"
    c.d.pieslice([-14, 50, W + 13, 126], 180, 360, fill=rgb("#8776b4"), outline=rgb(LN))
    for x in (12, 38, 65, 92, 118):
        c.line(65, 52, x, 87, "#73629f")
    c.box(2, 86, 126, 50, wall, LN)
    c.rect(3, 87, 124, 3, "#9b8ac4")
    for x in (6, 22, 100, 116):                           # băng rôn dọc năm màu
        col = {6: "#ff8fa3", 22: "#ffd66b", 100: "#7fd6c8", 116: "#9db4f2"}[x]
        c.box(x, 92, 10, 30, col, LN)
        c.poly([(x, 121), (x + 4, 126), (x + 9, 121)], col, LN)
        c.d.pieslice([x + 2, 96, x + 8, 102], 180, 360, fill=rgb("#fff8ec"))
        for k in range(3):
            c.rect(x + 3, 105 + k * 5, 4, 2, "#fff8ec")
    c.box(34, 62, 62, 40, "#1d1640", LN, 2)               # màn hình lớn
    for k in range(5):
        bx = 40 + k * 11
        c.poly([(bx + 3, 64), (bx - 2, 83), (bx + 8, 83)], ["#4a3288", "#3c4796"][k % 2])
    c.d.pieslice([55, 66, 75, 86], 180, 360, fill=rgb("#ffe39a"))
    c.rect(64, 71, 3, 3, "#8a5ad0")
    c.text(65 - text_width("NOCTAVE", "b") // 2, 90, "NOCTAVE", "#fff6e8", "b")
    for k in range(4):                                    # cửa vào
        x = 36 + k * 15
        c.box(x, 108, 13, 27, "#ffd99a", LN, 4)
        c.rect(x + 6, 114, 1, 20, LN)
    c.rect(34, 104, 62, 4, "#ff8fa3")
    c.rect(34, 108, 62, 1, LN)


def booth(c, x, y):
    c.shadow(x + 24, y + 52, 54, 10, 0.3)
    c.rect(x + 2, y + 10, 2, 40, LN)
    c.rect(x + 45, y + 10, 2, 40, LN)
    c.box(x + 3, y + 14, 43, 22, "#fbe6d4", LN)
    for k, col in enumerate(("#b79cf0", "#ff8fa3", "#7fd6c8")):      # áo treo
        tx = x + 7 + k * 13
        c.rect(tx, y + 18, 10, 4, col)
        c.rect(tx + 2, y + 18, 6, 11, col)
        c.rect(tx + 4, y + 18, 2, 2, "#fbe6d4")
        c.rect(tx + 3, y + 23, 4, 2, "#fff8ec")
    place(c, spec(style="pixie", hair="#3a2a40", outfit="tee", top="#ff8fa3", top2="#fff8ec", skin="b"),
          x + 24, y + 47, "down", 0, line=LN, shadow=0)
    c.box(x, y + 36, 49, 16, "#d99a68", LN)
    c.rect(x + 1, y + 37, 47, 3, "#f0bd86")
    for k in range(3):                                     # lightstick bày bán
        lightstick_head(c, x + 3 + k * 7, y + 31)
        c.rect(x + 5 + k * 7, y + 36, 2, 3, "#e8e4f4")
    c.box(x + 29, y + 33, 8, 7, "#9db4f2", LN)
    c.box(x + 39, y + 35, 7, 5, "#ffd66b", LN)
    c.box(x + 8, y + 42, 33, 9, "#fff6e6", LN)
    c.text(x + 25 - text_width("MERCH") // 2, y + 44, "MERCH", INK)
    awning(c, x - 2, y + 2, 53, "#ff8fa3", "#fff1e0")


def stanchion(c, x, y):
    c.rect(x, y, 2, 11, "#e9e4f4")
    c.rect(x + 1, y, 1, 11, "#9a93b8")
    c.rect(x - 1, y + 10, 4, 2, LN)
    c.rect(x - 1, y - 2, 4, 3, "#ffd66b")


def rope(c, x0, x1, y):
    for x in range(x0, x1):
        t = ((x - x0) % 24) / 24
        c.rect(x, y + round(10 * t * (1 - t)), 1, 2, "#c4546c")
    for x in range(x0, x1 + 1, 24):
        stanchion(c, x, y - 1)


def held_stick(c, x, y, col):
    """Lightstick giơ cao trong đám đông."""
    c.glow(x + 3, y + 2, 9, col, 0.6, steps=3)
    c.rect(x + 2, y + 4, 2, 7, "#e8e4f4")
    lightstick_head(c, x, y)


def crowd_fan(rnd):
    st = rnd.choice(["bob", "long", "pixie", "highpony", "braids", "curly", "buns", "lowpony", "wavy"])
    hair = rnd.choice(["#2e2238", "#5a3541", "#8a3f34", "#d9824f", "#d8b06a", "#7a4fc0", "#27203a", "#4f6fa8"])
    top = rnd.choice(["#ff8fa3", "#7fd6c8", "#9db4f2", "#ffd66b", "#f29a62", "#fbe6d4", "#5f9e8f"])
    acc = rnd.choice([(), (), ("bag",), ("backpack",), ("tote",), ("cap",), ("bag",), ("glasses",), ("beanie",)])
    return spec(style=st, hair=hair, top=top, skin=rnd.choice("abcde"), acc=acc,
                outfit=rnd.choice(["tee", "hoodie", "jacket"]), tall=rnd.choice([-1, 0, 0, 1, 2]),
                bagc=rnd.choice(["#8a5a44", "#f6d36b", "#e56b6f"]))


def you_marker(c, x, y):
    """Mũi tên nhỏ trên đầu nhân vật người chơi khi đứng trong đám đông."""
    for k, w in enumerate((9, 7, 5, 3, 1)):
        c.rect(x - w // 2 - 1, y + k, w + 2, 1, LN)
    c.rect(x - 4, y - 1, 9, 1, LN)
    for k, w in enumerate((7, 5, 3, 1)):
        c.rect(x - w // 2, y + k, w, 1, "#ffd66b")


def concert():
    c = Canvas(W, H, "#4a3f70")
    for i, col in enumerate(("#3b3378", "#4f3d86", "#74478f", "#a35590", "#d46b84", "#f29272", "#ffbe7a")):
        c.rect(0, i * 13, W, 13, col)
        if i:                                              # chuyển màu kiểu chấm
            for x in range(0, W, 2):
                c.rect(x + (i % 2), i * 13, 1, 1, ("#3b3378", "#4f3d86", "#74478f", "#a35590", "#d46b84", "#f29272")[i - 1])
    for x, y in ((10, 6), (33, 12), (70, 4), (104, 10), (120, 24), (52, 22), (88, 30)):
        c.rect(x, y, 1, 1, "#fff6d8")
    venue(c)
    # sân lát
    c.rect(0, 136, W, H - 136, "#a7889f")
    for j, y in enumerate(range(136, H, 12)):
        c.rect(0, y, W, 1, "#96778f")
        for x in range((j % 2) * 10, W, 20):
            c.rect(x, y, 1, min(12, H - y), "#96778f")
    c.blend(0, 136, W, 4, LN, 0.3)

    # ánh đèn cửa và màn hình (vẽ trước để không làm mờ người)
    c.glow(65, 125, 44, "#ffd99a", 0.3, ry=24, steps=5)
    c.glow(65, 80, 44, "#9a7cff", 0.2, ry=30, steps=5)

    rnd = random.Random(8)
    sticks = ["#ffe39a", "#c99bff", "#ffe39a"]

    def line_row(y, xs, direction, lit):
        for i, x in enumerate(xs):
            f = crowd_fan(rnd)
            jy = rnd.randrange(-1, 2)
            place(c, f, x, y + jy, direction, 0, line=LN)
            if i in lit:
                held_stick(c, x + 5, y + jy - 28, sticks[i % 3])

    # hàng người uốn khúc: hàng trong quay lưng vào cửa, hàng ngoài đi ngang
    line_row(151, (38, 56, 74, 92), "up", (0, 2))
    line_row(157, (11, 118), "up", (1,))
    rope(c, 5, 126, 159)
    line_row(179, (17, 36, 55, 74, 93, 112), "right", (1, 3, 5))
    rope(c, 5, 126, 182)
    booth(c, 3, 188)
    place(c, EXTRAS[4], 61, 232, "left", 0, line=LN)

    # người chơi và bạn đi cùng
    c.tint("#c9b0dc", 0.2)
    place(c, dict(PLAYER, hold="stick"), 79, 244, "down", 0, line=LN)
    place(c, FRIENDS[2][1], 101, 244, "down", 0, line=LN)
    for gx, gy in ((87, 222), (109, 221)):                 # quầng nhỏ quanh đầu lightstick
        c.glow(gx, gy, 9, "#ffe39a", 0.5, steps=3)
    you_marker(c, 79, 204)

    bubble(c, 100, 204, ["WE MADE IT!!"], 101)
    hud(c, THEME, "6", "THE CONCERT", "GET INSIDE BY 7:00")
    phone_button(c, THEME, 103, 250, 9)
    return c
