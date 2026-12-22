"""Mặt tiền của khu phố lớn. Mỗi nhà một dáng mái và một màu riêng để nhận ra từ xa.

Cửa nằm đúng cột của spot "*-door": cột w//2, tức giữa ảnh với các nhà rộng số ô lẻ.
"""
from fronts import GLASS, LIT, LN, awning, door, flower_box, shingles, sign, wall, window
from pixel import Canvas, dark, light, rgb

DOOR_W, DOOR_H = 30, 36


def steam(c, x, y):
    for dx, dy, r in ((0, 6, 7), (5, 1, 8), (-1, -4, 5)):
        c.ellipse(x + dx, y + dy, r, r, (255, 250, 246, 225))


def lantern(c, x, y, col="#e5533d"):
    c.rect(x + 4, y - 3, 1, 3, LN)
    c.ellipse(x, y, 10, 12, col, LN)
    c.rect(x + 2, y - 1, 6, 2, "#ffd66b")
    c.rect(x + 2, y + 11, 6, 2, "#ffd66b")
    c.rect(x + 2, y + 3, 1, 5, light(col, 0.5))


def bricks(c, x, y, w, h, col):
    for j, yy in enumerate(range(y + 5, y + h - 6, 6)):
        c.rect(x + 1, yy, w - 2, 1, dark(col, 0.12))
        for xx in range(x + 4 + (j % 2) * 6, x + w - 3, 12):
            c.rect(xx, yy - 5, 1, 5, dark(col, 0.1))


def gable(c, x, y, w, h, col, inset):
    """Mái dốc hình thang, ngói kẻ ngang."""
    c.poly([(x, y + h), (x + inset, y), (x + w - 1 - inset, y), (x + w - 1, y + h)], col, LN)
    for j, yy in enumerate(range(y + 5, y + h, 6)):
        side = inset * (y + h - yy) // h
        c.rect(x + side + 2, yy, w - 4 - side * 2, 1, dark(col, 0.2))
        for xx in range(x + side + 6 + (j % 2) * 5, x + w - side - 4, 10):
            c.rect(xx, yy - 4, 1, 4, dark(col, 0.14))
    c.rect(x + inset + 1, y + 1, w - 2 - inset * 2, 2, light(col, 0.3))


# ---------- khu nhà ở ----------
def house_a(wall_col="#e8a690", roof="#9c4a58", door_col="#5a7a9a", curtain="#fff1d6"):
    """Nhà gạch hai tầng, mái hồi có cửa sổ tròn trên gác."""
    c = Canvas(112, 94)
    c.box(84, 4, 10, 20, "#a9645c", LN)
    c.rect(82, 3, 14, 4, "#7a4650")
    gable(c, 2, 12, 108, 22, roof, 26)
    wall(c, 5, 33, 102, 61, wall_col)
    bricks(c, 5, 33, 102, 61, wall_col)
    c.box(3, 31, 106, 5, "#fff3e4", LN)
    c.poly([(40, 33), (56, 2), (72, 33)], wall_col, LN)              # đầu hồi
    c.line(38, 33, 56, 1, roof)
    c.line(74, 33, 56, 1, roof)
    c.line(39, 33, 56, 2, roof)
    c.line(73, 33, 56, 2, roof)
    c.ellipse(50, 14, 13, 13, "#cfe3f4", LN)
    c.rect(56, 15, 1, 11, "#fff3e4")
    c.rect(51, 20, 11, 1, "#fff3e4")
    for x in (11, 79):
        window(c, x, 40, 22, 17, "#cfe3f4")
        c.poly([(x + 2, 42), (x + 9, 42), (x + 2, 52)], curtain)
        c.poly([(x + 19, 42), (x + 12, 42), (x + 19, 52)], curtain)
        window(c, x, 66, 22, 17, GLASS)
        flower_box(c, x - 1, 85, 24)
    door(c, 56, 93, door_col, w=DOOR_W, h=DOOR_H)
    c.box(38, 50, 36, 6, "#fff3e4", LN, 1)                           # mái che cửa
    c.rect(39, 56, 34, 2, dark(wall_col, 0.3))
    return c.img


def house_a2():
    return house_a("#f4e2bd", "#4f7f74", "#b4586a", "#ff9fb0")


