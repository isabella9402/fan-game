"""Đồ trên phố. Tên hàm là `art` trong map. Ảnh đặt mép trái ở cột `at`, đáy ở hàng cuối của móng.

flat: hình vẽ trên mặt đất (người giẫm lên); overhead: luôn che người; center: canh giữa móng
(đồ rộng hơn móng như tán cây).
"""
import random

from fronts import LN, album, awning, cup, half_moon
from pixel import Canvas, dark, light, mix, rgb


def item(c, shadow=None, flat=False, overhead=False, center=False, alpha_above=None):
    return dict(img=c.img, shadow=shadow, flat=flat, overhead=overhead, center=center, alpha_above=alpha_above)


def star(c, x, y, col):
    c.rect(x, y - 1, 1, 3, col)
    c.rect(x - 1, y, 3, 1, col)


# ---------- đứng trên phố ----------
def banner_stand():
    c = Canvas(24, 56)
    c.rect(11, 46, 2, 8, "#4a4668")
    c.rect(4, 53, 16, 3, "#4a4668")
    c.rect(0, 0, 24, 3, "#8a5a44")
    c.box(1, 2, 22, 40, "#b79cf0", LN)
    c.rect(3, 4, 18, 36, "#c9b4f6")
    c.poly([(1, 41), (12, 48), (22, 41)], "#b79cf0", LN)
    c.rect(2, 39, 20, 3, "#b79cf0")
    c.box(5, 22, 14, 11, "#fff1e0", LN)                              # bánh sinh nhật
    c.rect(6, 26, 12, 2, "#ff8fa3")
    c.box(8, 15, 8, 8, "#fff1e0", LN)
    c.rect(11, 10, 2, 5, LN)
    c.rect(10, 7, 3, 3, "#ffb02e")
    for x, y in ((5, 8), (19, 11), (6, 36), (18, 37)):
        star(c, x, y, "#ffffff")
    return item(c, shadow=(20, 6))


