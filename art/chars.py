"""Nhân vật chibi: ghép từ thân, đầu, tóc và phụ kiện; hướng down/up/right/left, 2 khung bước.

Sửa từ art/concept/chars.py: thêm người qua đường, tách dáng Leti khỏi người chơi."""
from PIL import Image, ImageOps

from pixel import Canvas, dark, light, mix, outline, rgb

CW, CH = 26, 40          # khung một nhân vật
FEET = 37                # hàng đế giày trong khung
CX = 13                  # trục giữa (giữa cột 12 và 13)
LINE = "#33223a"

SKIN = {"a": "#ffd9b8", "b": "#f2bf97", "c": "#d99a6c", "d": "#ffe4cc", "e": "#b97a50"}


def spec(**kw):
    base = dict(skin="a", hair="#4a2f33", style="bob", top="#f08aa0", top2=None, outfit="tee",
                bottom="#4d5578", legs="pants", shoes="#ffffff", acc=(), tall=0, hold=None, wide=0, cut=0, packc="#e9a23b", vestc="#4f78b0")
    base.update(kw)
    return base


# Kiểu tóc: số hàng mái phủ từ trán xuống cho 12 cột, độ dài tóc bên và tóc sau (tính từ trán)
STYLES = {
    "bob":      dict(bangs=[5, 4, 3, 3, 3, 3, 2, 3, 3, 3, 4, 5], side=9, back=9, vol=0),
    "lowpony":  dict(bangs=[6, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 6], side=6, back=7, vol=0),
    "buns":     dict(bangs=[5, 3, 3, 2, 3, 3, 2, 3, 2, 3, 3, 5], side=5, back=7, vol=0),
    "curly":    dict(bangs=[4, 3, 4, 3, 4, 3, 3, 4, 3, 4, 3, 4], side=5, back=8, vol=1),
    "long":     dict(bangs=[6, 4, 4, 4, 3, 3, 3, 3, 4, 4, 4, 6], side=12, back=14, vol=0),
    "pixie":    dict(bangs=[4, 4, 3, 3, 2, 2, 1, 1, 1, 2, 2, 3], side=3, back=6, vol=0),
    "highpony": dict(bangs=[5, 3, 2, 2, 3, 2, 3, 2, 2, 2, 3, 5], side=4, back=7, vol=0),
    "braids":   dict(bangs=[5, 3, 3, 3, 2, 1, 1, 2, 3, 3, 3, 5], side=5, back=7, vol=0),
    "quiff":    dict(bangs=[3, 2, 1, 0, 0, 0, 0, 1, 1, 1, 2, 3], side=3, back=6, vol=0),
    "wavy":     dict(bangs=[6, 5, 4, 3, 2, 1, 2, 3, 3, 4, 5, 6], side=10, back=11, vol=1),
    "hat":      dict(bangs=[5, 4, 2, 3, 2, 3, 2, 3, 2, 3, 4, 5], side=5, back=7, vol=0),
    "fluffy":   dict(bangs=[5, 4, 5, 4, 3, 4, 4, 3, 4, 5, 4, 5], side=7, back=9, vol=2),
    "sprout":   dict(bangs=[3, 4, 2, 4, 2, 3, 4, 2, 4, 2, 3, 3], side=3, back=6, vol=0),
    "perm":     dict(bangs=[4, 3, 2, 3, 2, 2, 3, 2, 2, 3, 3, 4], side=6, back=8, vol=2),
    "crop":     dict(bangs=[2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], side=2, back=4, vol=0),
}