def house_b():
    """Nhà ống mái bằng: bồn nước, dây phơi trên sân thượng."""
    c = Canvas(112, 100)
    sky, trim = "#bfd9e6", "#8a5a44"
    c.box(10, 6, 26, 22, "#5c8fb0", LN, 5)                           # bồn nước
    c.rect(12, 12, 22, 1, "#8fb6c9")
    c.rect(12, 20, 22, 1, "#8fb6c9")
    c.rect(14, 28, 2, 8, LN)
    c.rect(30, 28, 2, 8, LN)
    c.rect(48, 12, 2, 24, LN)
    c.rect(98, 12, 2, 24, LN)
    c.line(49, 14, 98, 14, LN)
    for x, col, h in ((52, "#ff8fa3", 14), (63, "#fff6e6", 11), (74, "#ffd66b", 15), (86, "#8fd1b8", 10)):
        c.box(x, 15, 9, h, col, LN)
        c.rect(x + 1, 14, 1, 3, "#b9744f")
    for x in range(6, 106, 9):                                       # lan can
        c.rect(x, 30, 2, 8, "#fff3e4")
    c.rect(3, 28, 106, 3, "#fff3e4")
    c.rect(3, 31, 106, 1, LN)
    wall(c, 4, 36, 104, 64, sky)
    c.box(2, 35, 108, 6, trim, LN)
    for x in (10, 43, 76):
        window(c, x, 45, 25, 15, "#fff0c4")
        c.rect(x - 1, 61, 27, 3, trim)
    for x in (10, 76):
        window(c, x, 70, 25, 19, "#cfe3f4")
        c.rect(x + 2, 80, 21, 1, "#6a86a0")
    door(c, 56, 99, "#2f6f66", w=DOOR_W, h=DOOR_H, glass="#ffe0a8")
    return c.img


def house_c():
    """Nhà thấp mái xanh chìa rộng, tường gỗ, hai trụ cổng."""
    c = Canvas(112, 86)
    wood, roof = "#dca878", "#3f8a80"
    wall(c, 8, 32, 96, 54, wood)
    for x in range(16, 100, 8):
        c.rect(x, 33, 1, 46, dark(wood, 0.16))
    gable(c, 0, 6, 112, 30, roof, 30)
    c.box(34, 2, 44, 7, dark(roof, 0.2), LN, 2)
    c.rect(1, 36, 110, 3, dark(roof, 0.35))
    for x in (13, 76):
        window(c, x, 46, 23, 24, GLASS)
        c.rect(x + 2, 57, 19, 1, "#fff3e4")
    door(c, 56, 85, "#7a4a3a", w=DOOR_W, h=DOOR_H)
    for x in (1, 101):                                               # trụ cổng đá có chậu cây
        c.box(x, 62, 10, 24, "#cfc4cc", LN)
        c.rect(x + 1, 68, 8, 1, "#a99aac")
        c.rect(x + 1, 76, 8, 1, "#a99aac")
        c.ellipse(x, 52, 10, 11, "#5fae7e", LN)
        c.rect(x + 3, 55, 2, 2, "#ffd9e0")
    return c.img


# ---------- phố ăn uống: mỗi quán một món khổng lồ trên mái ----------
def eatery(c, wall_col, roof, rise=40):
    wall(c, 2, rise, 76, c.h - rise, wall_col)
    shingles(c, 0, rise - 8, 80, 12, roof)


def tteok():
    c = Canvas(80, 102)
    eatery(c, "#ffe0bd", "#d2484f")
    c.round(16, 14, 48, 22, 8, "#5a4a66", LN)                        # nồi
    c.rect(10, 18, 7, 4, LN)
    c.rect(63, 18, 7, 4, LN)
    c.ellipse(17, 8, 46, 14, "#e5533d", LN)
    for x, y in ((24, 10), (34, 13), (43, 9), (50, 14), (29, 16)):
        c.round(x, y, 9, 4, 2, "#fff3e4", "#c4463a")
    c.rect(38, 11, 3, 2, "#8fd16a")
    steam(c, 22, -2)
    steam(c, 48, 0)
    awning(c, 3, 50, 74, "#e5533d", h=9)
    for x in (4, 66):
        lantern(c, x, 65)
    door(c, 40, 101, "#8a3f44", w=DOOR_W, h=DOOR_H)
    return c.img