def bunting():
    c = Canvas(128, 57)          # phần dưới để trống: đáy ảnh trùng đáy quán, dây nằm ở mép mái
    cols = ("#ff8fa3", "#ffd66b", "#8fd1b8", "#b79cf0")
    for i in range(128):
        t = (i % 64) / 63
        y = round(1 + 2 * 4 * t * (1 - t))
        c.rect(i, y, 1, 1, LN)
        if i % 9 == 4:
            c.poly([(i - 3, y + 1), (i + 3, y + 1), (i, y + 5)], cols[(i // 9) % 4], LN)
    return item(c)


def balloons():
    c = Canvas(24, 34)
    for x, y, col in ((0, 5, "#ff8fa3"), (7, 0, "#ffd66b"), (14, 6, "#8fd1b8")):
        c.line(x + 4, y + 11, 12, 32, "#6a5270")
        c.ellipse(x, y, 10, 12, col, LN)
        c.rect(x + 2, y + 2, 2, 3, light(col, 0.5))
    c.rect(10, 31, 5, 3, LN)
    return item(c)


def bush():
    c = Canvas(16, 16)
    for x, y in ((0, 4), (4, 0), (7, 5), (2, 6)):
        c.ellipse(x, y, 9, 9, "#6fb58a", LN)
    for x, y in ((3, 4), (9, 3), (11, 9), (4, 10)):
        c.rect(x, y, 2, 2, "#ffd9e0")
    return item(c, shadow=(18, 6))


def a_frame():
    c = Canvas(16, 24)
    c.box(0, 0, 16, 21, "#b9744f", LN, 1)
    c.rect(2, 2, 12, 17, "#3f4a5e")
    cup(c, 3, 6, "#b79cf0")
    c.rect(1, 21, 2, 3, LN)
    c.rect(13, 21, 2, 3, LN)
    return item(c, shadow=(18, 5))


def planter():
    c = Canvas(16, 22)
    for x, y in ((3, 0), (0, 4), (7, 4), (4, 6)):
        c.ellipse(x, y, 9, 10, "#5fae7e", LN)
        c.rect(x + 2, y + 2, 2, 2, "#8fd1a0")
    for x, y, col in ((5, 2, "#ff8fa3"), (2, 8, "#ffd66b"), (11, 7, "#ff8fa3")):
        c.rect(x, y, 2, 2, col)
    c.poly([(1, 13), (14, 13), (12, 21), (3, 21)], "#c4776a", LN)
    c.rect(1, 13, 14, 2, "#d99080")
    return item(c, shadow=(16, 5))


def street_lamp():
    c = Canvas(16, 56)
    c.rect(7, 12, 3, 42, "#4a4668")
    c.rect(9, 12, 1, 42, LN)
    c.rect(4, 52, 9, 4, "#4a4668")
    c.ellipse(2, 0, 13, 13, "#ffe9a8", LN)
    c.rect(5, 3, 3, 3, "#fffbe8")
    c.rect(5, 12, 7, 3, "#4a4668")
    c.box(10, 18, 6, 14, "#b79cf0", LN)                             # cờ sinh nhật trên cột
    half_moon(c, 13, 26, 2)
    return item(c, shadow=(14, 5))


def bus_shelter():
    c = Canvas(64, 44)
    frame = "#5c7fa3"
    for x in (2, 59):
        c.rect(x, 8, 3, 35, frame)
        c.rect(x + 2, 8, 1, 35, LN)
    c.rect(31, 8, 2, 34, frame)
    c.box(40, 14, 17, 23, "#fff6e6", LN)                            # khung quảng cáo
    c.rect(42, 16, 13, 19, "#6a56a8")
    half_moon(c, 48, 27, 5)
    for k in range(5):
        c.rect(43 + k * 2 + k // 2, 30, 1, 3 + k % 2, "#fff8ec")
    c.box(8, 32, 26, 5, "#b9744f", LN)                              # ghế
    c.rect(10, 37, 2, 5, LN)
    c.rect(30, 37, 2, 5, LN)
    c.rect(5, 28, 25, 1, "#dff2fb")
    # mái kính mờ: nhìn xuyên được người đứng sau
    c.box(0, 0, 64, 10, "#9fc4dc", LN, 3)
    c.rect(2, 2, 60, 2, "#cfe8f4")
    c.rect(1, 8, 62, 1, "#5c7fa3")
    return item(c, shadow=(60, 8), alpha_above=(8, 185))


def bus_sign():
    c = Canvas(16, 42)
    c.rect(7, 12, 2, 28, "#8a86a8")
    c.rect(4, 39, 8, 3, "#4a4668")
    c.ellipse(1, 0, 14, 14, "#5c7fa3", LN)
    c.box(4, 4, 8, 6, "#fff8ec", LN, 1)
    c.rect(5, 5, 6, 2, "#5c7fa3")
    c.rect(5, 10, 2, 1, "#fff8ec")
    c.rect(9, 10, 2, 1, "#fff8ec")
    c.box(3, 18, 10, 11, "#fff6e6", LN)
    for y in (21, 23, 25):
        c.rect(5, y, 6, 1, "#8a86a8")
    return item(c, shadow=(12, 4))


def bench():
    c = Canvas(32, 18)
    c.box(1, 0, 30, 8, "#c48a63", LN, 1)
    c.rect(2, 3, 28, 1, "#9a6446")
    c.box(0, 9, 32, 5, "#d99a68", LN)
    for x in (2, 27):
        c.rect(x, 14, 3, 4, LN)
        c.rect(x + 1, 7, 1, 2, LN)
    return item(c, shadow=(34, 6))


def big_screen():
    c = Canvas(96, 40)
    for x in (10, 82):
        c.rect(x, 30, 4, 9, "#4a4668")
        c.rect(x - 2, 37, 8, 3, LN)
    c.box(0, 0, 96, 32, "#2c2650", LN, 2)
    c.rect(3, 3, 90, 26, "#4a3d86")
    for k in range(5):
        x = 12 + k * 17
        c.poly([(x + 3, 3), (x - 4, 28), (x + 10, 28)], ("#5c4a9e", "#4f5aa8")[k % 2])
    half_moon(c, 48, 15, 9, "#ffe39a")
    for k, h in enumerate((8, 9, 11, 9, 7)):
        x = 22 + k * 12
        c.rect(x, 27 - h, 4, 4, "#fff2e4")
        c.rect(x - 1, 31 - h, 6, h - 3, "#1d1840")
    for x, y in ((8, 8), (87, 7), (80, 18), (15, 20)):
        star(c, x, y, "#fff6d0")
    c.rect(3, 28, 90, 1, "#8fd3e8")
    return item(c, shadow=(92, 8), alpha_above=(31, 200))


def tree(leaf=("#66ab7e", "#6fb586", "#92cc98"), bloom="#ffb9cb"):
    c = Canvas(34, 46)
    c.box(14, 28, 7, 17, "#9a6a52", LN)
    c.rect(16, 30, 2, 12, "#b98468")
    c.rect(11, 43, 13, 2, "#9a6a52")
    for x, y, w, h in ((1, 10, 18, 18), (15, 9, 18, 19), (8, 0, 19, 19), (7, 15, 21, 18)):
        c.ellipse(x, y, w, h, leaf[0], LN)
    for x, y, w, h in ((3, 12, 15, 13), (17, 11, 14, 14), (10, 2, 15, 14), (9, 17, 17, 13)):
        c.ellipse(x, y, w, h, leaf[1])
    for x, y in ((12, 5), (6, 16), (21, 13), (15, 21)):
        c.ellipse(x, y, 7, 5, leaf[2])
    for x, y in ((24, 20), (10, 24), (18, 8), (5, 19), (27, 14), (14, 12)):
        c.rect(x, y, 2, 2, bloom)
    return item(c, shadow=(30, 9), center=True, alpha_above=(34, 190))   # thấy mờ người đứng sau


def tree_blossom():
    return tree(("#f29ab4", "#f6abc0", "#ffd0dc"), "#fff6f8")


def vending():
    c = Canvas(20, 34)
    c.box(0, 0, 20, 33, "#e56b7c", LN, 2)
    c.box(2, 3, 13, 17, "#dff2fb", LN)
    for j in range(3):
        for i in range(3):
            c.rect(4 + i * 4, 5 + j * 5, 2, 4, ("#ffd66b", "#8fd1b8", "#9db4f2")[(i + j) % 3])
    c.rect(16, 6, 2, 3, "#fff8ec")
    c.rect(16, 11, 2, 2, LN)
    c.box(3, 23, 14, 5, "#4a4668", LN)
    c.rect(2, 33, 3, 1, LN)
    c.rect(15, 33, 3, 1, LN)
    return item(c, shadow=(20, 5))


def bicycle():
    c = Canvas(26, 17)
    for x in (0, 15):
        c.ellipse(x, 6, 11, 11, None, LN)
        c.ellipse(x + 1, 7, 9, 9, None, "#8a86a8")
        c.rect(x + 5, 11, 1, 1, LN)
    for x0, y0, x1, y1 in ((5, 11, 10, 5), (10, 5, 18, 6), (18, 6, 20, 11), (10, 5, 12, 11), (5, 11, 12, 11), (12, 11, 18, 6)):
        c.line(x0, y0, x1, y1, "#e5708a")
    c.rect(8, 3, 5, 2, LN)
    c.line(18, 6, 17, 1, LN)
    c.rect(16, 1, 5, 1, LN)
    c.box(19, 3, 7, 5, "#d8ac78", LN)
    return item(c, shadow=(28, 4))


def pots():
    c = Canvas(30, 17)
    for x, h, col in ((0, 9, "#c4776a"), (10, 12, "#8fb6c9"), (21, 8, "#d99a68")):
        top = 16 - h
        c.ellipse(x, top - 6, 9, 9, "#5fae7e", LN)
        c.rect(x + 3, top - 4, 2, 2, ("#ff8fa3", "#ffd66b", "#c9b4f6")[x // 10])
        c.box(x + 1, top, 7, h, col, LN)
    return item(c)


def crates():
    c = Canvas(30, 17)
    for x, y in ((0, 6), (14, 7), (6, 0)):
        c.box(x, y, 15, 10, "#c48a54", LN)
        c.rect(x + 2, y + 3, 11, 1, "#a06c40")
        c.rect(x + 2, y + 6, 11, 1, "#a06c40")
    return item(c)


def parcel_stack():
    c = Canvas(20, 18)
    for x, y, w, h, tape in ((0, 7, 13, 11, "#ff8fa3"), (10, 9, 10, 9, "#8fd1b8"), (3, 0, 9, 8, "#9db4f2")):
        c.box(x, y, w, h, "#d8ac78", LN)
        c.rect(x + w // 2 - 1, y + 1, 2, h - 2, tape)
    return item(c)


# ---------- xe đỗ dưới lòng đường ----------
def wheels(c, xs, y):
    for x in xs:
        c.ellipse(x, y, 9, 9, "#3b3352", LN)
        c.ellipse(x + 3, y + 3, 3, 3, "#c9c2da")


def car(body="#f4a9b4"):
    c = Canvas(44, 24)
    c.round(8, 0, 27, 14, 5, body, LN)
    c.box(12, 3, 9, 7, "#cfe8f4", LN, 2)
    c.box(22, 3, 9, 7, "#cfe8f4", LN, 2)
    c.round(0, 9, 44, 11, 4, body, LN)
    c.rect(2, 15, 40, 1, dark(body, 0.2))
    c.rect(40, 11, 3, 3, "#fff1c4")
    c.rect(1, 11, 2, 3, "#e5533d")
    wheels(c, (5, 30), 15)
    return item(c, shadow=(44, 6))


def car_mint():
    return car("#8fd1c4")


def van():
    c = Canvas(48, 28)
    c.round(0, 2, 34, 21, 3, "#f7e3b0", LN)
    c.round(31, 8, 17, 15, 4, "#f2b84b", LN)
    c.box(35, 11, 9, 6, "#cfe8f4", LN, 1)
    c.box(7, 7, 18, 11, "#fff8ec", LN, 1)
    c.box(12, 9, 8, 7, "#d8ac78", LN)
    c.rect(15, 10, 2, 5, "#ff8fa3")
    c.rect(1, 19, 46, 1, "#c99a50")
    wheels(c, (4, 34), 19)
    return item(c, shadow=(48, 6))


def scooter():
    c = Canvas(26, 22)
    c.round(2, 9, 16, 7, 3, "#8fb6c9", LN)
    c.box(3, 6, 10, 4, "#4a4668", LN, 1)
    c.line(19, 14, 21, 3, LN)
    c.line(20, 14, 22, 3, "#8fb6c9")
    c.rect(18, 2, 7, 2, LN)
    c.box(18, 8, 6, 7, "#8fb6c9", LN, 2)
    c.box(0, 1, 9, 6, "#fff6e6", LN, 1)
    wheels(c, (1, 16), 13)
    return item(c, shadow=(26, 5))


def bus():
    c = Canvas(112, 32)
    c.round(0, 0, 112, 28, 6, "#b79cf0", LN)
    c.rect(3, 2, 106, 3, "#d5c4f8")
    for x in range(6, 86, 16):
        c.box(x, 7, 13, 10, "#cfe8f4", LN, 2)
        c.line(x + 2, 12, x + 5, 9, "#ffffff")
    c.box(90, 7, 18, 17, "#4a5a7e", LN, 2)
    c.rect(99, 9, 1, 13, "#cfe8f4")
    c.rect(2, 20, 86, 3, "#fff1e0")
    for x in (10, 40, 70):
        half_moon(c, x, 21, 3)
    c.rect(108, 21, 3, 4, "#fff1c4")
    wheels(c, (12, 74), 23)
    return item(c, shadow=(112, 8))


# ---------- hình trên mặt đất (không chặn đường) ----------
def chalk_moon():
    c = Canvas(48, 28)
    w, p, y = "#fff8ff", "#e58fb0", "#e8b64a"
    c.d.arc([10, 3, 38, 31], 180, 360, fill=rgb(p), width=2)
    c.rect(9, 17, 31, 2, p)
    c.rect(22, 9, 4, 4, y)
    for x, yy in ((4, 7), (43, 5), (44, 20), (5, 22), (25, 1)):
        star(c, x, yy, y)
    for x in (14, 28):
        c.rect(x, 22, 2, 2, p)
        c.rect(x + 4, 22, 2, 2, p)
        c.rect(x, 24, 6, 1, p)
        c.rect(x + 2, 25, 2, 2, p)
    return item(c, flat=True)


def chalk_hearts():
    c = Canvas(30, 40)
    for x, y, col in ((4, 30, "#e58fb0"), (18, 23, "#8a6fd0"), (7, 14, "#e8a23a"), (19, 5, "#e58fb0")):
        c.rect(x, y, 3, 2, col)
        c.rect(x + 4, y, 3, 2, col)
        c.rect(x, y + 2, 7, 2, col)
        c.rect(x + 1, y + 4, 5, 1, col)
        c.rect(x + 2, y + 5, 3, 1, col)
        c.rect(x + 3, y + 6, 1, 1, col)
    return item(c, flat=True)


def manhole():
    c = Canvas(16, 12)
    c.ellipse(0, 0, 16, 12, "#b9a9b6", "#8f7f92")
    c.ellipse(3, 2, 10, 8, "#c7b8c3", "#8f7f92")
    half_moon(c, 8, 7, 3, "#d8cbd5")
    return item(c, flat=True)


def petals():
    c = Canvas(30, 14)
    rnd = random.Random(5)
    for _ in range(14):
        x, y = rnd.randrange(28), rnd.randrange(12)
        col = rnd.choice(["#ffb9cb", "#ffd9e0", "#f08fae"])
        c.rect(x, y, 2, 1, col)
        c.rect(x + 1, y + 1, 1, 1, col)
    return item(c, flat=True)


def confetti():
    c = Canvas(44, 22)
    rnd = random.Random(9)
    for _ in range(26):
        x, y = rnd.randrange(42), rnd.randrange(20)
        col = rnd.choice(["#ff6f86", "#ffd66b", "#7fc8b4", "#8a6fd0", "#ffffff"])
        c.rect(x, y, 2 if rnd.random() < 0.5 else 1, 1 if rnd.random() < 0.5 else 2, col)
    return item(c, flat=True)


def mosaic(ring=("#c9b4d6", "#a78fb4", "#eadfe6", "#d9c8e4")):
    """Vòng gạch ghép hình nửa trăng giữa quảng trường."""
    c = Canvas(64, 48)
    c.ellipse(0, 0, 64, 48, ring[0], ring[1])
    c.ellipse(5, 4, 54, 40, ring[2], ring[1])
    c.ellipse(10, 8, 44, 32, ring[3])
    c.d.pieslice([18, 14, 46, 42], 180, 360, fill=rgb("#f6d98a"), outline=rgb("#a78fb4"))
    c.rect(30, 19, 4, 4, "#a98bd0")
    for x, y in ((14, 24), (49, 24), (31, 34), (22, 12), (41, 12)):
        star(c, x, y, "#fff8ec")
    return item(c, flat=True, center=True)


def stone_circle():
    it = mosaic(("#c9b79a", "#a08c78", "#efe3c8", "#dccaa8"))
    return it


def flowerbed():
    c = Canvas(48, 24)
    rnd = random.Random(13)
    for x, y, w, h in ((0, 6, 18, 14), (10, 2, 20, 16), (24, 7, 18, 15), (32, 3, 16, 13), (14, 10, 18, 13)):
        c.ellipse(x, y, w, h, "#8cc283")
    for _ in range(34):
        x, y = rnd.randrange(3, 44), rnd.randrange(5, 19)
        c.rect(x, y + 2, 3, 1, "#6fa872")
        col = rnd.choice(["#ff9fb4", "#ffd66b", "#c9b4f6", "#fff6e6"])
        c.rect(x + 1, y, 1, 3, col)
        c.rect(x, y + 1, 3, 1, col)
    return item(c, flat=True)


def picnic():
    c = Canvas(40, 28)
    c.box(0, 2, 38, 25, "#f4a9b4", "#c4768a", 2)
    for x in range(4, 36, 8):
        c.rect(x, 3, 3, 23, "#f8c3ca")
    for y in range(7, 25, 8):
        c.rect(1, y, 36, 3, "#f8c3ca")
    c.box(5, 6, 10, 12, "#b79cf0", LN, 1)                           # album đang mở
    half_moon(c, 10, 13, 3)
    for x, col in ((19, "#ffd66b"), (25, "#8fd1b8")):
        c.box(x, 14 - (x % 2) * 3, 5, 8, col, LN)
    c.ellipse(27, 4, 8, 8, "#fff6e6", LN)
    c.rect(30, 6, 3, 3, "#ff8fa3")
    return item(c, flat=True)


def stepping_stones():
    c = Canvas(48, 20)
    for x, y in ((1, 9), (14, 3), (26, 11), (38, 5)):
        c.ellipse(x, y, 10, 7, "#d8cfd8", "#a89ab0")
        c.rect(x + 2, y + 1, 4, 1, "#eee8ee")
    return item(c, flat=True)


def drain():
    c = Canvas(16, 6)
    c.box(1, 0, 14, 6, "#8f839c", "#5f5470")
    for x in range(3, 13, 3):
        c.rect(x, 1, 1, 4, "#4f4560")
    return item(c, flat=True)


def string_lights():
    """Dây đèn giăng ngang ngõ, luôn ở trên đầu người."""
    c = Canvas(32, 12)
    for x in range(32):
        t = x / 31
        y = round(1 + 5 * 4 * t * (1 - t))
        c.rect(x, y, 1, 1, LN)
        if x % 6 == 3:
            col = ("#ffe39a", "#ffb0c0", "#bfe8da")[(x // 6) % 3]
            c.rect(x - 1, y + 1, 3, 3, col)
            c.rect(x, y + 4, 1, 1, col)
    return item(c, overhead=True)


PROPS = {f.__name__: f for f in (
    banner_stand, bunting, balloons, bush, a_frame, planter, street_lamp, bus_shelter, bus_sign, bench,
    big_screen, tree, tree_blossom, vending, bicycle, pots, crates, parcel_stack, car, car_mint, van, scooter, bus,
    chalk_moon, chalk_hearts, manhole, petals, confetti, mosaic, stone_circle, flowerbed, picnic, stepping_stones, drain,
    string_lights)}
