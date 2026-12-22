"""Nhân vật chibi: ghép từ thân, đầu, tóc và phụ kiện; hướng down/up/right/left, 2 khung bước."""
from PIL import Image, ImageOps

from pixel import Canvas, dark, light, mix, outline, rgb

CW, CH = 26, 40          # khung một nhân vật
FEET = 37                # hàng đế giày trong khung
CX = 13                  # trục giữa (giữa cột 12 và 13)
LINE = "#33223a"

SKIN = {"a": "#ffd9b8", "b": "#f2bf97", "c": "#d99a6c", "d": "#ffe4cc", "e": "#b97a50"}


def spec(**kw):
    base = dict(skin="a", hair="#4a2f33", style="bob", top="#f08aa0", top2=None, outfit="tee",
                bottom="#4d5578", legs="pants", shoes="#ffffff", acc=(), tall=0, hold=None)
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
        x, w = (9, 8) if side else (7, 12)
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
        wide = 1 if s["outfit"] == "puffy" else 0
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
            self.r(x + 2, y + 1, 1, 6, dark(c, 0.3))
            self.r(x + 5, y + 1, 1, 6, dark(c, 0.3))
            self.r(x, y + 6, 8, 8, c)
            self.r(x, y + 13, 8, 1, dark(c, 0.25))
            self.r(x + 3, y + 8, 2, 4, "#7a5ea8")
            self.r(x + 2, y + 9, 4, 2, "#7a5ea8")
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
        if self.s["hold"] == "stick" and d in ("down", "up"):
            x, hy = 20, y - 4
            self.r(x, hy - 3, 2, 4, "#e8e4f4")
            lightstick_head(self.c, x - 2, hy - 8)

    def build(self):
        self.hair_behind()
        if self.dir == "up":
            self.legs(); self.torso(); self.arms(); self.head(); self.hair_front(); self.extras(); self.gear()
        else:
            self.legs(); self.torso(); self.arms(); self.head(); self.face(); self.hair_front()
            self.extras(); self.gear()
        return self.c.img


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


# ---------- dàn nhân vật ----------
PLAYER = spec(style="bob", hair="#5a3541", outfit="hoodie", top="#b79cf0", top2="#fff0d8",
              bottom="#4a5a8c", shoes="#ffffff", acc=("halfbun", "bag"), bagc="#e8a15a")

FRIENDS = [
    ("LETI", spec(style="lowpony", skin="c", hair="#2e2238", outfit="cardigan", top="#5f9e8f", top2="#fdf1dc",
                  bottom="#6b5576", shoes="#8a5a44", acc=("glasses", "tote"), tall=1)),
    ("TESS", spec(style="buns", skin="a", hair="#d9824f", outfit="dress", top="#f59ab0", top2="#fff0d8",
                  legs="skirt", shoes="#c4546c", acc=("backpack",), tall=-1)),
    ("JO", spec(style="curly", skin="e", hair="#2a1c24", outfit="tee", top="#ffd04f", top2="#e5533d",
                bottom="#3f4a66", legs="shorts", shoes="#e5533d", acc=("cap",), hold="stick", tall=1)),
]

NAVY, GOLD = "#3a3a78", "#ffd66b"
IDOLS = [
    ("SEOJU", spec(style="quiff", hair="#1f1a30", outfit="coat", top=NAVY, top2=GOLD, bottom="#25213c",
                   shoes="#20182c", tall=3)),
    ("YEOUN", spec(style="wavy", skin="d", hair="#a04d57", outfit="stage", top="#6a56a8", top2=GOLD,
                   bottom="#2c2850", shoes="#20182c", acc=("scarf",), tall=1)),
    ("HWIMO", spec(style="hat", skin="b", hair="#3b2b33", outfit="stage", top="#2f6f86", top2=GOLD,
                   bottom="#1f2742", shoes="#f4f0ff", tall=2, hatc="#e9dcc0")),
    ("DODAM", spec(style="fluffy", hair="#c98e55", outfit="stage", top="#e9ddf8", top2="#8a6fd0",
                   bottom="#4a3f70", shoes="#20182c", acc=("phones",), tall=0)),
    ("RAON", spec(style="sprout", hair="#e8c66a", outfit="puffy", top="#e56b6f", top2=GOLD,
                  bottom="#2c2850", shoes="#ffffff", tall=-2)),
]

EXTRAS = [
    spec(style="long", skin="b", hair="#27203a", outfit="jacket", top="#7fb2e8", top2="#ffffff",
         bottom="#4b4468", acc=("bag",), bagc="#f6d36b"),
    spec(style="pixie", skin="a", hair="#7a4fc0", outfit="hoodie", top="#8fd1a8", top2="#ffffff",
         bottom="#4a4a5e", acc=("backpack",), tall=1),
    spec(style="highpony", skin="c", hair="#3a2420", outfit="tee", top="#ffffff", top2="#8a6fd0",
         bottom="#d96b8c", legs="skirt", acc=("tote",)),
    spec(style="braids", skin="e", hair="#241820", outfit="cardigan", top="#f29a62", top2="#fff0d8",
         bottom="#46608a", acc=("bag",), bagc="#6b5576", tall=-1),
    spec(style="bob", skin="d", hair="#d8b06a", outfit="dress", top="#9a86d8", top2="#ffd66b",
         legs="skirt", acc=("beanie", "bag"), bagc="#e56b6f"),
    spec(style="curly", skin="b", hair="#8a3f34", outfit="jacket", top="#4f5f9e", top2="#f4c95d",
         bottom="#2f2a44", acc=("glasses",), tall=2),
]


def silhouette(img, color="#14101c"):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(Image.new("RGBA", img.size, rgb(color)), (0, 0), img.split()[3])
    return out