def noodle():
    c = Canvas(80, 102)
    navy = "#3d5a80"
    eatery(c, "#efeadd", navy)
    c.line(50, 14, 70, 0, "#b9744f")                                 # đũa
    c.line(51, 15, 71, 1, "#b9744f")
    c.line(44, 13, 62, -2, "#b9744f")
    c.ellipse(14, 9, 52, 16, "#ffe39a", LN)                          # mì
    for x in range(20, 58, 7):
        c.line(x, 14, x + 5, 18, "#d9a640")
    c.ellipse(24, 11, 12, 8, "#fff8ec", "#d9a640")
    c.ellipse(29, 13, 4, 4, "#ff9a3d")
    c.d.pieslice([14, 0, 65, 37], 0, 180, fill=rgb("#4a78c4"), outline=rgb(LN))
    c.rect(19, 24, 42, 3, "#fff6e6")
    c.box(30, 35, 20, 4, "#4a78c4", LN)
    steam(c, 18, -1)
    for i, x in enumerate(range(22, 58, 9)):                          # rèm vải trước cửa
        c.box(x, 58, 10, 17, navy, LN)
        c.ellipse(x + 2, 62, 6, 6, "#fff6e6")
    c.rect(20, 56, 40, 3, "#8a5a44")
    for x in (6, 64):
        window(c, x, 62, 11, 22, "#ffe0a8", cross=False)
    door_under = 101 - DOOR_H
    c.box(25, door_under + 10, 30, DOOR_H - 10, "#6a4a3a", LN)
    c.box(28, door_under + 13, 24, DOOR_H - 16, LIT, LN)
    c.rect(40, door_under + 14, 1, DOOR_H - 18, LN)
    lantern(c, 4, 46, "#ffd04f")
    return c.img


def gimbap():
    c = Canvas(80, 102)
    green = "#4f9a5e"
    eatery(c, "#dff0c4", green)
    c.round(36, 8, 36, 26, 8, "#2c3b34", LN)                         # cuộn cơm
    for x in (48, 60):
        c.rect(x, 9, 2, 24, "#48604f")
    c.ellipse(9, 4, 33, 33, "#2c3b34", LN)                           # lát cắt
    c.ellipse(13, 8, 25, 25, "#fff8ec")
    c.rect(19, 14, 6, 6, "#ffd04f")
    c.rect(26, 14, 6, 6, "#ff8a3d")
    c.rect(19, 21, 6, 6, "#5fae5e")
    c.rect(26, 21, 6, 6, "#ff8fa3")
    awning(c, 3, 50, 74, "#ffd04f", h=9)
    for x in (5, 62):
        window(c, x, 66, 13, 20, GLASS, cross=False)
        c.rect(x + 2, 76, 9, 2, "#b9744f")
    door(c, 40, 101, "#3f6f4a", w=DOOR_W, h=DOOR_H)
    return c.img


def chicken():
    c = Canvas(112, 98)
    wall(c, 2, 36, 108, 62, "#ffd66b")
    shingles(c, 0, 29, 112, 12, "#b8532f")
    c.line(70, 24, 84, 30, "#fff6e6")                                # đùi gà: xương
    for dy in range(-3, 4):
        c.line(66, 18 + dy, 82, 29 + dy, "#fff6e6" if abs(dy) < 3 else LN)
    c.ellipse(78, 23, 11, 11, "#fff6e6", LN)
    c.ellipse(82, 29, 10, 10, "#fff6e6", LN)
    c.ellipse(32, 0, 42, 32, "#d9822f", LN)
    c.ellipse(37, 4, 22, 14, "#f2a84a")
    for x, y in ((45, 20), (58, 17), (52, 25), (64, 10), (40, 15)):
        c.rect(x, y, 3, 2, "#a85a20")
    awning(c, 4, 45, 104, "#e5533d", "#ffd66b", h=9)
    for x in (8, 82):
        window(c, x, 61, 22, 25, "#fff0c4")
        c.rect(x + 3, 76, 16, 2, "#8a5a44")
        c.ellipse(x + 5, 68, 12, 9, "#d9822f", LN)
    for x in (31, 71):
        lantern(c, x, 62)
    door(c, 56, 97, "#8a3f44", w=26, h=DOOR_H)
    return c.img


