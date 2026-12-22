"""Đồ mới của khu phố lớn. Cùng quy ước với props.py."""
import random

from PIL import ImageDraw

from fronts import LN, cup, half_moon
from pixel import Canvas, dark, light, rgb
from props import bus_shelter, car, flowerbed, item, picnic, star, tree


def heart(c, x, y, col):
    c.rect(x, y, 2, 1, col)
    c.rect(x + 3, y, 2, 1, col)
    c.rect(x, y + 1, 5, 2, col)
    c.rect(x + 1, y + 3, 3, 1, col)
    c.rect(x + 2, y + 4, 1, 1, col)


# ---------- phố ăn uống ----------
def food_cart():
    c = Canvas(34, 42)
    c.rect(3, 12, 2, 22, "#8a5a44")
    c.rect(29, 12, 2, 22, "#8a5a44")
    for i, x in enumerate(range(0, 34, 6)):
        col = "#e5533d" if i % 2 == 0 else "#ff9a3d"
        c.rect(x, 2, min(6, 34 - x), 11, col)
        c.ellipse(x, 9, 6, 7, col)
    c.rect(0, 1, 34, 2, LN)
    c.box(2, 25, 30, 12, "#d99a68", LN)
    c.rect(3, 27, 28, 2, "#fff3e4")
    c.box(6, 19, 12, 7, "#5a4a66", LN)
    c.rect(8, 20, 8, 2, "#e5533d")
    for x in (21, 25, 29):
        c.rect(x, 17, 2, 8, "#ffd66b")
    for x in (10, 14):
        c.ellipse(x, 15 - x // 5, 4, 4, (255, 250, 246, 220))
    for x in (5, 23):
        c.ellipse(x, 34, 8, 8, "#3b3352", LN)
        c.rect(x + 3, 37, 2, 2, "#c9c2da")
    return item(c, shadow=(34, 6), alpha_above=(13, 200))


def lantern_line():
    c = Canvas(96, 16)
    for x in range(96):
        t = (x % 48) / 47
        y = round(1 + 3 * 4 * t * (1 - t))
        c.rect(x, y, 1, 1, LN)
        if x % 16 == 8:
            col = ("#e5533d", "#ffd04f")[(x // 16) % 2]
            c.ellipse(x - 4, y + 1, 9, 11, col, LN)
            c.rect(x - 2, y + 1, 5, 2, LN)
            c.rect(x - 2, y + 4, 1, 4, light(col, 0.5))
    return item(c, overhead=True)


def patio_table():
    c = Canvas(20, 18)
    for x in (0, 14):
        c.box(x, 10, 6, 4, "#e5708a", LN)
        c.rect(x + 2, 14, 2, 4, LN)
    c.rect(9, 8, 2, 9, "#8a86a8")
    c.ellipse(2, 3, 16, 8, "#f6efe6", LN)
    c.rect(6, 3, 3, 4, "#8fd1b8")
    c.rect(11, 5, 4, 2, "#ff9a3d")
    return item(c, shadow=(18, 5), center=True)


def parasol(col="#e5533d"):
    c = Canvas(34, 38)
    c.rect(16, 10, 2, 22, "#8a86a8")
    c.d.pieslice([0, 0, 33, 27], 180, 360, fill=rgb(col), outline=rgb(LN))
    for x0, x1 in ((7, 13), (20, 26)):
        c.poly([(16, 1), (x0, 13), (x1, 13)], "#fff3e4")
    for x in range(0, 34, 8):
        c.ellipse(x, 11, 9, 5, col, LN)
    c.rect(15, 0, 4, 2, LN)
    return item(c, center=True, alpha_above=(15, 185))


def parasol_yellow():
    return parasol("#f2b84b")


def parasol_teal():
    return parasol("#3fa596")


# ---------- bưu điện, mart ----------
def parcel_locker():
    c = Canvas(48, 36)
    c.box(0, 0, 48, 35, "#e9edf6", LN, 2)
    c.rect(1, 1, 46, 6, "#d9525e")
    half_moon(c, 24, 6, 3)
    for j in range(3):
        for i in range(5):
            if i == 2 and j == 0:
                c.box(20, 9, 8, 8, "#24304f", LN)
                c.rect(22, 11, 4, 3, "#8fd8f0")
                continue
            col = ("#9db4f2", "#8fd1b8", "#ffd66b")[(i + j * 2) % 3]
            c.box(2 + i * 9, 9 + j * 8, 8, 7, col, LN)
            c.rect(7 + i * 9, 12 + j * 8, 1, 2, LN)
    return item(c, shadow=(48, 6))


def mailbox():
    c = Canvas(14, 22)
    c.rect(6, 14, 3, 7, LN)
    c.round(1, 1, 12, 15, 5, "#d9525e", LN)
    c.rect(4, 6, 6, 2, LN)
    c.rect(4, 10, 6, 3, "#fff1d6")
    return item(c, shadow=(14, 4))


def cat():
    c = Canvas(16, 15)
    o = "#f29a4a"
    c.ellipse(3, 6, 11, 9, o, LN)
    c.poly([(1, 4), (2, 0), (5, 3)], o, LN)
    c.poly([(7, 3), (10, 0), (10, 5)], o, LN)
    c.ellipse(1, 2, 10, 8, o, LN)
    c.rect(3, 5, 1, 2, LN)
    c.rect(8, 5, 1, 2, LN)
    c.rect(5, 7, 2, 1, "#ff8fa3")
    c.line(13, 12, 15, 6, o)
    c.line(14, 12, 15, 9, LN)
    return item(c, shadow=(14, 3))


# ---------- sân chơi ----------
def slide():
    c = Canvas(50, 46)
    for x in (4, 14):
        c.rect(x, 10, 2, 34, "#5c7fa3")
    for y in range(16, 42, 6):
        c.rect(4, y, 12, 2, "#8fb6c9")
    c.box(3, 8, 16, 5, "#ffd66b", LN)
    c.poly([(3, 9), (11, 0), (19, 9)], "#e5533d", LN)
    c.poly([(18, 9), (25, 9), (48, 40), (48, 44), (40, 44), (18, 15)], "#ff8fa3", LN)
    c.line(23, 12, 44, 41, "#ffd9e0")
    c.rect(30, 26, 3, 18, "#5c7fa3")
    return item(c, shadow=(48, 7))


def swing():
    c = Canvas(50, 42)
    frame = "#3fa596"
    for x, d in ((2, 1), (47, -1)):
        for k in range(3):
            c.line(x + k, 3, x + k - 2 * d, 40, frame)
    c.box(0, 0, 50, 5, frame, LN, 2)
    for x, col in ((11, "#ffd66b"), (30, "#ff8fa3")):
        c.rect(x + 1, 5, 1, 25, "#6a5270")
        c.rect(x + 8, 5, 1, 25, "#6a5270")
        c.box(x, 29, 11, 5, col, LN, 1)
    return item(c, shadow=(48, 6))


# ---------- quảng trường fan ----------
def notice_board():
    c = Canvas(48, 44)
    for x in (5, 40):
        c.box(x, 28, 4, 16, "#8a5a44", LN)
    c.poly([(0, 8), (8, 0), (39, 0), (47, 8)], "#7a5576", LN)
    c.box(1, 7, 46, 27, "#c9925e", LN)
    c.rect(3, 9, 42, 23, "#e3b884")
    for x, y, col in ((5, 11, "#ff8fa3"), (15, 10, "#8fd1b8"), (25, 12, "#b79cf0"), (35, 10, "#ffd66b"),
                      (9, 21, "#9db4f2"), (21, 22, "#fff6e6"), (33, 21, "#ff8fa3")):
        c.box(x, y, 8, 9, col, LN)
        c.rect(x + 2, y + 3, 4, 1, LN)
        c.rect(x + 2, y + 5, 3, 1, LN)
        c.rect(x + 3, y, 2, 2, "#d9525e")
    return item(c, shadow=(46, 6), alpha_above=(27, 205))


def trade_table():
    c = Canvas(34, 30)
    c.box(1, 12, 32, 15, "#b79cf0", LN)
    for x in range(3, 31, 7):
        c.ellipse(x, 23, 7, 6, "#c9b4f6")
    c.rect(1, 12, 32, 5, "#fff3e4")
    c.rect(1, 17, 32, 1, LN)
    for x, col in ((4, "#ff8fa3"), (11, "#8fd1b8"), (18, "#ffd66b")):
        c.box(x, 8, 6, 8, col, LN)
        c.rect(x + 2, 10, 2, 2, "#fff8ec")
    c.box(25, 2, 8, 11, "#fff8ec", LN)                                # tờ ghi giá đổi
    heart(c, 27, 5, "#e5708a")
    c.rect(3, 27, 2, 3, LN)
    c.rect(29, 27, 2, 3, LN)
    return item(c, shadow=(34, 6))


def stage_step():
    """Bục thấp để nhảy cover: vẽ trên mặt đất, người bước lên được."""
    c = Canvas(96, 52)
    c.round(0, 3, 96, 49, 7, "#7a5aa8", LN)
    c.round(0, 0, 96, 44, 7, "#c9b4f6", LN)
    c.round(5, 4, 86, 36, 5, "#e3d8fb", "#a98bd0")
    half_moon(c, 48, 27, 15, "#ffe39a")
    for x, y, col in ((14, 10, "#ff8fa3"), (78, 10, "#8fd1b8"), (14, 30, "#ffd66b"), (78, 30, "#ff8fa3")):
        star(c, x, y, col)
        c.box(x - 2, y - 2, 5, 5, col, LN)
    for x in range(8, 90, 12):
        c.rect(x, 46, 5, 3, "#ffe39a")
    return item(c, flat=True)


def sleeve_line():
    """Dây sleeve cốc cà phê: các khoanh giấy màu treo trên dây, hai cột hai đầu."""
    c = Canvas(128, 52)
    for x in (1, 125):
        c.rect(x, 4, 2, 48, "#8a86a8")
    for x in range(2, 126):
        t = (x % 62) / 61
        y = round(4 + 3 * 4 * t * (1 - t))
        c.rect(x, y, 1, 1, LN)
    cols = ("#ff8fa3", "#ffd66b", "#8fd1b8", "#b79cf0", "#9db4f2")
    for i, x in enumerate(range(8, 118, 13)):
        t = ((x + 4) % 62) / 61
        y = round(4 + 3 * 4 * t * (1 - t)) + 1
        c.poly([(x, y), (x + 9, y), (x + 7, y + 10), (x + 2, y + 10)], cols[i % 5], LN)
        heart(c, x + 2, y + 2, "#fff8ec")
    return item(c, overhead=True)


def birthday_poster():
    c = Canvas(20, 36)
    c.rect(9, 30, 2, 6, "#4a4668")
    c.rect(4, 34, 12, 2, "#4a4668")
    c.box(0, 0, 20, 31, "#fff3e4", LN, 2)
    c.rect(2, 2, 16, 27, "#ff8fa3")
    heart(c, 4, 4, "#fff8ec")
    heart(c, 12, 6, "#ffd66b")
    c.box(5, 18, 10, 8, "#fff1e0", LN)
    c.rect(6, 21, 8, 2, "#b79cf0")
    for x in (7, 10, 13):
        c.rect(x, 14, 1, 4, LN)
        c.rect(x, 12, 1, 2, "#ffd66b")
    return item(c, shadow=(16, 4), center=True)


def ad_screen():
    """Màn hình quảng cáo sinh nhật: bánh kem, trái tim, dấu trăng khuyết."""
    c = Canvas(96, 66)
    for x in (14, 76):
        c.box(x, 46, 6, 19, "#4a4668", LN)
        c.rect(x - 3, 62, 12, 4, LN)
    c.box(0, 0, 96, 50, "#2c2650", LN, 3)
    c.rect(4, 4, 88, 42, "#6a4fb0")
    for k in range(5):
        c.poly([(12 + k * 18, 4), (4 + k * 18, 45), (20 + k * 18, 45)], ("#7c5cc4", "#5f6cc0")[k % 2])
    c.box(32, 27, 32, 15, "#fff1e0", LN)
    c.rect(33, 32, 30, 3, "#ff8fa3")
    c.box(39, 18, 18, 10, "#fff1e0", LN)
    c.rect(40, 22, 16, 2, "#8fd1b8")
    for x in (43, 48, 53):
        c.rect(x, 12, 2, 6, "#fff6e6")
        c.rect(x, 9, 2, 3, "#ffb02e")
    for x, y, col in ((10, 10, "#ff8fa3"), (18, 27, "#ffd66b"), (74, 9, "#ffd66b"), (80, 28, "#ff8fa3")):
        heart(c, x, y, col)
        heart(c, x + 3, y + 3, col)
    half_moon(c, 74, 40, 5)
    for x, y in ((28, 10), (66, 20), (10, 40), (86, 16)):
        star(c, x, y, "#ffffff")
    return item(c, shadow=(92, 7), alpha_above=(50, 185))


# ---------- công viên ----------
def pond():
    c = Canvas(160, 96)
    rnd = random.Random(21)
    c.round(0, 0, 160, 96, 30, "#cfc4cc", LN)
    c.round(5, 5, 150, 86, 26, "#7ec4da", "#5a96b4")
    c.round(14, 14, 132, 68, 22, "#8fd3e4")
    for x in range(8, 150, 13):                                       # đá viền
        for y in (1, 89):
            c.ellipse(x + rnd.randrange(4), y, 10, 6, "#e3dae0", "#a89ab0")
    for y in range(20, 74, 12):
        for x in (1, 151):
            c.ellipse(x, y + rnd.randrange(4), 8, 10, "#e3dae0", "#a89ab0")
    for _ in range(24):
        x, y = rnd.randrange(16, 136), rnd.randrange(16, 78)
        c.rect(x, y, 8, 1, "#d8f4fb")
    for x, y in ((24, 24), (36, 32), (116, 62), (128, 52), (104, 70), (30, 66)):
        c.ellipse(x, y, 14, 9, "#5fae6e", "#3f8058")
        c.rect(x + 7, y + 3, 6, 1, "#8fd3e4")
    for x, y in ((28, 24), (120, 60), (34, 66)):
        c.ellipse(x, y, 7, 5, "#ffb0c0", "#c4546c")
        c.rect(x + 3, y + 1, 1, 2, "#ffd66b")
    for x, y, flip in ((68, 36, False), (92, 48, True)):              # vịt
        c.ellipse(x, y + 4, 17, 10, "#fff8ec", LN)
        hx = x - 2 if flip else x + 10
        c.ellipse(hx, y - 2, 9, 9, "#fff8ec", LN)
        c.rect(hx + 2 if flip else hx + 5, y + 1, 1, 2, LN)
        c.rect(hx - 3 if flip else hx + 8, y + 3, 4, 2, "#ff9a3d")
        c.rect(x - 2, y + 15, 20, 1, "#d8f4fb")
    return item(c, flat=True)


def gazebo():
    """Chòi nghỉ mái ngói cong, cột đỏ."""
    c = Canvas(72, 62)
    c.box(4, 48, 64, 12, "#c9b9a6", LN)
    c.rect(5, 49, 62, 2, "#e3d6c2")
    c.rect(28, 56, 16, 6, "#b3a290")
    for x in (10, 24, 44, 58):
        c.box(x, 24, 5, 26, "#b8454f", LN)
    c.rect(12, 40, 48, 3, "#8a3a44")
    for x in range(16, 58, 6):
        c.rect(x, 42, 2, 7, "#8a3a44")
    c.poly([(0, 24), (5, 25), (20, 9), (52, 9), (67, 25), (71, 22), (66, 29), (6, 29)], "#3f5a6a", LN)
    for x in range(12, 64, 6):
        c.line(36 + (x - 36) // 3, 11, x, 27, "#5c7f8e")
    c.rect(7, 28, 58, 3, "#3f8a70")
    for x in range(10, 62, 7):
        c.rect(x, 29, 3, 1, "#ffd66b")
    c.box(24, 6, 24, 5, "#2f4450", LN)
    c.ellipse(32, 0, 9, 8, "#ffd66b", LN)
    return item(c, shadow=(70, 10), center=True, alpha_above=(29, 190))


def tree_lime():
    return tree(("#8fbf5e", "#9fca68", "#c4e088"), "#fff1c4")


def tree_deep():
    return tree(("#3f8f7c", "#4a9c86", "#70bca0"), "#bfe8da")


def tree_lilac():
    return tree(("#b79ce0", "#c6aeea", "#e0d0f8"), "#fff6f8")


def tree_white():
    return tree(("#f4cbd8", "#fbdce4", "#fff0f2"), "#ff8fa3")


def flowerbed_tulip():
    c = Canvas(48, 24)
    rnd = random.Random(31)
    c.box(1, 14, 46, 9, "#9a6a52", LN, 3)
    for i, x in enumerate(range(3, 43, 6)):
        col = ("#ff6f86", "#ffd04f", "#b79cf0")[i % 3]
        y = 5 + rnd.randrange(4)
        c.rect(x + 2, y + 5, 1, 9, "#4f8a58")
        c.rect(x, y + 10, 2, 1, "#4f8a58")
        c.poly([(x, y), (x + 2, y + 2), (x + 3, y), (x + 4, y + 2), (x + 5, y), (x + 5, y + 5), (x, y + 5)], col, LN)
    return item(c, flat=True)


def flowerbed_daisy():
    return repaint(flowerbed, (("#ff9fb4", "#fff6e6"), ("#c9b4f6", "#ffd66b")))


def repaint(build, swap):
    """Cùng hình, đổi vài màu."""
    it = build()
    img = it["img"]
    px = img.load()
    swap = {rgb(a)[:3]: rgb(b)[:3] for a, b in swap}
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if (r, g, b) in swap:
                px[x, y] = swap[(r, g, b)] + (a,)
    return it


def picnic_blue():
    return repaint(picnic, (("#f4a9b4", "#9db4f2"), ("#f8c3ca", "#bccdf8"), ("#c4768a", "#6a7fc0")))


def picnic_yellow():
    return repaint(picnic, (("#f4a9b4", "#ffd66b"), ("#f8c3ca", "#ffe59a"), ("#c4768a", "#c99a50")))


def bus_shelter_birthday():
    """Trạm xe thứ hai dán poster sinh nhật."""
    it = bus_shelter()
    img = it["img"]
    c = Canvas(*img.size)
    c.img.paste(img, (0, 0))
    c.d = ImageDraw.Draw(c.img)
    c.rect(42, 16, 13, 19, "#ff8fa3")
    heart(c, 43, 17, "#fff8ec")
    heart(c, 49, 19, "#ffd66b")
    c.box(44, 27, 9, 7, "#fff1e0", LN)
    c.rect(45, 30, 7, 1, "#b79cf0")
    c.rect(48, 24, 1, 3, LN)
    c.rect(48, 23, 1, 1, "#ffd66b")
    it["img"] = c.img
    return it


# ---------- bến xe ----------
def terminal_bus(body="#4a9fd0", stripe="#fff1e0"):
    c = Canvas(82, 48)
    c.round(1, 2, 80, 39, 8, body, LN)
    c.round(5, 0, 68, 8, 3, light(body, 0.35), LN)
    for x in range(6, 58, 13):
        c.box(x, 10, 11, 13, "#d8f0fb", LN, 2)
        c.line(x + 2, 17, x + 6, 13, "#ffffff")
    c.box(61, 10, 17, 17, "#d8f0fb", LN, 3)
    c.rect(3, 27, 76, 3, stripe)
    c.rect(3, 31, 76, 2, dark(body, 0.2))
    c.rect(77, 33, 3, 4, "#fff1c4")
    c.rect(2, 33, 2, 4, "#e5533d")
    for x in (10, 58):
        c.ellipse(x, 34, 13, 13, "#3b3352", LN)
        c.ellipse(x + 4, 38, 5, 5, "#c9c2da")
    return item(c, shadow=(82, 9), alpha_above=(15, 215))


def terminal_bus_pink():
    return terminal_bus("#e8788f")


def terminal_bus_green():
    return terminal_bus("#4fae8a", "#ffd66b")


def bay_lines():
    c = Canvas(80, 32)
    y = "#ffd04f"
    c.rect(0, 0, 80, 3, y)
    c.rect(0, 0, 3, 24, y)
    c.rect(77, 0, 3, 24, y)
    for x in range(10, 70, 12):
        c.poly([(x, 24), (x + 6, 24), (x + 12, 12), (x + 6, 12)], y)
    return item(c, flat=True)


def ticket_kiosk():
    c = Canvas(32, 36)
    c.box(3, 6, 26, 29, "#f2b84b", LN, 3)
    c.box(1, 2, 30, 8, "#3f6f9c", LN, 2)
    c.box(7, 12, 18, 11, "#24304f", LN)
    for j in range(3):
        c.rect(9, 14 + j * 3, 14 - j * 3, 2, ("#8fd8f0", "#ffd66b", "#ff8fa3")[j])
    c.rect(9, 27, 8, 2, LN)
    c.box(20, 26, 5, 5, "#8fd1b8", LN)
    return item(c, shadow=(30, 6))


def luggage_cart():
    c = Canvas(20, 24)
    c.line(2, 1, 4, 19, "#6a5270")
    c.rect(1, 1, 5, 1, "#6a5270")
    c.box(5, 9, 13, 10, "#e5708a", LN, 1)
    c.rect(9, 7, 5, 2, LN)
    c.box(7, 1, 10, 8, "#8fd1b8", LN, 1)
    c.rect(3, 19, 16, 2, LN)
    for x in (4, 15):
        c.ellipse(x, 20, 4, 4, "#3b3352")
    return item(c, shadow=(18, 4))


def car_cream():
    return car("#f7e3b0")


def car_lilac():
    return car("#b79cf0")


def cafe_tray():
    """Tấm thảm ngồi nhỏ có cốc: đồ trên mặt đất cho góc trống."""
    c = Canvas(30, 22)
    c.box(0, 4, 29, 17, "#ffd66b", "#c99a50", 3)
    for x in range(4, 26, 7):
        c.rect(x, 5, 3, 15, "#ffe39a")
    cup(c, 9, 4, "#b79cf0")
    return item(c, flat=True)


NEW = {f.__name__: f for f in (
    food_cart, lantern_line, patio_table, parasol, parcel_locker, mailbox, cat, slide, swing, notice_board,
    trade_table, stage_step, sleeve_line, birthday_poster, ad_screen, pond, gazebo, terminal_bus, bay_lines,
    ticket_kiosk, luggage_cart, cafe_tray)}

# Cùng một tên trong bản đồ, lần xuất hiện sau đổi dáng màu cho đỡ lặp (theo thứ tự trong JSON).
VARIANTS = {
    "tree": [tree, tree_lime, tree_deep],
    "tree_blossom": [lambda: tree(("#f29ab4", "#f6abc0", "#ffd0dc"), "#fff6f8"), tree_lilac, tree_white],
    "parasol": [parasol, parasol_yellow, parasol_teal],
    "terminal_bus": [terminal_bus, terminal_bus_pink, terminal_bus_green],
    "flowerbed": [flowerbed, flowerbed_tulip, flowerbed_daisy],
    "car": [car, car_cream, car_lilac],
    "picnic": [picnic, picnic_blue, picnic_yellow],
    "bus_shelter": [bus_shelter, bus_shelter_birthday],
}
