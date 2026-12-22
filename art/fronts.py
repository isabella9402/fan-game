"""Sáu mặt tiền của khu phố. Mỗi hàm trả về một ảnh; đáy ảnh nằm trên hàng cuối của móng."""
from pixel import Canvas, dark, light, mix, rgb, text_width

LN = "#4a2c44"
GLASS, LIT = "#ffe6b8", "#ffd99a"


def awning(c, x, y, w, c1, c2="#fff1e0", h=8):
    for i, xx in enumerate(range(x, x + w, 8)):
        col = c1 if i % 2 == 0 else c2
        ww = min(8, x + w - xx)
        c.rect(xx, y, ww, h, col)
        c.ellipse(xx, y + h - 4, ww, 7, col)
        c.rect(xx, y, 1, h, dark(col, 0.12))
    c.rect(x, y, w, 2, dark(c1, 0.25))
    c.rect(x - 1, y - 1, w + 2, 1, LN)


def sign(c, x, y, w, text, bg, ink, h=13):
    c.box(x, y, w, h, bg, LN, 2)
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


def cup(c, x, y, sleeve):
    c.poly([(x, y + 2), (x + 10, y + 2), (x + 8, y + 16), (x + 2, y + 16)], "#fff8ef", LN)
    c.rect(x - 1, y, 13, 3, "#e9dff2")
    c.rect(x - 1, y - 1, 13, 1, LN)
    c.rect(x + 6, y - 5, 2, 4, "#ff8fa3")
    c.rect(x + 1, y + 6, 9, 6, sleeve)
    c.rect(x + 1, y + 6, 9, 1, light(sleeve, 0.35))
    c.d.pieslice([x + 3, y + 7, x + 7, y + 13], 180, 360, fill=rgb("#fff1c4"))