# ---------- tiệm khác ----------
def envelope(c, x, y, w, h):
    c.box(x, y, w, h, "#fff8ec", LN)
    c.line(x + 1, y + 1, x + w // 2, y + h // 2 + 1, LN)
    c.line(x + w - 2, y + 1, x + w // 2, y + h // 2 + 1, LN)


def post():
    c = Canvas(144, 102)
    red = "#d9525e"
    c.d.pieslice([36, 2, 107, 74], 180, 360, fill=rgb(red), outline=rgb(LN))      # mái vòm
    envelope(c, 56, 12, 32, 21)
    c.ellipse(68, 23, 8, 8, "#ffd66b", LN)
    wall(c, 3, 40, 138, 62, "#fbe9de")
    c.box(0, 36, 144, 9, red, LN)
    sign(c, 46, 47, 52, "POST", red, "#fff8ec")
    for x in (10, 100):
        window(c, x, 52, 34, 26, "#cfe3f4")
        envelope(c, x + 10, 61, 15, 10)
        c.box(x, 82, 34, 12, red, LN)                                # sọt thư
        for k in range(3):
            c.rect(x + 3 + k * 11, 85, 7, 2, "#fff1d6")
    door(c, 72, 101, "#8a3f4a", w=DOOR_W, h=DOOR_H)
    return c.img


def mart():
    """Cửa hàng tiện lợi: hộp trắng, dải sọc xanh cam, kính sáng suốt mặt tiền."""
    c = Canvas(144, 88)
    teal, orange = "#2fa79a", "#ff9a3d"
    for x in (14, 106):
        c.box(x, 8, 24, 14, "#d9d4e8", LN, 2)
        c.ellipse(x + 6, 10, 10, 10, "#9a93b8", LN)
    wall(c, 1, 20, 142, 68, "#f6f4fb")
    c.box(0, 18, 144, 9, teal, LN)
    c.rect(1, 27, 142, 7, orange)
    c.rect(1, 34, 142, 4, teal)
    c.box(58, 14, 28, 22, "#fff8ec", LN, 3)
    c.text(66, 22, "24", "#2f7a6a", "b")
    for x0 in (6, 94):
        c.box(x0, 42, 44, 40, "#d6f0f6", LN)
        for j in range(3):
            c.rect(x0 + 2, 54 + j * 11, 40, 2, "#8aa8c8")
            for k in range(7):
                col = ("#ff8fa3", "#ffd66b", "#8fd1b8", "#b79cf0", "#ff9a3d")[(k + j * 2) % 5]
                c.rect(x0 + 4 + k * 5 + k // 2, 46 + j * 11, 4, 8, col)
    door(c, 72, 87, "#8aa8c8", w=32, h=42, glass="#e9fbff")
    c.rect(58, 62, 28, 3, teal)
    return c.img


def photobooth():
    """Tiệm chụp ảnh: hồng đậm, dải phim bốn khung khổng lồ hai bên, rèm đỏ."""
    c = Canvas(144, 100)
    pink, plum = "#ff8fb0", "#5a3560"
    for x0 in (6, 116):
        c.box(x0, 4, 22, 58, "#fff8ec", LN, 2)
        for k in range(4):
            y = 7 + k * 13
            c.rect(x0 + 3, y, 16, 11, ("#b79cf0", "#8fd1b8", "#ffd66b", "#9db4f2")[k])
            c.ellipse(x0 + 7, y + 1, 8, 7, "#ffd9b8", LN)
            c.rect(x0 + 6, y + 8, 10, 3, plum)
    c.box(48, 14, 48, 26, plum, LN, 4)                               # máy ảnh
    c.box(56, 10, 16, 6, plum, LN, 1)
    c.ellipse(62, 17, 20, 20, "#cfe8f4", LN)
    c.ellipse(67, 22, 10, 10, "#4a4668")
    c.rect(69, 24, 3, 3, "#ffffff")
    c.rect(52, 19, 6, 4, "#ffd66b")
    wall(c, 2, 46, 140, 54, pink)
    for x in (6, 116):
        c.rect(x, 46, 22, 16, "#fff8ec")
        c.rect(x, 61, 22, 1, LN)
    shingles(c, 0, 38, 144, 10, plum)
    sign(c, 44, 49, 56, "PHOTO", "#fff1d6", plum)
    for x0 in (8, 100):
        c.box(x0, 66, 36, 34, "#3b2440", LN)
        for k in range(4):
            c.rect(x0 + 2 + k * 9, 67, 7, 25 - (k % 2) * 3, ("#d9475c", "#c23a52")[k % 2])
        c.rect(x0 + 1, 66, 34, 3, "#ffd66b")
    door(c, 72, 99, plum, w=DOOR_W, h=DOOR_H, glass="#ffd9e6")
    return c.img


def note(c, x, y, col):
    c.ellipse(x, y + 7, 6, 5, col, LN)
    c.rect(x + 5, y, 2, 10, col)
    c.rect(x + 5, y, 6, 3, col)


def karaoke():
    """Phòng hát: tím đậm, micro to nhô lên, chữ neon."""
    c = Canvas(144, 78)
    deep, cyan, rose = "#453470", "#7ff0e0", "#ff7fb0"
    wall(c, 2, 14, 140, 64, deep)
    c.box(0, 12, 144, 8, "#2c2250", LN)
    for k, x in enumerate(range(5, 140, 9)):
        c.rect(x, 15, 3, 3, (rose, "#ffd66b", cyan)[k % 3])
    c.box(10, 30, 9, 30, "#c9c2da", LN, 2)                           # micro
    c.ellipse(4, 6, 22, 26, "#e9e4f4", LN)
    for y in range(11, 29, 5):
        c.rect(6, y, 18, 1, "#9a93b8")
    c.rect(14, 8, 1, 22, "#9a93b8")
    c.rect(9, 33, 11, 3, rose)
    c.box(40, 23, 64, 16, "#1d1840", cyan, 4)
    c.text(52, 27, "SING", rose, "b")
    note(c, 85, 26, cyan)
    for k, x0 in enumerate((30, 94)):
        c.box(x0, 46, 22, 24, "#2c2250", LN, 3)
        c.rect(x0 + 3, 49, 16, 18, ("#ff9fc4", "#8fd8f0")[k])
        note(c, x0 + 6, 52, deep)
    note(c, 116, 26, "#ffd66b")
    note(c, 128, 46, cyan)
    note(c, 118, 56, rose)
    door(c, 72, 77, rose, w=DOOR_W, h=34, glass="#4a3a86")
    c.rect(65, 56, 2, 8, cyan)
    return c.img


def terminal():
    """Bến xe: dãy dài mái xanh thép, tháp đồng hồ, bảng giờ chạy."""
    c = Canvas(176, 100)
    steel = "#3f6f9c"
    c.box(70, 8, 36, 34, "#dfe4f0", LN)
    c.poly([(66, 10), (88, -1), (109, 10)], steel, LN)
    c.ellipse(77, 12, 22, 22, "#fff8ec", LN)
    c.rect(87, 16, 2, 8, LN)
    c.rect(88, 23, 6, 2, LN)
    wall(c, 4, 40, 168, 60, "#dfe4f0")
    shingles(c, 0, 30, 70, 14, steel)
    shingles(c, 106, 30, 70, 14, steel)
    c.box(66, 36, 44, 16, "#ffd66b", LN, 2)
    c.text(79, 41, "BUS", "#4a3a6e", "b")
    for x0 in (10, 122):                                             # bảng giờ: các dòng màu
        c.box(x0, 48, 44, 26, "#24304f", LN)
        for j in range(4):
            y = 52 + j * 5
            c.rect(x0 + 3, y, 8, 2, ("#ff8fa3", "#8fd1b8", "#ffd66b", "#b79cf0")[j])
            c.rect(x0 + 13, y, 18 - (j % 3) * 3, 2, "#cfe8f4")
            c.rect(x0 + 35, y, 6, 2, "#ffd66b")
        for k in range(3):
            window(c, x0 + k * 15, 80, 13, 14, "#cfe3f4", frame="#8fa6c8", cross=False)
    for x in (62, 108):
        c.box(x, 56, 6, 44, steel, LN)
    door(c, 88, 99, steel, w=34, h=40, glass="#cfe3f4")
    return c.img


FRONTS_TOWN = {
    "front_house_a": [house_a, house_a2], "front_house_b": [house_b], "front_house_c": [house_c],
    "front_eatery_tteok": [tteok], "front_eatery_noodle": [noodle], "front_eatery_gimbap": [gimbap],
    "front_eatery_chicken": [chicken], "front_post": [post], "front_mart": [mart],
    "front_photobooth": [photobooth], "front_karaoke": [karaoke], "front_terminal": [terminal],
}
