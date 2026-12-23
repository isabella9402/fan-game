"""Photocard của năm thành viên NOCTAVE (nhân vật hư cấu), mặt sau, ô trống, sleeve, toploader.

Mỗi card vẽ bằng khối theo toạ độ cỡ lớn 80 x 112; cỡ nhỏ 40 x 56 vẽ lại với k = 0.5 (không thu ảnh,
nên vẫn sắc nét), mắt và miệng cỡ nhỏ vẽ riêng cho đọc được.
"""
import random

from PIL import Image, ImageDraw

from pixel import Canvas, dark, light, mix, outline, rgb

W, H = 80, 112
MEMBERS = ("seoju", "yeoun", "hwimo", "dodam", "raon")
VERSIONS = ("std", "pob")                 # std: bản trong album; pob: bản tặng kèm đặt trước (góc vàng)
COLOR = {"seoju": "#5a78c8", "yeoun": "#a78be0", "hwimo": "#35a0ad", "dodam": "#ff8fa3", "raon": "#ff8a4c"}
LINE = "#33223a"
GOLD = "#ffd66b"


class P:
    """Bút vẽ theo toạ độ cỡ lớn, nhân hệ số k."""

    def __init__(self, k, size=(W, H)):
        self.k = k
        self.img = Image.new("RGBA", (round(size[0] * k), round(size[1] * k)), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def _xy(self, pts):
        return [(round(x * self.k), round(y * self.k)) for x, y in pts]

    def rect(self, x, y, w, h, c):
        k = self.k
        x0, y0 = round(x * k), round(y * k)
        x1, y1 = max(x0, round((x + w) * k) - 1), max(y0, round((y + h) * k) - 1)
        self.d.rectangle([x0, y0, x1, y1], fill=rgb(c))

    def poly(self, pts, c):
        self.d.polygon(self._xy(pts), fill=rgb(c))

    def oval(self, x, y, w, h, c):
        k = self.k
        x0, y0 = round(x * k), round(y * k)
        self.d.ellipse([x0, y0, max(x0, round((x + w) * k) - 1), max(y0, round((y + h) * k) - 1)], fill=rgb(c))

    def line(self, pts, c, w=1):
        self.d.line(self._xy(pts), fill=rgb(c), width=max(1, round(w * self.k)))


# ---------- nền ----------
def gradient(p, top, bottom, steps=8):
    for i in range(steps):
        p.rect(0, i * H / steps, W, H / steps + 1, mix(top, bottom, i / (steps - 1)))


def star(p, x, y, c, big=False):
    p.rect(x, y - 2, 2, 6, c)
    p.rect(x - 2, y, 6, 2, c)
    if big:
        p.rect(x, y - 4, 2, 10, c)
        p.rect(x - 4, y, 10, 2, c)


def heart(p, x, y, c):
    p.rect(x, y, 3, 3, c); p.rect(x + 5, y, 3, 3, c)
    p.rect(x - 1, y + 2, 10, 3, c); p.rect(x + 1, y + 5, 6, 2, c); p.rect(x + 3, y + 7, 2, 2, c)


SMALL_MARK = (("..##..", ".#..#.", "#....#", "#.##.#"),
              ("...####...", ".##....##.", ".#......#.", "#...##...#", "#...##...#"))


def fermata(img, cx, cy, s, color):
    """Nửa vầng trăng có chấm (dấu fermata) của fandom: cung dày, chấm nằm trong lòng cung."""
    if s <= 14:                                    # cỡ nhỏ: chấm từng điểm
        dots = SMALL_MARK[0] if s <= 8 else SMALL_MARK[1]
        d = ImageDraw.Draw(img)
        for j, row in enumerate(dots):
            for i, v in enumerate(row):
                if v == "#":
                    d.point((cx - len(row) // 2 + i, cy - len(dots) // 2 + j), fill=rgb(color))
        return
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y = cx - s // 2, cy - s // 3
    d.ellipse([x, y, x + s - 1, y + s - 1], fill=rgb(color))
    t = max(2, s // 6)
    d.ellipse([x + t, y + t + t // 2, x + s - 1 - t, y + s - 1], fill=(0, 0, 0, 0))
    d.rectangle([x, y + s // 2, x + s - 1, y + s], fill=(0, 0, 0, 0))
    r = max(1, s // 9)
    d.ellipse([cx - r, y + s // 2 - 2 * r - 1, cx + r - 1, y + s // 2 - 2], fill=rgb(color))
    img.alpha_composite(layer)


def background(name, ver):
    p = P(1)
    if (name, ver) == ("seoju", "std"):
        gradient(p, "#24325e", "#5a6cae")
        for x, y in ((10, 14), (68, 22), (60, 8), (16, 40), (72, 60)):
            star(p, x, y, "#fff1c4")
        p.oval(46, -18, 52, 52, "#46589a"); p.oval(56, -8, 32, 32, "#fff1c4")
    elif (name, ver) == ("seoju", "pob"):
        gradient(p, "#f6e2c4", "#e8b98f")
        p.rect(6, 8, 30, 46, "#fff6e4"); p.rect(20, 8, 2, 46, "#c99670"); p.rect(6, 30, 30, 2, "#c99670")
        p.rect(4, 54, 34, 3, "#c99670")
        p.oval(56, 12, 16, 16, "#fff6e4")
    elif (name, ver) == ("yeoun", "std"):
        gradient(p, "#5b4a8a", "#c0a8ee")
        rng = random.Random(7)
        for _ in range(34):
            p.rect(rng.randrange(4, 76), rng.randrange(4, 80), 1, 1, "#fff6e8")
        star(p, 12, 18, "#fff1c4", True); star(p, 66, 30, "#fff1c4")
    elif (name, ver) == ("yeoun", "pob"):
        gradient(p, "#e9f4ea", "#b9dcc6")
        for x, y, c in ((12, 16, "#ff8fa3"), (64, 12, "#b79cf0"), (70, 46, "#ffd66b"), (8, 52, "#ffffff"),
                        (16, 84, "#ff8fa3"), (66, 80, "#ffffff")):
            for dx, dy in ((0, -4), (4, 0), (0, 4), (-4, 0)):
                p.oval(x + dx - 3, y + dy - 3, 7, 7, c)
            p.oval(x - 2, y - 2, 5, 5, "#fff1c4")
    elif (name, ver) == ("hwimo", "std"):
        gradient(p, "#12414e", "#2f8894")
        for i in range(-6, 8):
            p.poly([(i * 18, 0), (i * 18 + 7, 0), (i * 18 + 55, H), (i * 18 + 48, H)], "#2a7a86")
        p.rect(0, 92, W, 2, "#8fe0d8")
    elif (name, ver) == ("hwimo", "pob"):
        gradient(p, "#181c3a", "#3a4a78")
        rng = random.Random(3)
        for _ in range(26):
            x, y = rng.randrange(4, 74), rng.randrange(6, 86)
            p.oval(x, y, *(2 * [rng.choice((3, 4, 6))]), rng.choice(("#ffd66b", "#8fe0d8", "#ff8fa3")))
    elif (name, ver) == ("dodam", "std"):
        gradient(p, "#ffe3ea", "#ffb3c4")
        for x, y in ((8, 10), (64, 16), (12, 58), (66, 66), (56, 4), (6, 92)):
            heart(p, x, y, "#ff7f98")
    elif (name, ver) == ("dodam", "pob"):
        gradient(p, "#fff4d6", "#ffe39a")
        for x in range(0, W, 16):
            p.rect(x, 0, 8, H, "#ffd98a")
        for y in range(0, H, 16):
            for x in range(0, W, 16):
                p.rect(x, y, 8, 8, "#f8c768")
    elif (name, ver) == ("raon", "std"):
        gradient(p, "#ffd66b", "#ff9a52")
        for i in range(12):
            a = [(40, 52), (-60 + i * 36, -40), (-40 + i * 36, -40)]
            p.poly(a, "#ffe08a")
    else:
        gradient(p, "#d4f4ea", "#8fd1b8")
        for y in range(6, H, 14):
            for x in range((y // 14) % 2 * 8 + 4, W, 16):
                p.oval(x, y, 5, 5, "#fff6e8")
    return p.img


# ---------- người ----------
SKIN = {"seoju": "#f6c9a0", "yeoun": "#ffe0c6", "hwimo": "#e5ab7e", "dodam": "#ffd9b8", "raon": "#f2bf97"}
HAIR = {"seoju": "#221c2a", "yeoun": "#8a6a5e", "hwimo": "#2b4a9a", "dodam": "#e8b354", "raon": "#d9502f"}


def outfit(p, name, ver):
    skin = SKIN[name]
    kind = {"seoju": ("blazer", "knit"), "yeoun": ("cardigan", "shirt"), "hwimo": ("hoodie", "jacket"),
            "dodam": ("sweater", "apron"), "raon": ("bomber", "tee")}[name][ver == "pob"]
    col = {"blazer": "#2c3560", "knit": "#f4e6cc", "cardigan": "#b99cf0", "shirt": "#fbf8ff",
           "hoodie": "#24222e", "jacket": "#eef0f6", "sweater": "#ff9db0", "apron": "#f6efe0",
           "bomber": "#3f9e6e", "tee": "#fbf8ff"}[kind]
    # cổ và vai
    p.rect(33, 68, 14, 12, skin)
    p.rect(33, 72, 14, 3, dark(skin, 0.14))
    shoulders = [(8, 112), (10, 92), (18, 83), (31, 77), (49, 77), (62, 83), (70, 92), (72, 112)]
    p.poly(shoulders, col)
    shade = dark(col, 0.18)
    p.poly([(62, 83), (70, 92), (72, 112), (60, 112), (58, 94)], shade)
    if kind == "blazer":
        p.poly([(30, 77), (50, 77), (40, 102)], "#fbf8ff")
        p.poly([(33, 77), (47, 77), (40, 84)], skin)
        p.line([(30, 78), (40, 104), (50, 78)], "#1c2444", 2)
        p.rect(56, 92, 6, 6, GOLD)
    elif kind == "knit":
        p.rect(30, 72, 20, 10, col); p.rect(30, 76, 20, 2, shade)
        for x in range(18, 66, 8):
            p.rect(x, 88, 2, 24, shade)
    elif kind == "cardigan":
        p.poly([(31, 77), (49, 77), (40, 100)], "#fff6e8")
        p.poly([(34, 77), (46, 77), (40, 86)], skin)
        for y in (94, 102):
            p.oval(44, y, 4, 4, GOLD)
    elif kind == "shirt":
        p.poly([(33, 77), (47, 77), (40, 88)], skin)
        p.poly([(28, 76), (38, 80), (33, 90)], "#dcd6ee")
        p.poly([(52, 76), (42, 80), (47, 90)], "#dcd6ee")
        p.line([(40, 88), (40, 112)], "#b8aed0", 1)
    elif kind == "hoodie":
        p.poly([(24, 80), (33, 72), (47, 72), (56, 80), (40, 92)], "#3a3748")
        p.poly([(33, 76), (47, 76), (40, 84)], skin)
        p.rect(34, 86, 2, 16, "#8fe0d8"); p.rect(44, 86, 2, 16, "#8fe0d8")
    elif kind == "jacket":
        p.poly([(31, 77), (49, 77), (40, 112)], "#24222e")
        p.poly([(34, 77), (46, 77), (40, 85)], skin)
        p.line([(31, 77), (40, 112), (49, 77)], "#9aa0b8", 2)
    elif kind == "sweater":
        p.rect(31, 75, 18, 5, light(col, 0.4))
        heart(p, 54, 92, "#fff6e8")
    elif kind == "apron":
        p.poly(shoulders, "#ffcf5a"); p.poly([(62, 83), (70, 92), (72, 112), (60, 112), (58, 94)], "#e8b23e")
        p.poly([(33, 77), (47, 77), (40, 84)], skin)
        p.poly([(24, 112), (27, 90), (53, 90), (56, 112)], col)
        p.line([(29, 90), (33, 78)], col, 3); p.line([(51, 90), (47, 78)], col, 3)
        heart(p, 36, 96, "#ff7f98")
    elif kind == "bomber":
        p.poly([(33, 77), (47, 77), (40, 90)], "#fff6e8")
        p.poly([(35, 77), (45, 77), (40, 83)], skin)
        p.rect(28, 76, 8, 6, "#ffd66b"); p.rect(44, 76, 8, 6, "#ffd66b")
        p.line([(40, 90), (40, 112)], "#ffd66b", 2)
    else:
        p.poly([(33, 77), (47, 77), (40, 83)], skin)
        heart(p, 36, 96, "#ff8a4c")
        # tai nghe đeo cổ
        p.line([(28, 74), (30, 82), (40, 86), (50, 82), (52, 74)], "#3d3760", 4)
        for x in (20, 50):
            p.oval(x, 76, 11, 13, "#3d3760"); p.oval(x + 3, 79, 5, 7, "#8fe0d8")


def head_base(p, name):
    skin = SKIN[name]
    face = [(21, 36), (59, 36), (59, 56), (56, 64), (49, 71), (43, 73), (37, 73), (31, 71), (24, 64), (21, 56)]
    if name == "dodam":
        face = [(20, 36), (60, 36), (60, 58), (56, 67), (48, 73), (32, 73), (24, 67), (20, 58)]
    if name == "hwimo":
        face = [(22, 36), (58, 36), (58, 55), (52, 65), (43, 74), (37, 74), (28, 65), (22, 55)]
    p.poly(face, skin)
    p.oval(16, 47, 9, 12, skin); p.oval(55, 47, 9, 12, skin)
    p.rect(19, 51, 3, 4, dark(skin, 0.18)); p.rect(58, 51, 3, 4, dark(skin, 0.18))


def hair_back(p, name):
    h = HAIR[name]
    hd = dark(h, 0.3)
    if name == "yeoun":
        p.oval(12, 16, 56, 52, h)
        p.poly([(13, 40), (67, 40), (71, 72), (63, 80), (58, 70), (52, 76), (28, 76), (22, 70), (17, 80), (9, 72)], hd)
    elif name == "dodam":
        p.oval(14, 16, 52, 46, h)
    elif name == "raon":
        p.oval(16, 18, 48, 42, hd)
        for pts in ([(17, 40), (8, 34), (20, 30)], [(63, 40), (72, 34), (60, 30)], [(18, 52), (11, 52), (20, 42)],
                    [(62, 52), (69, 52), (60, 42)]):
            p.poly(pts, h)
    elif name == "seoju":
        p.oval(17, 18, 46, 44, hd)
    else:
        p.oval(18, 20, 44, 42, hd)


def hair_front(p, name):
    h = HAIR[name]
    hd, hl = dark(h, 0.3), light(h, 0.28)
    if name == "seoju":            # rẽ ngôi lệch, vuốt cao, hở trán
        p.poly([(19, 46), (18, 30), (25, 19), (38, 13), (54, 14), (63, 24), (62, 46), (58, 38), (55, 30),
                (46, 28), (34, 30), (29, 34), (24, 38), (23, 46)], h)
        p.poly([(29, 34), (32, 21), (46, 15), (59, 20), (48, 22), (38, 26)], h)
        p.line([(31, 33), (35, 22), (46, 16)], hd, 2)
        p.line([(36, 27), (48, 20), (58, 22)], hl, 2)
    elif name == "yeoun":          # tóc dài gợn sóng, mái hai bên rủ
        p.poly([(17, 58), (15, 32), (24, 18), (40, 13), (56, 18), (65, 32), (63, 58), (59, 50), (58, 38),
                (50, 31), (43, 26), (40, 34), (33, 40), (24, 44), (22, 52)], h)
        for x, y in ((12, 52), (14, 63), (62, 52), (60, 63)):
            p.oval(x, y, 9, 13, h)
        p.line([(40, 17), (40, 27), (32, 37)], hd, 2)
        p.line([(26, 22), (36, 17)], hl, 3); p.line([(16, 54), (18, 62)], hl, 2); p.line([(62, 56), (64, 64)], hl, 2)
    elif name == "hwimo":          # cạo hai bên, mái dài xanh phủ một mắt
        p.poly([(21, 46), (20, 30), (28, 18), (44, 14), (58, 20), (61, 32), (59, 46), (55, 34), (24, 34)], h)
        p.poly([(24, 24), (46, 17), (60, 26), (62, 38), (58, 52), (55, 62), (53, 46), (48, 40), (50, 56),
                (43, 44), (34, 37), (24, 36)], h)
        p.line([(30, 24), (48, 30), (54, 50)], hl, 2)
        p.line([(28, 30), (42, 36), (48, 50)], hd, 2)
        p.rect(21, 36, 4, 10, dark(h, 0.5)); p.rect(18, 58, 2, 6, "#d8dcea"); p.rect(17, 63, 4, 3, "#d8dcea")
    elif name == "dodam":          # đầu xù vàng mật
        for x, y, r in ((14, 26, 16), (20, 16, 18), (32, 12, 19), (45, 15, 18), (51, 25, 16), (14, 36, 13),
                        (54, 36, 13)):
            p.oval(x, y, r, r, h)
        for x, y, r in ((23, 28, 13), (33, 27, 12), (43, 28, 13)):
            p.oval(x, y, r, r, h)
        for x, y in ((25, 21), (38, 17), (49, 24), (19, 32)):
            p.line([(x, y + 3), (x + 3, y), (x + 7, y + 1)], hl, 2)
        for x, y in ((28, 36), (42, 37), (54, 40)):
            p.line([(x, y), (x + 4, y + 2), (x + 6, y - 1)], hd, 1)
    else:                          # raon: tóc đỏ cam chỉa, kẹp vàng
        p.poly([(18, 48), (16, 30), (22, 20), (20, 11), (31, 17), (36, 7), (44, 15), (55, 9), (56, 19),
                (66, 18), (61, 28), (64, 48), (58, 36), (54, 42), (50, 31), (44, 42), (38, 30), (31, 40),
                (28, 32), (23, 42)], h)
        p.line([(30, 24), (37, 14)], hl, 3); p.line([(45, 20), (52, 15)], hl, 2)
        for y in (29, 34):
            p.line([(52, y + 2), (61, y - 2)], GOLD, 3)


def face(p, name, ver, k):
    skin = SKIN[name]
    eye, white = "#2c1a33", "#ffffff"
    mouth, blush = "#a8405a", mix(skin, "#ff6f86", 0.42)
    mood = {("seoju", "std"): "calm", ("seoju", "pob"): "smile", ("yeoun", "std"): "soft", ("yeoun", "pob"): "shut",
            ("hwimo", "std"): "flat", ("hwimo", "pob"): "hint", ("dodam", "std"): "grin", ("dodam", "pob"): "wink",
            ("raon", "std"): "wink_open", ("raon", "pob"): "laugh"}[(name, ver)]
    if k < 1:                                      # cỡ nhỏ: toạ độ điểm thật
        small_face(p, name, mood, eye, white, mouth, blush)
        return
    brow = dark(HAIR[name], 0.35)
    # lông mày
    brows = {"seoju": [(26, 43, 36, 43), (44, 43, 54, 43)], "yeoun": [(26, 45, 35, 43), (45, 43, 54, 45)],
             "hwimo": [(26, 43, 36, 46), (44, 46, 54, 43)], "dodam": [(26, 43, 35, 42), (45, 42, 54, 43)],
             "raon": [(26, 44, 35, 41), (45, 41, 54, 44)]}[name]
    for x0, y0, x1, y1 in brows:
        p.line([(x0, y0), (x1, y1)], brow, 2 if name in ("seoju", "hwimo") else 1)
    height = {"seoju": 7, "yeoun": 7, "hwimo": 6, "dodam": 10, "raon": 9}[name]
    width = 8 if name == "dodam" else 7
    for i, cx in enumerate((31, 49)):
        x, y = cx - width // 2, 49 + (10 - height) // 2
        shut = mood == "shut" or (mood.startswith("wink") and i == 1) or (mood == "laugh")
        if shut:
            if mood in ("laugh", "wink"):          # ^ ^
                p.line([(x, y + 6), (x + width // 2, y + 2), (x + width, y + 6)], eye, 2)
            else:                                  # nhắm êm
                p.line([(x, y + 3), (x + width // 2, y + 6), (x + width, y + 3)], eye, 2)
            continue
        p.oval(x, y, width, height, eye)
        p.rect(x + 1, y + 1, 3, 3, white)
        p.rect(x + width - 3, y + height - 3, 1, 1, white)
        if name in ("seoju", "hwimo"):             # mí thẳng, ánh mắt trầm
            p.rect(x - 1, y, width + 2, 2 if name == "hwimo" else 1, eye)
            p.rect(x - 1, y - 1, width + 2, 1, skin)
        if name == "yeoun":                        # đuôi mắt cụp
            out = x - 1 if i == 0 else x + width - 1
            p.rect(out, y + 1, 2, 2, eye)
    if name == "yeoun":
        p.rect(52, 59, 2, 2, "#6a3a3a")            # nốt ruồi dưới mắt
    if name == "raon":
        for x, y in ((25, 59), (29, 61), (33, 59), (47, 59), (51, 61), (55, 59)):
            p.rect(x, y, 1, 1, dark(skin, 0.32))
    else:
        p.rect(24, 59, 7, 3, blush); p.rect(49, 59, 7, 3, blush)
    p.rect(39, 58, 2, 2, dark(skin, 0.18))         # mũi
    if mood == "calm":
        p.line([(35, 65), (38, 67), (43, 67), (46, 65)], mouth, 2)
    elif mood == "smile":
        p.poly([(34, 64), (46, 64), (43, 69), (37, 69)], mouth); p.rect(36, 64, 8, 2, white)
    elif mood == "soft":
        p.line([(37, 66), (39, 67), (41, 67), (43, 66)], mouth, 2)
    elif mood == "shut":
        p.oval(37, 64, 7, 6, mouth); p.rect(39, 67, 3, 2, "#ff8fa3")      # đang hát
    elif mood == "flat":
        p.line([(37, 66), (43, 66)], mouth, 2)
    elif mood == "hint":
        p.line([(36, 67), (41, 67), (45, 64)], mouth, 2)
    elif mood in ("grin", "laugh"):
        p.poly([(31, 63), (49, 63), (46, 70), (42, 72), (38, 72), (34, 70)], mouth)
        p.rect(34, 63, 12, 2, white); p.rect(37, 69, 6, 2, "#ff8fa3")
        if name == "dodam":
            p.rect(27, 65, 2, 2, dark(skin, 0.25)); p.rect(51, 65, 2, 2, dark(skin, 0.25))   # lúm đồng tiền
    elif mood == "wink":
        p.line([(34, 64), (37, 68), (43, 68), (46, 64)], mouth, 2)
        p.oval(41, 67, 5, 5, "#ff8fa3")            # lè lưỡi khi nấu
    else:                                          # wink_open
        p.poly([(33, 63), (47, 63), (43, 71), (37, 71)], mouth)
        p.rect(36, 63, 8, 2, white); p.rect(43, 65, 2, 2, white)          # răng khểnh


def small_face(p, name, mood, eye, white, mouth, blush):
    d = p.d
    def r(x, y, w, h, c):
        d.rectangle([x, y, x + w - 1, y + h - 1], fill=rgb(c))
    brow = dark(HAIR[name], 0.35)
    if name in ("seoju", "hwimo"):
        r(13, 22, 5, 1, brow); r(22, 22, 5, 1, brow)
    for i, x in enumerate((14, 23)):
        if mood in ("shut", "laugh") or (mood.startswith("wink") and i == 1):
            up = mood in ("laugh", "wink")
            r(x, 27 if up else 26, 1, 1, eye); r(x + 1, 26 if up else 27, 2, 1, eye); r(x + 3, 27 if up else 26, 1, 1, eye)
            continue
        h = {"dodam": 5, "raon": 4}.get(name, 3)
        y = 29 - h if name in ("dodam", "raon") else 25
        r(x, y, 3, h, eye); r(x, y, 1, 1, white)
    if name != "raon":
        r(11, 30, 3, 1, blush); r(26, 30, 3, 1, blush)
    else:
        r(12, 30, 1, 1, "#b06a48"); r(14, 31, 1, 1, "#b06a48"); r(25, 31, 1, 1, "#b06a48"); r(27, 30, 1, 1, "#b06a48")
    if name == "yeoun":
        r(26, 29, 1, 1, "#6a3a3a")
    if mood in ("grin", "laugh", "wink_open", "smile"):
        r(17, 32, 6, 1, white); r(17, 33, 6, 2, mouth); r(18, 35, 4, 1, mouth)
    elif mood == "shut":
        r(19, 32, 3, 3, mouth)
    elif mood == "flat":
        r(18, 33, 4, 1, mouth)
    elif mood == "hint":
        r(18, 33, 3, 1, mouth); r(21, 32, 2, 1, mouth)
    else:
        r(17, 32, 1, 1, mouth); r(18, 33, 4, 1, mouth); r(22, 32, 1, 1, mouth)
        if mood == "wink":
            r(20, 34, 2, 1, "#ff8fa3")


def hands(p, name, ver):
    """Dáng tay riêng cho vài bản."""
    skin = SKIN[name]
    sd = dark(skin, 0.16)
    if (name, ver) == ("dodam", "std"):              # bắn tim
        heart(p, 63, 54, "#ff5f7e")
        p.poly([(58, 68), (66, 64), (71, 72), (68, 82), (59, 80)], skin)
        p.line([(59, 70), (68, 62)], skin, 4); p.line([(68, 72), (64, 62)], skin, 4)
        p.poly([(57, 80), (70, 82), (74, 112), (60, 112)], "#ff9db0")
    elif (name, ver) == ("raon", "std"):             # chữ V
        p.line([(63, 68), (60, 52)], skin, 5); p.line([(68, 68), (72, 53)], skin, 5)
        p.oval(58, 64, 15, 15, skin); p.rect(61, 72, 9, 2, sd)
        p.poly([(58, 78), (72, 78), (76, 112), (62, 112)], "#3f9e6e")
    elif (name, ver) == ("yeoun", "std"):            # tay áp má
        p.oval(13, 62, 14, 17, skin); p.line([(16, 66), (24, 66)], sd, 1); p.line([(15, 70), (24, 70)], sd, 1)
        p.poly([(12, 76), (26, 76), (24, 112), (8, 112)], "#b99cf0")
    elif (name, ver) == ("seoju", "pob"):            # cầm cốc
        p.rect(52, 86, 17, 18, "#5a78c8"); p.rect(52, 86, 17, 3, "#8fa6e0"); p.line([(69, 90), (73, 94), (69, 99)], "#5a78c8", 3)
        p.oval(48, 92, 10, 10, skin)
        for x in (56, 63):
            p.rect(x, 80, 2, 3, "#fffaf2"); p.rect(x + 2, 76, 2, 4, "#fffaf2")


def card(name, ver, k=1):
    """Một mặt trước. k = 1 cho cỡ lớn, 0.5 cho cỡ nhỏ."""
    w, h = round(W * k), round(H * k)
    bg = background(name, ver)
    if k < 1:
        bg = bg.resize((w, h), Image.NEAREST)        # nền phẳng, thu nguyên 2 lần vẫn sắc
    body = P(k)
    hair_back(body, name)
    outfit(body, name, ver)
    head_base(body, name)
    face(body, name, ver, k)
    hair_front(body, name)
    if k >= 1 or name != "hwimo":
        hands(body, name, ver)
    img = bg.copy()
    img.alpha_composite(outline(body.img, LINE))
    frame(img, name, ver, k)
    return img


def frame(img, name, ver, k):
    w, h = img.size
    d = ImageDraw.Draw(img)
    edge = 3 if k >= 1 else 2
    col = rgb(COLOR[name])
    rim = rgb("#fffaf2")
    for i in range(edge):
        d.rectangle([i, i, w - 1 - i, h - 1 - i], outline=rim)
    d.rectangle([edge, edge, w - 1 - edge, h - 1 - edge], outline=col)
    # huy hiệu nửa trăng ở góc trái dưới
    s = 14 if k >= 1 else 8
    x, y = edge + 1, h - edge - 1 - s
    d.rounded_rectangle([x, y, x + s - 1, y + s - 1], radius=s // 3, fill=col, outline=rim)
    if k >= 1:
        fermata(img, x + 7, y + 7, 12, rim)
    else:
        d.rectangle([x + 3, y + 2, x + 4, y + 2], fill=rim)
        d.rectangle([x + 2, y + 3, x + 5, y + 4], fill=rim)
        d.rectangle([x + 3, y + 5, x + 4, y + 5], fill=rim)
    if ver == "pob":                                 # bản đặc biệt: góc vàng và lấp lánh
        g = rgb(GOLD)
        n = 12 if k >= 1 else 6
        d.polygon([(w - 1 - n, 0), (w - 1, 0), (w - 1, n)], fill=g)
        d.polygon([(0, 0), (n, 0), (0, n)], fill=g)
        for sx, sy in (((w - 14, 18), (w - 10, h - 14), (10, 16)) if k >= 1 else ((w - 8, 9), (w - 6, h - 8))):
            r = 3 if k >= 1 else 1
            d.line([sx - r, sy, sx + r, sy], fill=rgb("#fff8d8"))
            d.line([sx, sy - r, sx, sy + r], fill=rgb("#fff8d8"))
    d.rectangle([0, 0, w - 1, h - 1], outline=rgb(LINE))
    for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):   # góc bo
        img.putpixel((cx, cy), (0, 0, 0, 0))


def back(k=1):
    w, h = round(W * k), round(H * k)
    c = Canvas(w, h)
    c.rect(0, 0, w, h, LINE)
    c.rect(1, 1, w - 2, h - 2, "#fffaf2")
    e = 3 if k >= 1 else 2
    c.rect(e, e, w - 2 * e, h - 2 * e, "#6a55a8")
    step = 16 if k >= 1 else 8
    for j, y in enumerate(range(e + 3, h - e - 3, step)):
        for x in range(e + 3 + (j % 2) * step // 2, w - e - 3, step):
            c.rect(x, y, 2 if k >= 1 else 1, 2 if k >= 1 else 1, "#8a74c8")
    fermata(c.img, w // 2, h // 2, 44 if k >= 1 else 22, "#ffe39a")
    for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        c.img.putpixel((cx, cy), (0, 0, 0, 0))
    return c.img


def empty_slot(k=1):
    """Ô trống trong binder: viền đứt, trăng mờ."""
    w, h = round(W * k), round(H * k)
    c = Canvas(w, h)
    c.blend(2, 2, w - 4, h - 4, "#ffffff", 0.35)
    dash = 6 if k >= 1 else 3
    col = "#8d7cb8"
    for x in range(3, w - 3, dash * 2):
        n = min(dash, w - 3 - x)
        c.rect(x, 1, n, 2 if k >= 1 else 1, col)
        c.rect(x, h - (3 if k >= 1 else 2), n, 2 if k >= 1 else 1, col)
    for y in range(3, h - 3, dash * 2):
        n = min(dash, h - 3 - y)
        c.rect(1, y, 2 if k >= 1 else 1, n, col)
        c.rect(w - (3 if k >= 1 else 2), y, 2 if k >= 1 else 1, n, col)
    fermata(c.img, w // 2, h // 2, 36 if k >= 1 else 18, "#b9a8e0")
    return c.img


def sleeve(k=1):
    """Lớp bọc mỏng đặt lên card: viền xanh nhạt, vệt bóng; to hơn card mỗi bên 2 (nhỏ: 1) điểm."""
    m = 2 if k >= 1 else 1
    w, h = round(W * k) + 2 * m, round(H * k) + 2 * m
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for a, b in ((10, 22), (28, 32)):
        d.polygon([(a * k, h - 1), (b * k, h - 1), (w - 1, (b * k)), (w - 1, a * k)], fill=(255, 255, 255, 34))
    d.rectangle([0, 0, w - 1, h - 1], outline=(150, 200, 240, 210))
    if k >= 1:
        d.rectangle([1, 1, w - 2, h - 2], outline=(225, 244, 255, 130))
    d.line([(1, 0), (w - 2, 0)], fill=(0, 0, 0, 0))                       # miệng bao hở phía trên
    d.line([(2, m + 1), (w - 3, m + 1)], fill=(225, 244, 255, 190))
    return img


def toploader(k=1):
    """Vỏ cứng: viền dày, góc bo, khuyết ngón tay ở trên; to hơn card mỗi bên 6 (nhỏ: 3) điểm."""
    m = 6 if k >= 1 else 3
    w, h = round(W * k) + 2 * m, round(H * k) + 2 * m
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = 6 if k >= 1 else 3
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=r, outline=(74, 110, 160, 255))
    for i in range(1, m - 1):
        d.rounded_rectangle([i, i, w - 1 - i, h - 1 - i], radius=max(1, r - i), outline=(196, 228, 255, 190))
    d.rectangle([m - 1, m - 1, w - m, h - m], outline=(255, 255, 255, 235))
    n = 10 if k >= 1 else 5
    d.pieslice([w // 2 - n, -n, w // 2 + n, m], 0, 180, fill=(0, 0, 0, 0))
    d.arc([w // 2 - n, -n, w // 2 + n, m], 0, 180, fill=(74, 110, 160, 255))
    d.polygon([(w * 0.62, m), (w * 0.74, m), (m, h * 0.62), (m, h * 0.52)], fill=(255, 255, 255, 40))
    return img


def sheet(k):
    """Một hàng: năm thành viên x hai bản, mặt sau, ô trống."""
    names = [f"card.{m}.{v}" for m in MEMBERS for v in VERSIONS] + ["back", "empty"]
    cards = [card(m, v, k) for m in MEMBERS for v in VERSIONS] + [back(k), empty_slot(k)]
    w, h = cards[0].size
    out = Image.new("RGBA", (w * 6, h * 2), (0, 0, 0, 0))
    for i, img in enumerate(cards):
        out.paste(img, ((i % 6) * w, (i // 6) * h))
    frames = {n: [(i % 6) * w, (i // 6) * h, w, h] for i, n in enumerate(names)}
    return out, frames


def covers(k):
    """Sleeve và toploader cạnh nhau; offset là chỗ đặt so với góc card."""
    a, b = sleeve(k), toploader(k)
    out = Image.new("RGBA", (a.width + b.width, max(a.height, b.height)), (0, 0, 0, 0))
    out.paste(a, (0, 0))
    out.paste(b, (a.width, 0))
    m1, m2 = (2, 6) if k >= 1 else (1, 3)
    frames = {"sleeve": [0, 0, a.width, a.height], "toploader": [a.width, 0, b.width, b.height]}
    return out, frames, {"sleeve": [-m1, -m1], "toploader": [-m2, -m2]}