def half_moon(c, x, y, r, col="#ffd66b"):
    """Dấu nửa trăng có chấm (fermata), hoạ tiết chung của phố."""
    c.d.pieslice([x - r, y - r, x + r, y + r], 180, 360, fill=rgb(col), outline=rgb(LN))
    c.rect(x - 1, y - r // 2 - 1, 2, 2, LN)


def wall(c, x, y, w, h, col):
    c.box(x, y, w, h, col, LN)
    c.rect(x + w - 4, y + 1, 3, h - 2, dark(col, 0.1))
    c.rect(x + 1, y + h - 5, w - 2, 4, dark(col, 0.22))          # chân tường
    c.rect(x + 1, y + h - 6, w - 2, 1, light(col, 0.3))


def door(c, cx, bottom, frame, w=24, h=33, glass=LIT):
    x, y = cx - w // 2, bottom - h
    c.box(x, y, w, h, frame, LN, 3)
    c.box(x + 3, y + 3, w - 6, h - 6, glass, LN, 2)
    c.rect(cx, y + 4, 1, h - 8, LN)
    c.rect(cx - 3, y + h - 15, 2, 5, "#8a5a44")
    c.rect(cx + 2, y + h - 15, 2, 5, "#8a5a44")
    c.rect(x + 4, y + 5, 2, 8, "#fff6e0")
    c.rect(x - 1, bottom - 3, w + 2, 3, "#b9a9b6")


def window(c, x, y, w, h, glass=GLASS, frame="#fff3e4", cross=True):
    c.box(x, y, w, h, frame, LN, 1)
    c.rect(x + 2, y + 2, w - 4, h - 4, glass)
    if cross:
        c.rect(x + w // 2, y + 2, 1, h - 4, frame)
    c.line(x + 4, y + 6, x + 8, y + 2 + 1, "#fffaf0")
    c.rect(x - 1, y + h, w + 2, 2, dark(frame, 0.2))


def flower_box(c, x, y, w):
    c.box(x, y, w, 5, "#b9744f", LN)
    for i, xx in enumerate(range(x + 2, x + w - 3, 4)):
        c.ellipse(xx - 1, y - 4, 5, 5, "#6fb58a")
        c.rect(xx, y - 4 + (i % 2), 2, 2, ("#ff8fa3", "#ffd66b", "#c9b4f6")[i % 3])


def shingles(c, x, y, w, h, col):
    c.box(x, y, w, h, col, LN)
    for j, yy in enumerate(range(y + 4, y + h - 1, 5)):
        c.rect(x + 1, yy, w - 2, 1, dark(col, 0.2))
        for xx in range(x + 3 + (j % 2) * 4, x + w - 2, 8):
            c.rect(xx, yy - 4, 1, 4, dark(col, 0.14))
    c.rect(x + 1, y + 1, w - 2, 2, light(col, 0.25))


def home():
    c = Canvas(144, 104)
    cream, roof = "#f7dfa8", "#c8776a"
    c.box(100, 6, 11, 18, "#a9645c", LN)                          # ống khói
    c.rect(98, 4, 15, 4, "#8a4e52")
    c.line(30, 12, 30, 2, LN)
    c.line(25, 4, 35, 4, LN)
    c.poly([(2, 46), (22, 14), (121, 14), (141, 46)], roof, LN)
    for j, yy in enumerate(range(20, 46, 6)):
        inset = 2 + (46 - yy) * 20 // 32
        c.rect(inset + 1, yy, 141 - inset * 2, 1, dark(roof, 0.2))
        for xx in range(inset + 6 + (j % 2) * 5, 138 - inset, 10):
            c.rect(xx, yy - 5, 1, 5, dark(roof, 0.14))
    c.rect(23, 15, 98, 2, light(roof, 0.3))
    wall(c, 4, 45, 136, 59, cream)
    c.rect(5, 46, 134, 3, dark(cream, 0.2))
    c.box(2, 43, 140, 4, "#fff3e4", LN)
    for x in (14, 98):
        window(c, x, 56, 34, 27, "#cfe3f4")
        c.poly([(x + 2, 58), (x + 12, 58), (x + 2, 74)], "#ff9fb0")   # rèm
        c.poly([(x + 31, 58), (x + 21, 58), (x + 31, 74)], "#ff9fb0")
        flower_box(c, x - 1, 87, 36)
    c.d.pieslice([106, 68, 118, 80], 180, 360, fill=rgb("#ffe39a"))  # lightstick sau cửa sổ
    c.rect(111, 74, 2, 8, "#e8e4f4")
    door(c, 72, 103, "#8a5a7e", glass="#ffe0a8")
    awning(c, 56, 60, 32, "#8a5a7e", "#b98aa8", 6)
    c.box(86, 82, 9, 7, "#6a86c0", LN, 2)                          # hộp thư
    c.rect(90, 89, 2, 14, LN)
    c.rect(87, 84, 5, 1, "#fff8ec")
    for x, y, w, h, tape in ((47, 92, 13, 11, "#ff8fa3"), (50, 85, 9, 8, "#8fd1b8")):
        c.box(x, y, w, h, "#d8ac78", LN)
        c.rect(x + w // 2 - 1, y + 1, 2, h - 2, tape)
    c.box(64, 51, 16, 9, "#fff3e4", LN, 1)
    c.text(70, 53, "7", LN)
    return c.img


def albums():
    c = Canvas(128, 100)
    blue, roof = "#8fb6c9", "#5c7fa3"
    c.rect(62, 14, 4, 14, LN)                                       # biển nửa trăng trên mái
    c.d.pieslice([44, 3, 84, 43], 180, 360, fill=rgb("#ffe39a"), outline=rgb(LN))
    c.d.arc([48, 7, 80, 39], 190, 300, fill=rgb("#fff8d6"), width=2)
    c.rect(61, 12, 6, 6, "#8a5ad0")
    c.rect(62, 13, 2, 2, "#c9a4f6")
    shingles(c, 1, 23, 126, 15, roof)
    wall(c, 2, 37, 124, 63, blue)
    sign(c, 16, 40, 64, "ALBUMS", "#fff1d6", "#4a3a6e")
    for sx in (9, 87):
        half_moon(c, sx, 50, 5)
    awning(c, 4, 55, 72, "#f4a9b4")
    c.box(5, 65, 70, 31, GLASS, LN)
    for k, col in enumerate(("#b79cf0", "#ff8fa3", "#5fb8b0", "#6a78c8", "#f29a62")):
        album(c, 8 + k * 13, 71 - (k % 2) * 2, col, k)
    c.rect(6, 85, 68, 2, "#b9744f")
    for k, col in enumerate(("#9db4f2", "#ffd66b", "#ff8fa3", "#8fd1b8", "#c9b4f6", "#ff8fa3", "#9db4f2")):
        c.box(10 + k * 9, 88, 6, 7, col, LN)                        # hàng photocard
    c.line(10, 68, 18, 68, "#ffffff")
    door(c, 96, 99, "#4a5a7e", w=26, h=37)
    c.box(87, 66, 18, 7, "#fff1d6", LN)
    for x in range(89, 102, 3):
        c.rect(x, 68, 2, 2, "#ff8fa3")
    c.box(112, 62, 12, 24, "#fff3e4", LN)                           # poster dọc
    c.rect(114, 64, 8, 20, "#6a56a8")
    half_moon(c, 118, 74, 4)
    for k in range(3):
        c.rect(115 + k * 2, 78, 1, 4 + k % 2, "#fff8ec")
    return c.img


def printshop():
    c = Canvas(144, 100)
    mint, roof = "#a9d8c4", "#5f9a92"
    c.box(14, 18, 22, 16, "#d9d4e8", LN, 2)                         # máy lạnh trên mái
    c.ellipse(19, 21, 11, 11, "#9a93b8", LN)
    c.box(104, 6, 24, 22, "#b9c4e0", LN, 4)                         # bồn nước
    c.rect(106, 12, 20, 1, "#8f9ac0")
    c.rect(108, 28, 2, 8, LN)
    c.rect(122, 28, 2, 8, LN)
    shingles(c, 1, 33, 142, 9, roof)
    wall(c, 3, 41, 138, 59, mint)
    sign(c, 44, 44, 56, "PRINT", "#fff8ec", "#2f6f66")
    for x, col in ((14, "#ff8fa3"), (116, "#ffd66b")):
        c.box(x, 45, 13, 11, "#fff8ec", LN)
        c.rect(x + 2, 47, 9, 7, col)
    awning(c, 6, 59, 48, "#ffd66b")
    awning(c, 90, 59, 48, "#ffd66b")
    c.box(8, 69, 46, 27, GLASS, LN)                                 # poster in xong
    for k, col in enumerate(("#b79cf0", "#9db4f2", "#ff8fa3")):
        x = 11 + k * 14
        c.box(x, 72, 12, 19, col, LN)
        c.ellipse(x + 3, 74, 6, 6, "#fff1c4")
        c.rect(x + 2, 83, 8, 2, "#fff8ec")
        c.rect(x + 2, 87, 6, 1, "#fff8ec")
    c.box(90, 69, 46, 27, GLASS, LN)
    for k, col in enumerate(("#ff8fa3", "#8fd1b8", "#c9b4f6", "#ffd66b")):     # cuộn giấy
        c.box(94 + k * 10, 74, 7, 20, col, LN, 2)
        c.ellipse(94 + k * 10, 72, 7, 5, light(col, 0.45), LN)
    door(c, 72, 99, "#2f6f66", w=24, h=37)
    return c.img


def netcafe():
    c = Canvas(144, 64)
    lav = "#8f83c0"
    wall(c, 2, 2, 140, 62, lav)
    c.box(0, 0, 144, 8, "#5a5290", LN)
    for x in range(8, 140, 12):
        c.rect(x, 2, 6, 2, "#776eb0")
    sign(c, 34, 9, 76, "NET CAFE", "#2c2650", "#7ff0e0")
    for x in (8, 116):
        c.box(x, 9, 20, 13, "#2c2650", LN, 2)
        c.rect(x + 4, 12, 12, 6, "#7ff0e0")
        c.rect(x + 8, 18, 4, 2, "#b9b2ee")
    for x0 in (6, 88):
        c.box(x0, 25, 50, 34, "#332c5c", LN, 1)
        for k in range(2):
            x = x0 + 4 + k * 24
            c.box(x, 29, 18, 13, "#1d1840", LN)
            c.rect(x + 2, 31, 14, 9, ("#7fd6f0", "#c99bff")[k])
            c.rect(x + 4, 34, 5, 1, "#fff8ec")
            c.rect(x + 4, 37, 9, 1, "#fff8ec")
            c.ellipse(x + 3, 40, 12, 11, ("#4a2f33", "#d9824f")[(k + x0 // 50) % 2], LN)   # người ngồi quay lưng
            c.box(x + 1, 48, 16, 10, ("#ff8fa3", "#8fd1b8")[k], LN, 3)
    door(c, 72, 63, "#4a4278", w=24, h=37, glass="#9db4f2")
    return c.img


def cafe():
    c = Canvas(128, 64)
    peach, roof = "#f6cdb9", "#c9768a"
    wall(c, 1, 2, 126, 62, peach)
    c.box(0, 0, 128, 8, roof, LN)
    for x in range(0, 128, 8):
        c.ellipse(x, 3, 8, 8, roof)
    sign(c, 6, 15, 42, "CAFE", "#fff1d6", "#8a4456", 12)
    c.box(4, 29, 46, 31, "#7a5576", LN, 2)                          # biển cốc và sleeve
    for k, col in enumerate(("#b79cf0", "#ffd66b", "#7fd6c8")):
        cup(c, 8 + k * 14, 37, col)
    awning(c, 52, 13, 46, "#8fd1b8", h=8)
    c.box(55, 26, 40, 30, GLASS, LN)
    c.rect(75, 26, 1, 30, LN)
    c.rect(56, 46, 38, 9, "#d99a68")
    for x in (60, 81):
        c.rect(x, 40, 7, 6, "#fff8ef")
        c.rect(x, 42, 7, 2, "#b79cf0")
    for x in (64, 85):
        c.ellipse(x, 30, 6, 6, "#ffd66b")
    door(c, 112, 63, "#8a5a44", w=24, h=37)
    c.box(103, 13, 19, 11, "#fff1d6", LN, 2)
    half_moon(c, 112, 21, 5)
    return c.img


def grocery():
    c = Canvas(144, 64)
    sand, green = "#f3c99a", "#5fa57e"
    wall(c, 2, 2, 140, 62, sand)
    c.box(0, 0, 144, 8, green, LN)
    for x in range(4, 140, 10):
        c.rect(x, 1, 5, 6, light(green, 0.3))
    sign(c, 48, 9, 48, "FRUIT", "#fff8ec", "#2f7a55")
    awning(c, 5, 16, 40, "#5fa57e")
    awning(c, 99, 16, 40, "#5fa57e")
    c.box(6, 27, 50, 24, GLASS, LN)
    for j in range(2):
        c.rect(8, 37 + j * 11, 46, 2, "#b9744f")
        for k in range(8):
            col = ("#ff8fa3", "#8fd1b8", "#9db4f2", "#ffd66b")[(k + j) % 4]
            c.box(9 + k * 6, 29 + j * 11, 4, 8, col, LN)
    for k, col in enumerate(("#ff9a3d", "#e5533d", "#8fc95c")):     # sọt trái cây
        x = 7 + k * 17
        c.box(x, 52, 15, 11, "#c48a54", LN)
        for i in range(3):
            c.ellipse(x + 1 + i * 4, 48 + (i % 2), 6, 6, col, LN)
        c.rect(x + 2, 57, 11, 1, "#a06c40")
    c.box(90, 27, 48, 24, "#cfe8f4", LN)
    for k in range(9):
        col = ("#ffffff", "#ffd66b", "#ff8fa3")[k % 3]
        c.rect(93 + k * 5, 32, 3, 7, col)
        c.rect(94 + k * 5, 30, 1, 2, col)
        c.rect(93 + k * 5, 43, 3, 6, ("#9db4f2", "#8fd1b8", "#fff6e6")[k % 3])
    c.rect(91, 40, 46, 2, "#8aa8c8")
    c.box(92, 50, 34, 13, "#e9f4fb", LN, 2)                         # tủ kem
    c.rect(95, 52, 28, 3, "#9db4f2")
    c.box(128, 52, 11, 11, "#d8ac78", LN)
    door(c, 72, 63, "#2f7a55", w=24, h=37)
    return c.img


FRONTS = {
    "front_home": home, "front_albums": albums, "front_print": printshop,
    "front_netcafe": netcafe, "front_cafe": cafe, "front_grocery": grocery,
}