class Figure:
    def __init__(self, s, direction, frame):
        self.s, self.dir, self.frame = s, direction, frame
        self.c = Canvas(CW, CH)
        self.leg = 5 + s["tall"]                      # chiều dài chân
        self.bob = 1 if (direction == "right" and frame == 2) else 0
        self.torso_y = FEET - self.leg - 7 + 1 - self.bob
        self.face_y = self.torso_y - 11               # hàng đầu tiên của khuôn mặt
        self.skin = SKIN[s["skin"]]
        self.hair = rgb(s["hair"])
        self.hd = dark(self.hair, 0.35)
        self.hl = light(self.hair, 0.28)
        self.top = rgb(s["top"])
        self.top2 = rgb(s["top2"]) if s["top2"] else light(self.top, 0.45)

    def r(self, x, y, w, h, c):
        self.c.rect(x, y, w, h, c)

    # ---------- tóc sau lưng ----------
    def hair_behind(self):
        st, f = STYLES[self.s["style"]], self.face_y
        name = self.s["style"]
        if self.dir == "down":
            if st["back"] > 9:
                self.r(5, f + 4, 16, st["back"] - 3, self.hd)
                self.r(6, f + st["back"] + 1, 14, 1, self.hd)
            if name == "lowpony":
                self.r(18, f + 7, 4, 9, self.hair)
                self.r(19, f + 16, 2, 2, self.hair)
                self.r(21, f + 9, 1, 6, self.hd)
            if name == "highpony":
                self.r(19, f - 2, 4, 6, self.hair)
                self.r(21, f + 3, 3, 7, self.hair)
                self.r(22, f + 9, 1, 3, self.hd)

    # ---------- chân ----------
    def legs(self):
        s = self.s
        ty = self.torso_y + 7
        bottom = rgb(s["bottom"])
        bare = s["legs"] in ("skirt", "shorts")
        h = FEET - ty
        if self.dir in ("down", "up"):
            for i, x in enumerate((8, 14)):
                lift = 2 if (self.frame == 1 and i == 0) or (self.frame == 2 and i == 1) else 0
                col = self.skin if bare else bottom
                self.r(x, ty, 4, h - lift - 1, col)
                if s["legs"] == "shorts":
                    self.r(x, ty, 4, 2, bottom)
                self.r(x, ty, 1, h - lift - 1, dark(col, 0.15))
                sx = x - 1 if i == 0 else x
                self.r(sx, FEET - 1 - lift, 5, 2, s["shoes"])
                self.r(sx, FEET - lift, 5, 1, dark(s["shoes"], 0.2))
        else:
            col = self.skin if bare else bottom
            shoe, sole = s["shoes"], dark(s["shoes"], 0.2)
            if self.frame == 1:                       # sải bước: chân sau tối hơn, nhón gót
                for k in range(h - 2):
                    self.r(11 - k, ty + k, 3, 1, dark(col, 0.25))
                    self.r(12 + k, ty + k, 4, 1, col)
                self.r(6, FEET - 2, 5, 2, dark(shoe, 0.18))
                self.r(14, FEET - 1, 6, 2, shoe)
                self.r(14, FEET, 6, 1, sole)
            else:                                     # chụm chân
                self.r(11, ty, 4, h - 1, col)
                self.r(11, FEET - 1, 6, 2, shoe)
                self.r(11, FEET, 6, 1, sole)
            if s["legs"] == "shorts":
                self.r(11, ty, 5, 2, bottom)

    # ---------- thân ----------
    def torso(self):
        s, y = self.s, self.torso_y
        t, t2 = self.top, self.top2
        td = dark(t, 0.2)
        o = s["outfit"]
        side = self.dir in ("right", "left")
        wd = s["wide"]
        x, w = (9 - wd, 8 + 2 * wd) if side else (7 - wd, 12 + 2 * wd)
        self.r(x, y, w, 8, t)
        self.r(x, y, w, 1, td)
        if not side:
            self.r(x + w - 2, y + 1, 2, 7, td)
        if s["legs"] == "skirt" or o == "dress":
            col = t if o == "dress" else rgb(s["bottom"])
            self.r(x - 1, y + 6, w + 2, 2, col)
            self.r(x - 2, y + 8, w + 4, 2, col)
            self.r(x - 2, y + 9, w + 4, 1, dark(col, 0.2))
        elif o in ("coat", "cardigan"):
            n = 6 if o == "coat" else 4
            self.r(x - 1, y + 7, w + 2, n - 1, t)
            self.r(x - 1, y + 5 + n, w + 2, 1, td)
            if not side:
                self.r(12, y + 7, 2, n - 1, rgb(s["bottom"]))
        else:
            self.r(x, y + 7, w, 1, rgb(s["bottom"]))
        if self.dir == "down":
            if o == "hoodie":
                self.r(9, y, 8, 2, t2)
                self.r(11, y + 2, 1, 3, t2)
                self.r(14, y + 2, 1, 3, t2)
                self.r(9, y + 5, 8, 2, td)
            elif o in ("cardigan", "coat", "jacket"):
                self.r(11, y, 4, 7, t2)
                self.r(12, y + 1, 2, 1, t2)
                self.r(11, y, 1, 7, td)
                self.r(14, y, 1, 7, td)
            elif o == "tee":
                self.r(11, y, 4, 1, self.skin)
                self.r(11, y + 2, 4, 3, t2)
                self.r(12, y + 1, 2, 1, t2)
            elif o == "stage":
                self.r(11, y, 4, 2, "#fff4e0")
                self.r(12, y + 2, 2, 2, "#fff4e0")
                self.r(7, y + 5, 12, 1, t2)
                self.px2(9, y + 2, t2)
            elif o == "dress":
                self.r(11, y, 4, 1, t2)
                self.r(7, y + 5, 12, 1, t2)
            elif o == "puffy":
                self.r(6, y, 14, 7, t)
                for yy in (y + 2, y + 5):
                    self.r(6, yy, 14, 1, td)
                self.r(12, y, 2, 7, t2)
        elif self.dir == "up":
            if o == "hoodie":
                self.r(9, y, 8, 4, td)
                self.r(10, y + 4, 6, 1, td)
            if o == "puffy":
                self.r(6, y, 14, 7, t)
                for yy in (y + 2, y + 5):
                    self.r(6, yy, 14, 1, td)

    def px2(self, x, y, c):
        self.r(x, y, 1, 1, c)

    def arms(self):
        s, y = self.s, self.torso_y
        t = dark(self.top, 0.08)
        wide = 1 if s["outfit"] == "puffy" else s["wide"]
        hold = s["hold"]
        if self.dir in ("down", "up"):
            for i, x in enumerate((5 - wide, 19 + wide)):
                swing = 0
                if self.frame == 1:
                    swing = -1 if i == 0 else 0
                elif self.frame == 2:
                    swing = -1 if i == 1 else 0
                raised = hold == "stick" and i == 1
                if raised:
                    self.r(x, y - 1, 2, 4, t)
                    self.r(x + 1, y - 4, 2, 3, self.skin)
                else:
                    self.r(x, y + 1 + swing, 2, 4, t)
                    self.r(x, y + 5 + swing, 2, 2, self.skin)
        else:
            dx = {0: 0, 1: -1, 2: 1}[self.frame]
            self.r(11 + dx, y + 1, 3, 4, dark(self.top, 0.22))
            self.r(11 + dx * 2, y + 5, 3, 2, self.skin)

    # ---------- đầu ----------
    def head(self):
        f, k = self.face_y, self.skin
        if self.dir in ("down", "up"):
            for i, (x, w) in enumerate([(7, 12), (7, 12), (7, 12), (7, 12), (7, 12), (7, 12), (7, 12), (7, 12),
                                        (7, 12), (8, 10), (10, 6)]):
                self.r(x, f + i, w, 1, k)
            self.r(10, f + 10, 6, 1, dark(k, 0.14))
        else:
            for i, (x, w) in enumerate([(9, 9), (8, 11), (8, 11), (8, 11), (8, 11), (8, 11), (8, 11), (8, 11),
                                        (8, 12), (9, 9), (11, 5)]):
                self.r(x, f + i, w, 1, k)
            self.r(11, f + 10, 5, 1, dark(k, 0.14))

    def face(self):
        f, k = self.face_y, self.skin
        eye, blush = "#2c1a33", mix(k, "#ff6f86", 0.45)
        if self.dir == "down":
            for x in (9, 15):
                self.r(x, f + 5, 2, 3, eye)
                self.r(x, f + 5, 1, 1, "#ffffff")
            self.r(7, f + 8, 2, 1, blush)
            self.r(17, f + 8, 2, 1, blush)
            self.r(12, f + 9, 2, 1, "#b4505a")
        elif self.dir in ("right", "left"):
            self.r(16, f + 5, 2, 3, eye)
            self.r(16, f + 5, 1, 1, "#ffffff")
            self.r(14, f + 8, 2, 1, blush)
            self.r(18, f + 9, 1, 1, "#b4505a")

    # ---------- tóc trước ----------
    def hair_front(self):
        name = self.s["style"]
        st, f = STYLES[name], self.face_y
        h, hd, hl = self.hair, self.hd, self.hl
        v = st["vol"]
        if self.dir == "down":
            rows = [(9, 8), (7, 12), (6, 14), (5, 16), (5, 16), (5, 16)]
            for i, (x, w) in enumerate(rows):
                y = f - 4 + i
                self.r(x - (v if i > 0 else 0), y, w + 2 * (v if i > 0 else 0), 1, h)
            if v:
                self.r(8, f - 5, 10, 1, h)
                if v > 1:
                    self.r(9, f - 6, 8, 1, h)
                    self.r(3, f - 1, 2, 6, h)
                    self.r(21, f - 1, 2, 6, h)
            for i, n in enumerate(st["bangs"]):
                x = 7 + i
                self.r(x, f + 2 - 2, 1, n, h)
                if n:
                    self.r(x, f + n - 1, 1, 1, hd if n >= 2 else h)
            side = st["side"]
            for x in (5, 6, 19, 20):
                if x in (6, 19):
                    self.r(x, f + 2, 1, max(0, side - 2), h)
                else:
                    self.r(x, f + 2, 1, max(0, side - 3), hd)
            if side >= 9:
                self.r(7, f + side - 3, 1, 2, h)
                self.r(18, f + side - 3, 1, 2, h)
            self.r(9, f - 3, 4, 1, hl)
            self.r(8, f - 2, 2, 1, hl)
        elif self.dir == "up":
            rows = [(9, 8), (7, 12), (6, 14)]
            for i, (x, w) in enumerate(rows):
                self.r(x - (v if i else 0), f - 4 + i, w + 2 * (v if i else 0), 1, h)
            n = min(st["back"], 15)
            self.r(5 - v, f - 1, 16 + 2 * v, n, h)
            self.r(6, f - 1 + n, 14, 1, h)
            self.r(6 - v, f + n - 2, 14 + 2 * v, 1, hd)
            if v:
                self.r(8, f - 5, 10, 1, h)
            self.r(9, f - 3, 4, 1, hl)
            self.r(8, f - 2, 2, 1, hl)
            self.r(13, f + 1, 1, max(1, n - 4), hd)
            if name == "lowpony":
                self.r(11, f + 6, 4, 12, hd)
                self.r(12, f + 7, 2, 11, h)
            if name == "highpony":
                self.r(11, f - 3, 4, 2, "#ff6f86")
                self.r(11, f - 1, 4, 11, hd)
                self.r(12, f + 9, 2, 4, hd)
                self.r(12, f, 2, 9, h)
        else:  # nhìn sang phải
            rows = [(10, 7), (8, 11), (7, 13), (6, 14), (6, 14), (6, 14)]
            for i, (x, w) in enumerate(rows):
                self.r(x - (v if i else 0), f - 4 + i, w + (v if i else 0), 1, h)
            if v:
                self.r(9, f - 5, 8, 1, h)
            n = st["back"]
            self.r(6 - v, f + 1, 6 + v, max(1, min(n, 14) - 1), h)
            self.r(7, f + min(n, 14), 4, 1, hd)
            for i, b in enumerate(st["bangs"][:7]):
                self.r(19 - i, f, 1, min(b, 4), h)
            self.r(12, f + 2, 2, min(st["side"], 9) - 2, h)
            self.r(12, f + min(st["side"], 9) - 1, 2, 1, hd)
            self.r(10, f - 3, 4, 1, hl)
            if name == "lowpony":
                self.r(4, f + 7, 4, 10, h)
                self.r(5, f + 17, 2, 2, hd)
                self.r(6, f + 7, 3, 2, "#ffd66b")
            if name == "highpony":
                self.r(4, f - 3, 4, 3, "#ff6f86")
                self.r(2, f - 1, 4, 9, h)
                self.r(1, f + 4, 2, 7, hd)

    # ---------- phụ kiện trên đầu ----------
    def extras(self):
        name, f, d = self.s["style"], self.face_y, self.dir
        h, hd, hl = self.hair, self.hd, self.hl
        side = d in ("right", "left")
        acc = self.s["acc"]
        if "halfbun" in acc:
            x = 7 if side else 14
            self.r(x + 1, f - 8, 3, 1, h)
            self.r(x, f - 7, 5, 3, h)
            self.r(x + 1, f - 7, 2, 1, hl)
            self.r(x, f - 4, 5, 1, "#ffd66b")
        if name == "buns":
            spots = [(7, f - 6)] if side else [(3, f - 5), (17, f - 5)]
            for x, y in spots:
                self.r(x + 1, y, 4, 1, h)
                self.r(x, y + 1, 6, 4, h)
                self.r(x + 1, y + 5, 4, 1, hd)
                self.r(x + 1, y + 1, 2, 1, hl)
                self.r(x + 1, y + 4, 4, 1, "#ff6f86")
        if name == "braids" and not side:
            for x in (4, 19):
                for k in range(5):
                    self.r(x + (k % 2), f + 5 + 2 * k, 3, 2, h if k % 2 == 0 else hd)
                self.r(x, f + 15, 3, 1, "#7fd6c8")
        if name == "braids" and side:
            for k in range(5):
                self.r(8 + (k % 2), f + 5 + 2 * k, 3, 2, h if k % 2 == 0 else hd)
        if name == "quiff":
            if side:
                self.r(14, f - 7, 6, 2, h)
                self.r(11, f - 5, 10, 2, h)
                self.r(15, f - 6, 3, 1, hl)
            else:
                self.r(10, f - 7, 8, 1, h)
                self.r(9, f - 6, 10, 2, h)
                self.r(12, f - 6, 5, 1, hl)
                self.r(11, f - 4, 1, 3, hd)
        if name == "sprout":
            x = 11
            self.r(x + 1, f - 8, 2, 4, h)
            self.r(x + 3, f - 9, 3, 2, h)
            self.r(x - 2, f - 7, 3, 2, h)
            if not side:
                self.r(5, f - 3, 2, 2, h)
                self.r(19, f - 3, 2, 2, h)
        if name == "hat":
            c = rgb(self.s.get("hatc", "#e9dcc0"))
            self.r(8, f - 6, 10, 2, c)
            self.r(7, f - 4, 12, 3, c)
            self.r(7, f - 2, 12, 1, dark(c, 0.3))
            self.r(3, f - 1, 20, 2, c)
            self.r(2, f + 1, 22, 1, dark(c, 0.25))
            self.r(9, f - 5, 4, 1, light(c, 0.5))
        if name == "perm":
            for x, y in ((6, f - 6), (11, f - 7), (16, f - 6), (3, f - 3), (19, f - 3), (2, f + 2), (20, f + 2)):
                if side and x > 16:
                    continue
                self.r(x + 1, y, 2, 1, h)
                self.r(x, y + 1, 4, 3, h)
                self.r(x + 1, y + 1, 1, 1, hl)
        if "ribbon" in acc:                           # nơ lệch một bên, thắt ở giữa
            c = rgb("#ff6f86")
            x = 12 if side else 18
            for k, hh in enumerate((7, 6, 4, 2)):     # hai cánh tam giác
                for xx in (x - 5 + k, x + 4 - k):
                    self.r(xx, f - 4 - hh // 2, 1, hh, c)
                    self.r(xx, f - 4 - hh // 2, 1, 1, light(c, 0.4))
            self.r(x - 1, f - 6, 2, 4, dark(c, 0.3))
        if "pompom" in acc:
            c = rgb("#f2b84b")
            self.r(11, f - 11, 4, 1, light(c, 0.3))
            self.r(10, f - 10, 6, 3, c)
            self.r(11, f - 10, 2, 1, light(c, 0.5))
            self.r(9, f - 7, 8, 1, "#e56b9c")
            self.r(7, f - 6, 12, 2, "#e56b9c")
            self.r(5, f - 4, 16, 4, "#e56b9c")
            self.r(5, f - 1, 16, 1, "#b8487a")
        if "cap" in acc:
            c = rgb("#ff7a59")
            self.r(8, f - 6, 10, 2, c)
            self.r(6, f - 4, 14, 3, c)
            self.r(6, f - 2, 14, 1, dark(c, 0.3))
            if side:
                self.r(2, f - 2, 5, 2, c)
            elif d == "down":                         # lưỡi trai quay sang bên
                self.r(1, f - 3, 7, 3, c)
                self.r(1, f - 1, 6, 1, dark(c, 0.3))
            elif d == "down":
                self.r(11, f - 3, 4, 2, self.hair)
                self.r(9, f - 5, 3, 1, light(c, 0.45))
            else:
                self.r(8, f - 1, 10, 2, c)
        if "beanie" in acc:
            c = rgb("#8fc9a8")
            self.r(12, f - 9, 3, 3, light(c, 0.4))
            self.r(9, f - 6, 8, 1, c)
            self.r(7, f - 5, 12, 2, c)
            self.r(5, f - 3, 16, 3, c)
            self.r(5, f - 1, 16, 1, dark(c, 0.25))
        if "glasses" in acc and d != "up":
            g = "#3d3550"
            if d == "down":
                for x in (8, 14):
                    self.r(x, f + 4, 4, 1, g)
                    self.r(x, f + 8, 4, 1, g)
                    self.r(x, f + 4, 1, 5, g)
                    self.r(x + 3, f + 4, 1, 5, g)
                self.r(12, f + 5, 2, 1, g)
            else:
                self.r(15, f + 4, 4, 1, g)
                self.r(15, f + 8, 4, 1, g)
                self.r(15, f + 4, 1, 5, g)
                self.r(18, f + 4, 1, 5, g)
                self.r(11, f + 5, 4, 1, g)
        if "clip" in acc and d == "down":
            self.r(7, f, 3, 1, "#ffd66b")
            self.r(8, f - 1, 1, 3, "#ffd66b")

    # ---------- đồ đeo ----------
    def gear(self):
        acc, y, d = self.s["acc"], self.torso_y, self.dir
        side = d in ("right", "left")
        if "scarf" in acc:
            c = rgb("#f4c95d")
            self.r(8, y - 1, 10, 3, c)
            self.r(17, y + 1, 4, 4, c)
            self.r(19, y + 5, 4, 3, c)
            self.r(21, y + 8, 3, 3, dark(c, 0.2))
        if "phones" in acc:                          # tai nghe đeo cổ
            c = rgb("#3d3760")
            self.r(8, y, 10, 2, c)
            for x in (5, 17):
                self.r(x, y - 1, 4, 5, c)
                self.r(x + 1, y, 2, 3, "#7fe0d4")
        if "bag" in acc:                              # túi đeo chéo có huy hiệu
            c = rgb(self.s.get("bagc", "#8a5a44"))
            if d == "down":
                for k in range(7):
                    self.r(8 + k, y + k, 2, 1, dark(c, 0.2))
                bx, by = 15, y + 5
            elif d == "up":
                for k in range(7):
                    self.r(16 - k, y + k, 2, 1, dark(c, 0.2))
                bx, by = 4, y + 5
            else:
                self.r(11, y, 2, 6, dark(c, 0.2))
                bx, by = 7, y + 3
            self.r(bx, by, 7, 6, c)
            self.r(bx, by, 7, 1, light(c, 0.3))
            self.r(bx + 1, by + 2, 2, 2, "#ffd66b")
            self.r(bx + 4, by + 2, 2, 2, "#7fd6c8")
            self.r(bx + 3, by + 4, 2, 2, "#ff6f86")
        if "tote" in acc:
            c = rgb("#f2e6cc")
            x = 2 if d != "up" else 17
            x = 6 if side else x
            self.r(x + 2, y + 1, 1, 3, dark(c, 0.3))
            self.r(x + 5, y + 1, 1, 3, dark(c, 0.3))
            self.r(x, y + 3, 8, 8, c)
            self.r(x, y + 10, 8, 1, dark(c, 0.25))
            self.r(x + 3, y + 5, 2, 4, "#7a5ea8")
            self.r(x + 2, y + 6, 4, 2, "#7a5ea8")
        if "bigpack" in acc:
            c = rgb(self.s["packc"])
            if d == "down":
                for x in (2, 19):
                    self.c.round(x, y - 3, 5, 13, 2, c)
                    self.r(x + 1, y + 6, 3, 1, dark(c, 0.3))
                self.r(8, y + 1, 1, 6, dark(c, 0.2))
                self.r(17, y + 1, 1, 6, dark(c, 0.2))
            else:
                x, w = (4, 18) if d == "up" else (1, 10)
                self.c.round(x, y - 4, w, 15, 3, c)
                self.r(x + 1, y + 4, w - 2, 1, dark(c, 0.3))
                self.r(x + 2, y - 3, w - 4, 1, light(c, 0.35))
                for i, col in enumerate(("#ffd66b", "#ff6f86", "#ffffff", "#7fd6c8")):
                    if 3 + i * 4 < w - 2:
                        self.r(x + 2 + i * 4, y + 6, 2, 2, col)
        if "backpack" in acc:
            c = rgb("#5fb8b0")
            if d == "down":
                self.r(3, y + 1, 2, 7, c)
                self.r(21, y + 1, 2, 7, c)
                self.r(8, y + 1, 1, 5, c)
                self.r(17, y + 1, 1, 5, c)
                self.r(21, y + 3, 2, 2, "#ffd66b")
            else:
                x, w = (6, 14) if d == "up" else (3, 7)
                self.c.round(x, y - 1, w, 11, 2, c)
                self.r(x + 1, y + 5, w - 2, 1, dark(c, 0.3))
                for i, col in enumerate(("#ffd66b", "#ff6f86", "#ffffff")):
                    if 2 + i * 3 < w - 1:
                        self.r(x + 2 + i * 3, y + 2, 2, 2, col)
        if "apron" in acc and d != "up":
            c = rgb("#f6efe0")
            if d == "down":
                self.r(10, y, 1, 3, c)
                self.r(15, y, 1, 3, c)
                self.r(8, y + 3, 10, 7, c)
                self.r(8, y + 9, 10, 1, dark(c, 0.2))
                self.r(11, y + 5, 4, 2, dark(c, 0.15))
            else:
                self.r(14, y + 3, 4, 7, c)
                self.r(14, y + 9, 4, 1, dark(c, 0.2))
        if "apron" in acc and d == "up":
            self.r(8, y + 4, 10, 1, "#f6efe0")
            self.r(11, y + 5, 1, 3, "#f6efe0")
            self.r(14, y + 5, 1, 3, "#f6efe0")
        if "grocery" in acc:                          # túi đi chợ có cọng hành
            x = {"down": 18, "up": 2}.get(d, 14)
            self.r(x + 4, y - 3, 2, 8, "#eef4d8")
            self.r(x + 4, y - 8, 2, 5, "#4f9e5c")
            self.r(x + 2, y - 6, 2, 3, "#6fbf6a")
            self.r(x + 1, y + 1, 1, 3, "#8a5a44")
            self.r(x, y + 3, 7, 6, "#e2b86f")
            self.r(x, y + 3, 7, 1, "#f4d597")
            self.r(x, y + 8, 7, 1, "#b98c4a")
            self.r(x + 2, y + 5, 3, 2, "#c98e55")
        if "tube" in acc:                             # ống đựng poster đeo chéo
            c, cap = rgb("#f08a5a"), rgb("#fff1d6")
            if d == "up":
                for k in range(16):
                    self.r(19 - (k * 3) // 4, y - 7 + k, 4, 1, c if k > 2 else cap)
            elif d == "down":
                for k in range(9):
                    self.r(21 - k // 3, y - 8 + k, 4, 1, c if k > 2 else cap)
            else:
                for k in range(15):
                    self.r(3 + k // 2, y - 7 + k, 4, 1, c if k > 2 else cap)
        if self.s["hold"] == "stick" and d == "right":
            self.r(19, y + 1, 2, 5, "#e8e4f4")
            lightstick_head(self.c, 17, y - 4)
        if self.s["hold"] == "stick" and d in ("down", "up"):
            x, hy = 20, y - 4
            self.r(x, hy - 3, 2, 4, "#e8e4f4")
            lightstick_head(self.c, x - 2, hy - 8)

    # ---------- đồ riêng của người ở tiệm album ----------
    def shop_gear(self):
        acc, y, f, d = self.s["acc"], self.torso_y, self.face_y, self.dir
        side = d in ("right", "left")
        front = d == "down"
        if "pencil" in acc:                           # bút chì giắt sau tai, ló lên khỏi đầu
            pts = ({"down": (20, 1), "up": (4, -1), "right": (10, 1)}).get(d, (10, 1))
            x, step = pts[0], 1 if d == "down" else -1
            for k in range(8):
                col = "#ff8fa3" if k > 5 else "#4a2f33" if k == 0 else "#ffd04f"
                self.r(x + step * (k // 3), f + 4 - k, 2, 1, col)
        if "roundglasses" in acc and d != "up":
            g = "#4a3a6a"
            for x in ((7, 14) if front else (14,)):
                self.r(x + 1, f + 4, 3, 1, g); self.r(x + 1, f + 8, 3, 1, g)
                self.r(x, f + 5, 1, 3, g); self.r(x + 4, f + 5, 1, 3, g)
            self.r(12 if front else 11, f + 5, 2 if front else 3, 1, g)
        if "vest" in acc:
            c = rgb(self.s["vestc"])
            if front:
                for x in (7, 15):
                    self.r(x, y, 4, 8, c); self.r(x, y + 5, 4, 1, light(c, 0.3))
                self.r(10, y, 1, 8, dark(c, 0.25)); self.r(15, y, 1, 8, dark(c, 0.25))
            elif d == "up":
                self.r(7, y, 12, 8, c); self.r(7, y + 2, 12, 1, light(c, 0.3))
            else:
                self.r(9, y, 8, 8, c); self.r(9, y + 5, 8, 1, light(c, 0.3))
        if "shopapron" in acc and d != "up":
            c, m = rgb("#33406e"), rgb("#ffe39a")
            if front:
                self.r(9, y, 1, 3, c); self.r(16, y, 1, 3, c)
                self.r(7, y + 3, 12, 8, c); self.r(7, y + 10, 12, 1, dark(c, 0.3))
                self.r(11, y + 4, 4, 1, m); self.r(10, y + 5, 6, 2, m)      # huy hiệu nửa trăng
                self.r(12, y + 6, 2, 1, c)
            else:
                self.r(13, y + 3, 5, 8, c); self.r(13, y + 10, 5, 1, dark(c, 0.3))
        if "shopapron" in acc and d == "up":
            self.r(7, y + 4, 12, 1, "#33406e"); self.r(12, y + 3, 2, 5, "#33406e")
        if "tie" in acc and d != "up":
            x = 12 if front else 16
            self.r(x - (1 if front else 0), y, 4 if front else 2, 2, "#fff6ee")
            self.r(x, y + 1, 2, 5, "#d6455a")
            self.r(x, y + 3, 2, 1, "#ffd66b")
        if "satchel" in acc:                          # cặp đi học đeo lệch hông
            c = rgb("#7a4a34")
            if d == "down":
                for k in range(8):
                    self.r(17 - k, y + k, 2, 1, dark(c, 0.15))
                x, by = 2, y + 6
            elif d == "up":
                for k in range(8):
                    self.r(8 + k, y + k, 2, 1, dark(c, 0.15))
                x, by = 17, y + 6
            else:
                self.r(11, y, 2, 6, dark(c, 0.15))
                x, by = 5, y + 4
            self.r(x, by, 8, 6, c); self.r(x, by, 8, 2, light(c, 0.25)); self.r(x + 3, by + 2, 2, 2, "#ffd66b")
        if "lanyard" in acc and d != "up":
            c = rgb("#2f7fd0")
            if front:
                for k in range(4):
                    self.r(10 + k // 2, y + k, 1, 1, c); self.r(15 - k // 2, y + k, 1, 1, c)
                self.r(11, y + 4, 4, 4, "#ffffff"); self.r(11, y + 4, 4, 1, c); self.r(12, y + 6, 2, 1, "#7a7192")
            else:
                self.r(15, y, 1, 4, c); self.r(14, y + 4, 3, 4, "#ffffff"); self.r(14, y + 4, 3, 1, c)
        if "coffee" in acc:                           # ly cà phê đá mang theo giờ nghỉ trưa
            x = {"down": 2, "up": 20}.get(d, 17)
            self.r(x + 2, y - 2, 1, 3, "#d6455a")
            self.r(x, y + 1, 5, 2, "#f4f1ff")
            self.r(x, y + 3, 5, 5, "#b9825a"); self.r(x, y + 4, 5, 2, "#f6efe0"); self.r(x + 1, y + 8, 3, 1, "#8a5a44")
        if "tabbinder" in acc:                        # binder có tai mục lục nhiều màu
            c = rgb("#3f8f86")
            tabs = ("#ff6f86", "#ffd66b", "#7fa8ff", "#b79cf0")
            if front:
                self.r(7, y + 2, 11, 9, c); self.r(8, y + 3, 9, 7, light(c, 0.2))
                self.r(9, y + 4, 7, 3, "#fff6ee"); self.r(10, y + 5, 5, 1, "#7a7192")
                for i, t in enumerate(tabs):
                    self.r(18, y + 2 + 2 * i, 4, 2, t)
                self.r(6, y + 6, 2, 2, self.skin); self.r(17, y + 9, 2, 2, self.skin)
            elif side:
                self.r(15, y + 1, 4, 9, c); self.r(15, y + 1, 1, 9, light(c, 0.3))
                for i, t in enumerate(tabs):
                    self.r(19, y + 1 + 2 * i, 3, 2, t)
            else:
                for i, t in enumerate(tabs):
                    self.r(3, y + 2 + 2 * i, 3, 2, t)
        if "beret" in acc:                            # mũ nồi hồng lệch một bên
            c = rgb("#ff7fb0")
            dx = 0 if not side else -1
            self.r(9 + dx, f - 7, 10, 1, c); self.r(6 + dx, f - 6, 16, 2, c); self.r(5 + dx, f - 4, 17, 2, c)
            self.r(8 + dx, f - 2, 12, 1, dark(c, 0.3)); self.r(13 + dx, f - 9, 2, 2, c)
            self.r(8 + dx, f - 6, 4, 1, light(c, 0.45))
        if "hairties" in acc:                         # hai chỏm tóc nhỏ buộc dây màu
            hc = self.hair
            for x in ((3, 19) if not side else (6,)):
                self.r(x + 1, f - 4, 2, 1, hc); self.r(x, f - 3, 4, 4, hc)
                self.r(x, f + 1, 4, 2, "#ff5f7e")
        if "postcard" in acc and d != "up":           # bưu thiếp cầm trước ngực, to hơn card
            x = 8 if front else 15
            w = 10 if front else 7
            self.r(x, y + 1, w, 7, "#4a2c44"); self.r(x + 1, y + 2, w - 2, 5, "#fff6e4")
            self.r(x + 2, y + 3, (w - 4) // 2 + 1, 3, "#8fd1b8"); self.r(x + w - 3, y + 3, 1, 1, "#d6455a")
            if front:
                self.r(x - 1, y + 5, 2, 2, self.skin); self.r(x + w - 1, y + 5, 2, 2, self.skin)
        if "badgetote" in acc:                        # túi vải to gắn đầy huy hiệu
            c = rgb("#f2e6cc")
            x = {"down": 1, "up": 15}.get(d, 5)
            self.r(x + 2, y, 1, 4, dark(c, 0.35)); self.r(x + 7, y, 1, 4, dark(c, 0.35))
            self.r(x, y + 3, 10, 11, c); self.r(x, y + 13, 10, 1, dark(c, 0.25))
            cols = ("#ff6f86", "#ffd66b", "#7fa8ff", "#8fd1b8", "#b79cf0", "#e5533d")
            for i in range(6):
                self.r(x + 1 + (i % 3) * 3, y + 5 + (i // 3) * 4, 2, 3, cols[i])
        if "starclips" in acc and d != "up":
            for x, yy, col in (((4, f - 4, "#ffd66b"), (19, f - 1, "#ff6f86"), (18, f - 5, "#7fd6c8"))
                               if front else ((7, f - 4, "#ffd66b"), (12, f - 6, "#ff6f86"))):
                self.r(x + 1, yy - 1, 1, 1, col); self.r(x, yy, 3, 1, col); self.r(x + 1, yy + 1, 1, 1, col)
                self.r(x + 1, yy, 1, 1, "#ffffff")
        if "starclips" in acc and d == "up":
            for x, yy, col in ((6, f - 3, "#ffd66b"), (17, f - 4, "#ff6f86")):
                self.r(x + 1, yy - 1, 1, 1, col); self.r(x, yy, 3, 1, col); self.r(x + 1, yy + 1, 1, 1, col)
        if "stickers" in acc and d != "up":           # huy hiệu, miếng dán trên áo
            spots = ((8, y + 2, "#ffd66b"), (16, y + 1, "#ff6f86"), (8, y + 5, "#7fa8ff"), (17, y + 5, "#7fd6c8"))
            for x, yy, col in (spots if front else spots[:1]):
                self.r(x + (2 if side else 0), yy, 2, 2, col)
        if "holder" in acc:                           # toploader trang trí giơ trên tay
            x = {"down": 18, "up": 1}.get(d, 17)
            yy = y - 3
            self.r(x, yy, 8, 11, "#bfe6ff"); self.r(x + 1, yy + 1, 6, 9, "#f4fbff")
            if d != "up":
                self.r(x + 2, yy + 2, 4, 7, "#b79cf0"); self.r(x + 3, yy + 3, 2, 2, "#ffd9b8")
            for dx, dy, col in ((0, 0, "#ff6f86"), (6, 1, "#ffd66b"), (0, 9, "#7fd6c8"), (6, 8, "#ff6f86"),
                                (-1, 4, "#ffd66b"), (7, 5, "#8fd1b8"), (3, -1, "#ff6f86")):
                self.r(x + dx, yy + dy, 2, 2, col)
            self.r(x + 2, yy + 10, 3, 2, self.skin)
        if "wornbinder" in acc:                       # binder cũ sờn góc kẹp bên hông
            c, patch = rgb("#a9713f"), rgb("#e8d9b4")
            x = {"down": 1, "up": 17}.get(d, 12)
            w = 8 if d in ("down", "up") else 9
            self.r(x, y + 1, w, 11, c); self.r(x, y + 1, 1, 11, dark(c, 0.3))
            self.r(x + w - 2, y + 1, 2, 2, patch); self.r(x + w - 2, y + 10, 2, 2, patch)
            self.r(x + 2, y + 5, 4, 2, patch); self.r(x + 1, y + 8, 1, 1, patch)
            self.r(x + 3, y + 12, 3, 2, self.skin)
        if "headband" in acc:
            c = rgb("#d9a03b")
            if side:
                self.r(9, f - 3, 11, 2, c)
            else:
                self.r(6, f - 2, 14, 2, c); self.r(7, f - 3, 12, 1, c)
        if "flatcap" in acc:
            c = rgb("#6d7a5c")
            self.r(8, f - 5, 10, 2, c); self.r(6, f - 3, 14, 3, c); self.r(6, f - 1, 14, 1, dark(c, 0.3))
            if side:
                self.r(17, f - 1, 5, 2, dark(c, 0.15))
            elif front:
                self.r(8, f, 10, 1, dark(c, 0.3))
            self.r(9, f - 4, 4, 1, light(c, 0.35))
        if "cane" in acc:
            x = {"down": 22, "up": 2}.get(d, 19)
            self.r(x, y + 4, 2, FEET - y - 3, "#8a5a44"); self.r(x - 2, y + 3, 4, 2, "#8a5a44")
        if "guitar" in acc:                           # hộp đàn đeo lưng
            c = rgb("#2f2a44")
            if d == "down":
                self.r(19, f - 4, 3, 8, c); self.r(18, f - 6, 5, 3, c)
                self.r(20, f + 4, 5, 10, c); self.r(21, y + 3, 5, 9, c)
                for k in range(8):
                    self.r(17 - k, y + k, 2, 1, "#d6455a")
            else:
                x = 9 if d == "up" else 3
                self.r(x + 3, f - 6, 4, 3, c); self.r(x + 4, f - 3, 2, 10, c)
                self.c.round(x + 1, f + 7, 8, 9, 3, c); self.c.round(x - 1, f + 13, 12, 13, 4, c)
                self.r(x + 2, f + 16, 6, 2, "#d6455a"); self.r(x + 1, f + 19, 2, 2, "#ffd66b")
        if "kidcard" in acc and d != "up":            # ôm card bằng hai tay trước ngực
            x = 10 if front else 16
            self.r(x, y + 2, 6 if front else 4, 6, "#ffffff")
            self.r(x + 1, y + 3, 4 if front else 2, 4, "#7fa8ff")
            self.r(x + 2, y + 3, 2 if front else 1, 2, "#ffd9b8")
            if front:
                self.r(x - 1, y + 5, 2, 2, self.skin); self.r(x + 5, y + 5, 2, 2, self.skin)
        if "phonehand" in acc and d != "up":
            x = 3 if front else 17
            self.r(x, y + 2, 3, 5, "#2f2a44"); self.r(x + 1, y + 3, 1, 2, "#9fd8ff")

    def build(self):
        self.hair_behind()
        if self.dir == "up":
            self.legs(); self.torso(); self.arms(); self.head(); self.hair_front(); self.extras(); self.gear()
        else:
            self.legs(); self.torso(); self.arms(); self.head(); self.face(); self.hair_front()
            self.extras(); self.gear()
        self.shop_gear()
        return self.cut_rows(self.c.img)

    def cut_rows(self, img):
        """Trẻ con: bỏ vài hàng ở thân rồi hạ đầu xuống, chân vẫn đứng đúng hàng đế giày."""
        n = self.s["cut"]
        if not n:
            return img
        at = self.torso_y + 3
        out = Image.new("RGBA", img.size, (0, 0, 0, 0))
        out.paste(img.crop((0, at + n, CW, CH)), (0, at + n))
        out.paste(img.crop((0, 0, CW, at)), (0, n))
        return out


def lightstick_head(c, x, y):
    """Đầu lightstick: nửa vầng trăng có chấm (dấu fermata)."""
    for i, (dx, w) in enumerate([(2, 2), (1, 4), (0, 6), (0, 6)]):
        c.rect(x + dx, y + i, w, 1, "#ffe39a")
    c.rect(x + 2, y + 3, 2, 1, "#8a5ad0")
    c.rect(x + 1, y + 1, 2, 1, "#fffbe8")
    c.rect(x, y + 4, 6, 1, "#c99bff")


def sprite(s, direction="down", frame=0, line=LINE):
    d = "right" if direction == "left" else direction
    img = Figure(s, d, frame).build()
    img = outline(img, line)
    if direction == "left":
        img = ImageOps.mirror(img)
    return img


def place(canvas, s, x, y, direction="down", frame=0, line=LINE, shadow=0.3):
    """Đặt nhân vật sao cho giữa hai bàn chân ở (x, y)."""
    if shadow:
        canvas.shadow(x, y + 1, 18, 6, shadow)
    canvas.paste(sprite(s, direction, frame, line), x - CX, y - FEET)


# ---------- dàn nhân vật: đúng thứ tự SPRITES trong src/world/types.ts ----------
PLAYER = spec(style="bob", hair="#5a3541", outfit="hoodie", top="#b79cf0", top2="#fff0d8",
              bottom="#4a5a8c", shoes="#ffffff", acc=("halfbun", "bag"), bagc="#e8a15a")

# Leti giữ tóc, kính, túi vải; cao hơn và áo khoác len dài để dáng khác người chơi
LETI = spec(style="lowpony", skin="c", hair="#2e2238", outfit="coat", top="#5f9e8f", top2="#fdf1dc",
            bottom="#6b5576", shoes="#8a5a44", acc=("glasses", "tote"), tall=3)
TESS = spec(style="buns", skin="a", hair="#d9824f", outfit="dress", top="#f59ab0", top2="#fff0d8",
            legs="skirt", shoes="#c4546c", acc=("backpack",), tall=-1)
JO = spec(style="curly", skin="e", hair="#2a1c24", outfit="tee", top="#ffd04f", top2="#e5533d",
          bottom="#3f4a66", legs="shorts", shoes="#e5533d", acc=("cap",), hold="stick", tall=1)

PASSERS = [
    # a: fan tóc dài, nơ to, áo jeans
    spec(style="long", skin="b", hair="#27203a", outfit="jacket", top="#5f8fd0", top2="#ffffff",
         bottom="#4b4468", shoes="#e56b9c", acc=("ribbon",), tall=1),
    # b: tóc tém tím, cao, balo to
    spec(style="pixie", skin="a", hair="#7a4fc0", outfit="hoodie", top="#4fb487", top2="#ffffff",
         bottom="#4a4a5e", acc=("bigpack",), tall=2),
    # c: đuôi ngựa cao, váy, túi vải
    spec(style="highpony", skin="c", hair="#3a2420", outfit="tee", top="#fff6ee", top2="#e56b9c",
         bottom="#c9486c", legs="skirt", acc=("tote",)),
    # d: cô hàng xóm đi chợ về
    spec(style="perm", skin="b", hair="#8d7b86", outfit="tee", top="#d9675a", top2="#ffe9d6",
         bottom="#56644c", shoes="#6b5576", acc=("apron", "grocery"), tall=-2),
    # e: mũ len quả bông, tóc tết
    spec(style="braids", skin="d", hair="#c98e55", outfit="dress", top="#2f9e93", top2="#ffd66b",
         legs="skirt", shoes="#8a5a44", acc=("pompom",)),
    # f: anh cao, kính, ống poster
    spec(style="crop", skin="e", hair="#241820", outfit="jacket", top="#46548f", top2="#f4c95d",
         bottom="#2f2a44", shoes="#e9e4f4", acc=("glasses", "tube"), tall=3),
]

# Người ở tiệm album: mỗi người một điểm dễ tả, theo bảng "Who the artist draws" trong content/README.md.
# Chỉ Tess có đủ tóc cam hai búi, váy hồng và balo.
# keeper: tạp dề, bút chì giắt sau tai
KEEPER = spec(style="crop", skin="b", hair="#3a2a30", outfit="tee", top="#f2e3c6", top2="#f2e3c6",
              bottom="#56566e", shoes="#4a2f33", acc=("shopapron", "pencil"), tall=2, wide=1)

TRADERS = [
    # 1: kính tròn, binder có tai mục lục nhiều màu
    spec(style="bob", skin="a", hair="#221c30", outfit="tee", top="#f4f1ff", top2="#f4f1ff",
         bottom="#3d4a7a", shoes="#3d3550", acc=("roundglasses", "tabbinder"), tall=1),
    # 2: đồng phục học sinh, balo to
    spec(style="sprout", skin="a", hair="#2b2030", outfit="jacket", top="#2f3f73", top2="#fff6ee",
         bottom="#8b8ba0", shoes="#2f2a44", acc=("tie", "bigpack"), packc="#8a3a3a"),
    # 3: blazer be, dây đeo thẻ, ly cà phê
    spec(style="long", skin="b", hair="#6a4030", outfit="jacket", top="#d9bd8c", top2="#ffffff",
         bottom="#4a4458", shoes="#4a2f33", acc=("lanyard", "coffee"), tall=2),
    # 4: mũ nồi hồng, toploader dán đầy sticker
    spec(style="pixie", skin="d", hair="#2f7f78", outfit="hoodie", top="#7fa8ff", top2="#fff0d8",
         bottom="#56566e", shoes="#ffffff", acc=("beret", "holder")),
    # 5: em nhỏ, hoodie vàng, buộc hai chỏm
    spec(style="bob", skin="b", hair="#2a1c24", outfit="hoodie", top="#ffd04f", top2="#fff6e8",
         bottom="#3f6f9e", legs="shorts", shoes="#e5533d", acc=("hairties", "kidcard"), tall=-1, cut=3),
    # 6: đuôi tóc bạc, áo gi-lê jeans, binder sờn
    spec(style="lowpony", skin="c", hair="#c9c4d6", outfit="tee", top="#f2e3c6", top2="#f2e3c6",
         bottom="#6a4a5e", shoes="#8a5a44", acc=("vest", "wornbinder"), vestc="#4f78b0"),
]

PASSERS += [
    # g: hai búi nhưng không balo (nhìn xa hơi giống Tess)
    spec(style="buns", skin="b", hair="#a85a3c", outfit="tee", top="#9fd8c4", top2="#ffffff",
         bottom="#4a5a8c", shoes="#ffffff", acc=("phonehand",)),
    # h: váy hồng, balo nhưng tóc đen dài (nhìn xa hơi giống Tess)
    spec(style="long", skin="a", hair="#2a2238", outfit="dress", top="#f59ab0", top2="#fff0d8",
         legs="skirt", shoes="#c4546c", acc=("backpack",)),
    # i: áo khoác jeans, cầm tấm bưu thiếp
    spec(style="quiff", skin="d", hair="#e4d3a1", outfit="jacket", top="#4f78b0", top2="#f4f1ff",
         bottom="#3d3a52", shoes="#d6455a", acc=("postcard",), tall=3),
    # j: túi vải gắn đầy huy hiệu
    spec(style="curly", skin="c", hair="#3a2a50", outfit="tee", top="#f08a5a", top2="#fff0d8",
         bottom="#4a5a6c", shoes="#ffffff", acc=("badgetote",), tall=1),
]

# hàng mới nối sau hàng cũ: số hàng của người đã có không đổi
SHEET = [("you", PLAYER), ("jo", JO), ("tess", TESS), ("leti", LETI)]
SHEET += [("passer." + "abcdef"[i], s) for i, s in enumerate(PASSERS[:6])]
SHEET += [("keeper", KEEPER)] + [(f"trader.{i + 1}", s) for i, s in enumerate(TRADERS)]
SHEET += [("passer." + "ghij"[i], s) for i, s in enumerate(PASSERS[6:])]


def silhouette(img, color="#14101c"):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(Image.new("RGBA", img.size, rgb(color)), (0, 0), img.split()[3])
    return out
