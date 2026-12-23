"""Photocard chibi của năm thành viên NOCTAVE (nhân vật hư cấu), mặt sau, ô trống, sleeve, toploader.

  std: card trong album, bán thân, khung màu thành viên
  pob: card tặng kèm đặt trước, cả người, trang phục khác, khung ánh cầu vồng viền vàng

Toạ độ card tính theo khung 80 x 112; k là số điểm ảnh trên một đơn vị: cỡ lớn k = 2 (160 x 224),
cỡ nhỏ k = 1 (80 x 112). Đầu có toạ độ riêng lấy giữa hai mắt làm gốc, nên mọi bản của một người
dùng chung một khuôn mặt. Cỡ lớn tô mềm, mắt vẽ bằng đường cong; cỡ nhỏ chấm mắt bằng tay.
mini() là đầu tí hon của năm người cho đồ trong phòng và trong tiệm.
"""
import math
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from pixel import Canvas, mix, rgb, text_width

W, H = 80, 112
LARGE, SMALL = 2, 1                       # k của hai cỡ
MEMBERS = ("seoju", "yeoun", "hwimo", "dodam", "raon")
VERSIONS = ("std", "pob")
COLOR = {"seoju": "#5a78c8", "yeoun": "#a78be0", "hwimo": "#35a0ad", "dodam": "#ff8fa3", "raon": "#ff8a4c"}
TAG = {"seoju": "#5a78c8", "yeoun": "#9d7fd8", "hwimo": "#23929f", "dodam": "#f26f8e", "raon": "#f2703c"}
LINE = "#33223a"
EDGE = "#3a2340"                           # viền ngoài hình người
GOLD = "#ffd66b"
SS = 6                                     # vẽ đường cong to gấp 6 rồi mới lấy điểm
HOLO = ("#ff9fd0", "#ffc27a", "#fff08a", "#93f0c0", "#93d6ff", "#c2a2ff")


# ---------- bảng màu ----------
def _skin(base="#ffe4d0", shade="#f8c3ad", line="#c4707a", light="#fff1e4"):
    return dict(base=base, shade=shade, line=line, light=light)


SKIN = {"seoju": _skin(), "yeoun": _skin("#ffe8d8", "#f8c8b6"), "hwimo": _skin("#f8d2b2", "#eaab8c", "#b4626a", "#ffe4cc"),
        "dodam": _skin("#ffe6d2", "#fac4ac"), "raon": _skin("#fcdcc2", "#f2b89c", "#bc6870", "#ffecdc")}
HAIR = {
    "seoju": dict(line="#171029", shade="#27203f", base="#3a3058", light="#5d5289", shine="#a8a0dc"),
    "yeoun": dict(line="#54303a", shade="#88564c", base="#b17a60", light="#d09c7a", shine="#f5d6b0"),
    "hwimo": dict(line="#10194a", shade="#1d2f72", base="#2c48a0", light="#4a70c8", shine="#a4c8ff"),
    "dodam": dict(line="#94591f", shade="#dc9a3e", base="#f7c25a", light="#ffdc80", shine="#fff5c8"),
    "raon": dict(line="#84202f", shade="#bd3a2c", base="#e95b2d", light="#ff8b3c", shine="#ffcf70"),
}
EYE = {  # K viền tròng, D trên, M giữa, B đáy sáng, P con ngươi
    "seoju": dict(K="#25204e", D="#33367a", M="#4d62b8", B="#8fb4f4", P="#181236"),
    "yeoun": dict(K="#402050", D="#5a3478", M="#8a58b4", B="#d3a6ee", P="#281238"),
    "hwimo": dict(K="#0c3440", D="#115a6c", M="#1d8e9c", B="#7ce8dc", P="#062028"),
    "dodam": dict(K="#4c2418", D="#70321e", M="#a85428", B="#f4ae5c", P="#2c1008"),
    "raon": dict(K="#6a2012", D="#9a3614", M="#d86a18", B="#ffc548", P="#40100c"),
}

# kiểu mắt và miệng của từng bản
LOOK = {
    ("seoju", "std"): (("gentle", "gentle"), "smile"), ("seoju", "pob"): (("happy", "happy"), "open"),
    ("yeoun", "std"): (("sleepy", "sleepy"), "soft"), ("yeoun", "pob"): (("rest", "rest"), "sing"),
    ("hwimo", "std"): (("cool", None), "smirk"), ("hwimo", "pob"): (("cool", None), "flat"),
    ("dodam", "std"): (("round", "round"), "munch"), ("dodam", "pob"): (("happy", "happy"), "laugh"),
    ("raon", "std"): (("open", "happy"), "fang"), ("raon", "pob"): (("open", "open"), "laugh"),
}

# ---------- khuôn đầu (đơn vị: điểm cỡ nhỏ, gốc giữa hai mắt) ----------
FACE = [(-23, -12), (-24.5, 0), (-23.5, 9), (-19, 15.5), (-11, 19.7), (0, 21), (11, 19.7), (19, 15.5), (23.5, 9),
        (24.5, 0), (23, -12), (16, -25), (0, -29), (-16, -25)]
FACE_ROUND = [(-23, -12), (-24.5, 0), (-25.5, 9), (-22, 16), (-12, 20.5), (0, 21.5), (12, 20.5), (22, 16),
              (25.5, 9), (24.5, 0), (23, -12), (16, -25), (0, -29), (-16, -25)]

BACK = {
    "seoju": [(-27, -6), (-29, -20), (-24, -32), (-12, -40), (4, -43), (18, -40), (28, -31), (31, -18), (30, -3),
              (33, 7, 1), (28, 3), (27, 12, 1), (22, 2), (-22, 2), (-25, 12, 1), (-27, 3), (-33, 8, 1), (-29, -3)],
    "yeoun": [(-31, -6), (-33, -16), (-30, -22), (-30, -30), (-22, -34), (-16, -40), (-6, -40), (2, -43),
              (11, -39), (20, -40), (25, -33), (32, -28), (30, -20), (33, -12), (31, -5), (33, 2), (30, 6),
              (33, 11, 1), (28, 11), (29, 17, 1), (22, 13), (17, 18, 1), (13, 11), (-13, 11), (-17, 18, 1),
              (-22, 13), (-29, 17, 1), (-28, 11), (-33, 11, 1), (-30, 3)],
    "hwimo": [(-28, -6), (-31, -21), (-22, -34), (-8, -41), (10, -42), (25, -35), (32, -22), (30, -6), (33, 9, 1),
              (28, 6), (28, 17, 1), (21, 6), (-21, 6), (-27, 17, 1), (-27, 6), (-33, 9, 1), (-30, -3)],
    "dodam": [(-28, -2), (-33, -8), (-30, -15), (-34, -23), (-27, -28), (-28, -36), (-18, -37), (-14, -45),
              (-4, -42), (4, -47), (12, -42), (22, -43), (23, -35), (32, -32), (29, -24), (34, -16), (29, -11),
              (32, -2), (26, 0), (28, 8), (20, 6), (-20, 6), (-28, 8), (-26, 0), (-32, 1)],
    "raon": [(-27, -2), (-30, -18), (-33, -22, 1), (-28, -29), (-25, -37, 1), (-16, -37), (-5, -43), (4, -40),
             (11, -44, 1), (16, -39), (26, -37, 1), (26, -29), (32, -23, 1), (29, -16), (33, -6, 1), (29, -4),
             (31, 8, 1), (24, 3), (-22, 3), (-30, 11, 1), (-27, 1), (-32, -2, 1), (-28, -10)],
}
FRONT = {
    "seoju": [  # ngôi lệch bên phải, mái mềm rủ qua mày trái
        [(13, -39), (0, -42), (-14, -39), (-25, -30), (-29, -17), (-29, -4), (-27, 7, 1), (-25, -5), (-22, -9, 1),
         (-19, -7), (-15, -5, 1), (-12, -10), (-8, -7, 1), (-4, -14), (1, -12, 1), (4, -20), (9, -25), (12, -32)],
        [(13, -39), (23, -37), (29, -27), (31, -13), (29, 5, 1), (26, -6), (23, -4, 1), (23, -15), (19, -17, 1),
         (17, -26), (13, -31)],
        [(12, -40), (3, -43), (-10, -41), (-20, -36), (-26, -27), (-27, -18, 1), (-20, -27), (-12, -30),
         (-15, -21, 1), (-6, -27), (3, -29), (11, -33)],
    ],
    "yeoun": [  # mái bay ngắn, vén sau tai trái
        [(-1, -39), (-17, -38), (-28, -28), (-31, -12), (-28, -1, 1), (-26, -11), (-22, -16), (-18, -12, 1),
         (-13, -15), (-8, -12, 1), (-7, -18), (-4, -22), (-3, -28)],
        [(-4, -39), (14, -40), (27, -31), (32, -15), (30, -2), (32, 9, 1), (25, 5), (23, -6), (21, -13),
         (16, -11, 1), (13, -15), (7, -12, 1), (4, -19), (-3, -29)],
    ],
    "hwimo": [  # mái dài phủ kín một mắt, hai bên gọn
        [(-10, -40), (-24, -34), (-29, -20), (-29, -4), (-26, 6, 1), (-25, -9), (-19, -14, 1), (-17, -24),
         (-12, -32)],
        [(-16, -39), (2, -45), (20, -40), (29, -27), (31, -10), (29, 6), (26, 17, 1), (23, 5), (19, 14, 1),
         (14, 2), (9, 10, 1), (6, -4), (1, -13, 1), (-3, -15), (-12, -13, 1), (-11, -22), (-15, -30)],
        [(-8, -42), (8, -39), (18, -28), (21, -14), (19, -3, 1), (14, -16), (6, -27), (-4, -34)],
    ],
    "dodam": [  # xù bồng, các lọn tròn
        [(0, -41), (-16, -41), (-27, -33), (-30, -21), (-29, -11), (-25, -5), (-20, -9), (-17, -6), (-12, -11),
         (-13, -16), (-8, -12), (-3, -17), (0, -27)],
        [(-4, -41), (13, -42), (26, -34), (31, -22), (29, -11), (25, -5), (20, -10), (17, -6), (12, -11),
         (13, -17), (7, -12), (2, -18), (-2, -27)],
        [(-14, -38), (-8, -46), (2, -47), (13, -43), (16, -35), (10, -30), (13, -23), (7, -19), (0, -22),
         (-2, -29), (-10, -28), (-16, -31)],
    ],
    "raon": [  # tỉa lớp lởm chởm, ngọn chúc xuống
        [(1, -39), (-17, -36), (-28, -25), (-30, -9), (-27, 3, 1), (-24, -10), (-19, -13, 1), (-15, -19),
         (-9, -12, 1), (-5, -20), (2, -13, 1), (5, -20), (12, -13, 1), (14, -20), (20, -14, 1), (21, -18),
         (27, 3, 1), (30, -10), (28, -26), (17, -37)],
        [(2, -40), (-10, -35), (-15, -26), (-13, -17, 1), (-6, -26), (4, -29), (12, -25), (19, -18, 1),
         (18, -29), (12, -37)],
    ],
}
SHINE = [(-23, -23), (-19, -29), (-15, -27), (-9, -33), (-5, -30), (2, -35), (6, -32), (13, -34), (17, -30),
         (22, -28), (19, -25), (14, -29), (8, -27), (3, -30), (-4, -25), (-8, -28), (-14, -22), (-18, -24)]
STRANDS = {  # (tông, đầu, giữa, cuối)
    "seoju": [("shade", (12, -37), (-6, -34), (-22, -10)), ("light", (10, -41), (-12, -40), (-25, -26)),
              ("shade", (10, -38), (-10, -30), (-17, -9)), ("light", (11, -33), (-2, -25), (-8, -12)),
              ("shade", (8, -41), (-8, -38), (-20, -31)), ("light", (7, -30), (-4, -23), (-3, -16)),
              ("shade", (17, -34), (25, -24), (26, -8)), ("light", (19, -36), (28, -26), (29, -12))],
    "yeoun": [("shade", (-4, -36), (-22, -24), (-25, -6)), ("shade", (-4, -34), (-12, -22), (-13, -16)),
              ("light", (-8, -37), (-30, -24), (-28, -6)), ("shade", (0, -36), (18, -24), (24, -4)),
              ("shade", (0, -32), (6, -20), (9, -15)), ("light", (4, -37), (26, -28), (29, -8)),
              ("light", (-30, 6), (-28, 12), (-30, 15)), ("shade", (28, 6), (30, 12), (27, 16))],
    "hwimo": [("light", (-6, -40), (20, -30), (24, 6)), ("shade", (-10, -36), (12, -26), (18, 8)),
              ("light", (-12, -30), (4, -20), (8, 4)), ("shade", (2, -42), (26, -30), (28, 4)),
              ("shade", (-14, -34), (-24, -22), (-26, -2)), ("light", (10, -40), (28, -24), (27, -2))],
    "dodam": [("shade", (-20, -30), (-28, -22), (-22, -14)), ("light", (-14, -38), (-24, -32), (-24, -22)),
              ("shade", (-4, -34), (-14, -24), (-8, -18)), ("light", (0, -44), (12, -42), (12, -34)),
              ("shade", (8, -30), (2, -24), (8, -22)), ("light", (18, -36), (28, -28), (24, -20)),
              ("shade", (22, -24), (16, -16), (22, -10)), ("light", (-8, -26), (-2, -20), (-4, -18))],
    "raon": [("shade", (2, -37), (-16, -30), (-20, -16)), ("shade", (4, -36), (-6, -26), (-9, -15)),
             ("light", (-2, -38), (-24, -30), (-27, -10)), ("shade", (6, -36), (10, -24), (12, -16)),
             ("light", (8, -38), (20, -28), (20, -17)), ("shade", (10, -37), (26, -24), (27, -6)),
             ("light", (-8, -36), (-2, -30), (1, -16))],
}
FLYAWAY = {"raon": [((-2, -41), (-1, -48), (7, -47))]}

# ---------- mắt chấm tay cho cỡ nhỏ (mắt trái màn hình; bên phải lật lại) ----------
EYES = {
    "big": {  # card std: 13 điểm ngang
        "gentle": ["....LLLLLL...",
                   "..LLLLLLLLLL.",
                   ".LLLLLLLLLLL.",
                   "LLKKKKKKKKKLL",
                   ".wKDDDDDDDKw.",
                   ".wKDDPPPDDKw.",
                   ".wKDPPPPPDKw.",
                   ".wKDPPPPPDKw.",
                   ".wKMMPPPMMKw.",
                   ".wKMBBBBBMKw.",
                   "..KBBBBBBBK..",
                   "...KKKKKKK..."],
        "sleepy": [".............",
                   ".............",
                   ".............",
                   "....LLLLL....",
                   "..LLLLLLLLL..",
                   ".LLLLLLLLLLL.",
                   "LLKPPPPPPPKLL",
                   "LwKDPPPPPDKwL",
                   ".wKDDPPPDDKw.",
                   ".wKMMDDDMMKw.",
                   "..KBBBBBBBK..",
                   "...KKKKKKK..."],
        "cool": [".............",
                 ".............",
                 "LLL..........",
                 "LLLLLLLL.....",
                 ".LLLLLLLLLLLL",
                 ".wKPPPPPPPKLL",
                 ".wKDPPPPPDKw.",
                 ".wKDDPPPDDKw.",
                 "..KMMDDDMMK..",
                 "...KBBBBBK...",
                 "....KKKKK....",
                 "............."],
        "round": ["...LLLLLLL...",
                  ".LLLLLLLLLLL.",
                  "LLKKKKKKKKKLL",
                  ".wKDDDDDDDKw.",
                  "wKDDDPPPDDDKw",
                  "wKDDPPPPPDDKw",
                  "wKDDPPPPPDDKw",
                  "wKDMMPPPMMDKw",
                  "wKMMMMMMMMMKw",
                  ".wKBBBBBBBKw.",
                  "..KKBBBBBKK..",
                  "....KKKKK...."],
        "open": ["...LLLLLLL...",
                 ".LLLLLLLLLLL.",
                 "LLLLLLLLLLLLL",
                 "L.KKKKKKKKK.L",
                 ".wKDDDDDDDKw.",
                 "wwKDDPPPDDKww",
                 "wwKDPPPPPDKww",
                 "wwKDPPPPPDKww",
                 ".wKDDPPPDDKw.",
                 ".wKMMMMMMMKw.",
                 ".wKBBBBBBBKw.",
                 "..KBBBBBBBK..",
                 "...KKKKKKK..."],
        "happy": [".............",
                  ".............",
                  ".............",
                  ".............",
                  "....LLLLL....",
                  "..LLLLLLLLL..",
                  ".LLL.....LLL.",
                  "LL.........LL",
                  ".............",
                  ".............",
                  ".............",
                  "............."],
        "rest": [".............",
                 ".............",
                 ".............",
                 ".............",
                 ".............",
                 "LL.........LL",
                 "LLL.......LLL",
                 ".LLLLLLLLLLL.",
                 "...LLLLLLL...",
                 ".............",
                 ".............",
                 "............."],
    },
    "mid": {  # card pob: 10 điểm ngang
        "gentle": ["..LLLLLL..",
                   ".LLLLLLLL.",
                   "LLKKKKKKLL",
                   ".wKDDDDKw.",
                   ".wKDPPDKw.",
                   ".wKDPPDKw.",
                   ".wKMPPMKw.",
                   "..KBBBBK..",
                   "...KKKK..."],
        "cool": ["..........",
                 "LLL.......",
                 "LLLLLLLLL.",
                 ".LLLLLLLLL",
                 ".wKPPPPKLL",
                 ".wKDPPDKw.",
                 "..KMDDMK..",
                 "...KBBK...",
                 ".........."],
        "open": ["...LLLL...",
                 ".LLLLLLLL.",
                 "LLLLLLLLLL",
                 ".wKDDDDKw.",
                 "wwKDPPDKww",
                 ".wKDPPDKw.",
                 ".wKMPPMKw.",
                 "..KBBBBK..",
                 "...KKKK..."],
        "happy": ["..........",
                  "..........",
                  "..........",
                  "...LLLL...",
                  ".LL....LL.",
                  "LL......LL",
                  "..........",
                  "..........",
                  ".........."],
        "rest": ["..........",
                 "..........",
                 "..........",
                 "..........",
                 "LL......LL",
                 ".LL....LL.",
                 "..LLLLLL..",
                 "..........",
                 ".........."],
    },
}
# đốm sáng: (cột, hàng) trong mẫu
GLINT = {"big": {"gentle": [(4, 4), (5, 4), (4, 5), (5, 5), (8, 9)], "sleepy": [(4, 7), (5, 7), (4, 8), (8, 9)],
                 "cool": [(4, 6), (5, 6), (8, 8)],
                 "round": [(3, 3), (4, 3), (5, 3), (3, 4), (4, 4), (5, 4), (3, 5), (4, 5), (8, 8), (9, 8), (8, 9)],
                 "open": [(4, 4), (5, 4), (6, 4), (4, 5), (5, 5), (6, 5), (4, 6), (8, 10), (7, 10), (8, 9)]},
         "mid": {"gentle": [(3, 3), (4, 3), (3, 4), (6, 6)], "cool": [(3, 4), (6, 6)],
                 "open": [(3, 3), (4, 3), (3, 4), (4, 4), (6, 6)]}}
MOUTH = {
    "big": {"smile": ["m.....m", ".mmmmm."], "soft": ["m...m", ".mmm."], "smirk": [".....m", "mmmmm."],
            "flat": ["mmmm"], "sing": [".mmm.", "mtttm", ".mmm."], "open": ["mmmmm", "mtttm", ".mmm."],
            "munch": ["m.....m", ".mmmmm.", "...ttm.", "...mm.."],
            "fang": ["mmmmmmmmmmm", "mvvvvvvvvvm", "mDvDDDDDDDm", ".mDDDDDDDm.", "..mtttttm..", "...mmmmm..."],
            "laugh": ["mmmmmmmmm", "mvvvvvvvm", "mDDDDDDDm", ".mDtttDm.", "..mtttm..", "...mmm..."]},
    "mid": {"smile": ["m...m", ".mmm."], "soft": ["m..m", ".mm."], "smirk": ["....m", "mmmm."], "flat": ["mmm"],
            "sing": [".mm.", "mttm", ".mm."], "open": ["mmmm", "mttm", ".mm."],
            "munch": ["m...m", ".mmm.", "..tm."], "fang": ["mmmmmmm", "mvvvvvm", ".mvDDm.", "..mtm.."],
            "laugh": ["mmmmmmm", "mvvvvvm", ".mDtDm.", "..mmm.."]},
}


# ---------- đường cong ----------
def spline(pts, n=10):
    """Đường cong kín; điểm có số thứ ba là góc nhọn."""
    out, m = [], len(pts)
    for i in range(m):
        p0, p1, p2, p3 = (pts[(i + j - 1) % m] for j in range(4))
        if len(p1) > 2:
            p0 = p1
        if len(p2) > 2:
            p3 = p2
        for s in range(n):
            t = s / n
            out.append(tuple(
                0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                       + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return out


def oval(cx, cy, rx, ry, n=14):
    return [(cx + rx * math.cos(i / n * 6.2832), cy + ry * math.sin(i / n * 6.2832)) for i in range(n)]


def capsule(a, b, r, r2=None):
    r2 = r if r2 is None else r2
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    pts = [(a[0] + r * math.cos(ang + 1.5708 + 3.1416 * i / 8), a[1] + r * math.sin(ang + 1.5708 + 3.1416 * i / 8))
           for i in range(9)]
    pts += [(b[0] + r2 * math.cos(ang - 1.5708 + 3.1416 * i / 8), b[1] + r2 * math.sin(ang - 1.5708 + 3.1416 * i / 8))
            for i in range(9)]
    return pts


def edge(m):
    """Điểm nằm trong mặt nạ nhưng sát mép."""
    inner = m.copy()
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        moved = Image.new("L", m.size, 0)
        moved.paste(m, d)
        inner = ImageChops.multiply(inner, moved)
    return ImageChops.subtract(m, inner)


def grow(m, n):
    for _ in range(n):
        out = m
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            moved = Image.new("L", m.size, 0)
            moved.paste(m, d)
            out = ImageChops.lighter(out, moved)
        m = out
    return m


def pal(base, shade, line, light="#ffffff"):
    return dict(base=base, shade=shade, line=line, light=light)


CREAM = pal("#fbf0dc", "#e2c9ac", "#a9806a")
LILAC = pal("#b9a2ea", "#9079c8", "#5f4a96", "#d6c6f8")
PLUM = pal("#453458", "#2e213f", "#1e1230", "#6a548a")
WHITE = pal("#ffffff", "#ccd2f2", "#8288b8")
LEATHER = pal("#33303f", "#211e2c", "#121018", "#5c586e")
TEAL = pal("#35b4b8", "#23898f", "#125a62", "#8fe6e0")
PINK = pal("#ff9cb4", "#e8728e", "#a83e5c", "#ffc8d6")
NAVY = pal("#343e72", "#242b54", "#141838", "#5a66a4")
GOLDEN = pal("#ffcf4a", "#e59a2c", "#8a5418", "#fff0a8")
BUN = pal("#f0ab4c", "#cf7e2c", "#8a4c1c", "#ffd48a")
RED = pal("#f0525a", "#c43444", "#7c1c30", "#ff8a8c")


class Fig:
    """Một nhân vật trên nền trong suốt."""

    def __init__(self, who, ver, k, size=(W, H)):
        self.who, self.ver, self.k = who, ver, k
        self.soft_mode = k >= 2
        self.w, self.h = round(size[0] * k), round(size[1] * k)
        self.img = Image.new("RGBA", (self.w, self.h))
        self.head_at = (40, 55, 1.0, 0.0)
        self.look = None                       # (mắt, miệng) thay cho LOOK khi cần

    # ----- toạ độ -----
    def head(self, ox, oy, s=1.0, deg=0.0):
        self.head_at = (ox, oy, s, math.radians(deg))

    def u(self, x, y):
        """Toạ độ đầu -> toạ độ card."""
        ox, oy, s, a = self.head_at
        y -= 20                                                  # nghiêng quanh cằm
        x, y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
        return (ox + x * s, oy + (y + 20) * s)

    def us(self, pts):
        return [self.u(p[0], p[1]) + tuple(p[2:]) for p in pts]

    @property
    def res(self):
        """Số điểm ảnh trên một đơn vị đầu."""
        return self.head_at[2] * self.k

    # ----- vẽ -----
    def mask(self, shapes, smooth=True):
        big = Image.new("L", (self.w * SS, self.h * SS), 0)
        d = ImageDraw.Draw(big)
        for pts in shapes:
            poly = spline(pts) if smooth else pts
            d.polygon([(p[0] * self.k * SS, p[1] * self.k * SS) for p in poly], fill=255)
        return big.resize((self.w, self.h), Image.BOX).point(lambda v: 255 if v >= 128 else 0)

    def put(self, mask, color):
        self.img.paste(Image.new("RGBA", mask.size, rgb(color)), (0, 0), mask)

    def blend(self, mask, color, clip, blur=0.0, steps=3):
        """Đổ màu lên vùng clip; kiểu mềm thì nhoè rồi chia vài bậc."""
        if self.soft_mode and blur:
            m = ImageChops.multiply(mask.filter(ImageFilter.GaussianBlur(blur * self.k / 2 * 2)), clip)
            m = m.point(lambda v: round(round(v / 255 * steps) / steps * 255))
        else:
            m = ImageChops.multiply(mask, clip)
        self.put(m, color)

    def paint(self, shapes, base, line=None, shade=None, rim=(1.5, 2.0), shades=(), lights=(), smooth=True):
        """Một mảng: nền, bóng mép dưới phải, bóng và sáng thêm, viền màu 1 điểm."""
        m = self.mask(shapes, smooth)
        self.put(m, base)
        if shade:
            dx, dy = (max(1, round(v * self.k)) for v in rim)
            inner = Image.new("L", m.size, 0)
            inner.paste(m, (-dx, -dy))
            self.blend(ImageChops.subtract(m, inner), shade, m, 0.7)
            for s in shades:
                self.blend(self.mask([s]), shade, m, 1.0)
        for pts, color in lights:
            self.blend(self.mask([pts]), color, m, 0.6)
        if line:
            self.put(edge(m), line)
        return m

    def cloth(self, shape, p, **kw):
        return self.paint([shape], p["base"], p["line"], p["shade"], **kw)

    def stroke_mask(self, a, mid, b, width=1):
        """Cung bậc hai; width tính theo đơn vị card."""
        layer = Image.new("L", (self.w, self.h), 0)
        pts = [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * mid[i] + t * t * b[i] for i in (0, 1))
               for t in (j / 16 for j in range(17))]
        ImageDraw.Draw(layer).line([(int(x * self.k), int(y * self.k)) for x, y in pts], fill=255,
                                   width=max(1, round(width)))
        return layer

    def stroke(self, a, mid, b, color, width=1, clip=None):
        m = self.stroke_mask(a, mid, b, width)
        self.put(ImageChops.multiply(m, clip) if clip else m, color)

    def stamp(self, at, rows, key, flip=False, glints=(), z=1):
        """Chấm mẫu điểm ảnh, tâm ở `at` (toạ độ card), mỗi ô là z x z điểm. Đốm sáng luôn bên trái."""
        rows = [r[::-1] for r in rows] if flip else rows
        x0 = int(math.floor(at[0] * self.k - len(rows[0]) * z / 2 + 0.5))
        y0 = int(math.floor(at[1] * self.k - len(rows) * z / 2 + 0.5))
        d = ImageDraw.Draw(self.img)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != ".":
                    d.rectangle([x0 + i * z, y0 + j * z, x0 + i * z + z - 1, y0 + j * z + z - 1], fill=rgb(key[ch]))
        for i, j in glints:
            d.point((x0 + i * z, y0 + j * z), fill=(255, 255, 255, 255))


# ---------- tóc ----------
LOOSE = {"seoju": [((-9, -16), (-6, -9), (-9, -4)), ((0, -18), (1, -11), (-2, -8)),
                   ((-28, -2), (-32, 5), (-29, 11)), ((28, -1), (32, 5), (30, 10))]}   # vài sợi buông mảnh


def hair_back(c):
    h = HAIR[c.who]
    c.paint([c.us(BACK[c.who])], h["shade"], h["line"], h["line"], (2, 3))
    if c.who == "yeoun":
        for a, m, b in (((-28, -8), (-33, 2), (-29, 10)), ((28, -8), (33, 2), (29, 10)),
                        ((-24, 6), (-21, 12), (-27, 15)), ((24, 6), (21, 12), (27, 15))):
            c.stroke(c.u(*a), c.u(*m), c.u(*b), h["base"], c.res)


def hair_front(c, face):
    h = HAIR[c.who]
    locks = [c.us(p) for p in FRONT[c.who]]
    every = c.mask(locks)
    cast = Image.new("L", every.size, 0)                         # bóng mái đổ xuống trán
    cast.paste(every, (0, max(1, round(c.res * 2))))
    c.blend(cast, SKIN[c.who]["shade"], ImageChops.multiply(face, ImageChops.invert(every)), 0.4)
    whole = Image.new("L", every.size, 0)
    for lock in locks:
        m = c.paint([lock], h["base"], None, h["shade"], (1.5, 2.5))
        c.put(edge(m), h["line"])
        whole = ImageChops.lighter(whole, m)
    inside = ImageChops.subtract(whole, edge(whole))
    for tone, a, m, b in STRANDS[c.who]:
        c.stroke(c.u(*a), c.u(*m), c.u(*b), h[tone], 1, inside)
        if c.res >= 1.5:                                         # cỡ lớn: thêm sợi song song
            c.stroke(c.u(a[0] + 2.2, a[1]), c.u(m[0] + 2.2, m[1] + 1), c.u(b[0] + 1.4, b[1] - 2),
                     h["base" if tone == "shade" else "shine"], 1, inside)
    band = c.mask([c.us(SHINE)], False)                          # vòng sáng
    c.put(ImageChops.multiply(band, inside), h["light"])
    core = Image.new("L", band.size, 0)
    core.paste(band, (0, -max(1, round(c.res))))
    c.put(ImageChops.multiply(ImageChops.subtract(band, core), inside), h["shine"])
    for a, m, b in LOOSE.get(c.who, ()):
        c.stroke(c.u(*a), c.u(*m), c.u(*b), h["line"], 1)
    for a, m, b in FLYAWAY.get(c.who, ()):
        c.stroke(c.u(*a), c.u(*m), c.u(*b), h["line"], c.res)
    return whole


# ---------- mặt ----------
def face_base(c):
    skin = SKIN[c.who]
    ears = [c.paint([c.us(oval(side * 24.5, 4, 4.5, 6))], skin["base"], skin["line"], skin["shade"])
            for side in (-1, 1)]
    shape = FACE_ROUND if c.who == "dodam" else FACE
    m = c.paint([c.us(shape)], skin["base"], skin["line"])
    seam = ImageChops.multiply(edge(m), ImageChops.lighter(*ears))       # chỗ mặt đè lên tai: nét nhạt
    c.put(seam, mix(skin["line"], skin["base"], 0.6))
    c.blend(c.mask([c.us(oval(0, 26, 30, 9))]), skin["shade"], ImageChops.subtract(m, edge(m)), 1.2)
    return m


def blush(c, face):
    big = dict(raon=1.15, dodam=1.3, hwimo=0.75).get(c.who, 1.0)
    color = "#ff9e98" if c.who != "hwimo" else "#f09484"
    for side in (-1, 1):
        m = c.mask([c.us(oval(side * 17, 10.5, 5.6 * big, 3.0 * big))])
        c.blend(m, mix(color, SKIN[c.who]["base"], 0.25), face, 0.8, 4)
        if c.who != "hwimo":                                     # ba gạch má hồng
            x, y = c.u(side * 17, 10.5)
            s = c.head_at[2]
            for dx in (-3, 0, 3):
                c.stroke((x + dx * s + 0.8 * s, y - 1.2 * s), (x + dx * s, y), (x + dx * s - 0.8 * s, y + 1.2 * s),
                         "#f0808c", 1)


# thông số mắt cỡ lớn: top mép mí trên, out/in độ xệ hai đầu mí, rx, ry của tròng
EYE_SHAPE = {
    "gentle": dict(top=-10.5, out=4, inn=4, rx=9.8, ry=12),
    "sleepy": dict(top=-1.5, out=8.5, inn=6, rx=9.8, ry=11.5),
    "cool": dict(top=-5, out=0.5, inn=6, rx=9.4, ry=10.5),
    "round": dict(top=-13, out=6, inn=6, rx=10.8, ry=13),
    "open": dict(top=-13, out=4, inn=4, rx=10.2, ry=13.5),
}


def eye_fine(c, side, kind):
    """Mắt cỡ lớn: tròng nhiều tầng màu, hai đốm sáng, hàng mi có đuôi."""
    col = EYE[c.who]
    skin = SKIN[c.who]
    ex, ey = (v * c.k for v in c.u(side * 12, 2.5))
    z = c.res / 2
    d = ImageDraw.Draw(c.img)

    def P(x, y):                                                 # x dương là phía đuôi mắt
        return (ex + side * x * z, ey + y * z)

    def ell(x, y, rx, ry, color):
        cx, cy = P(x, y)
        d.ellipse([round(cx - rx * z), round(cy - ry * z), round(cx + rx * z), round(cy + ry * z)], fill=rgb(color))

    lash = "#2a1430"
    if kind == "happy":                                          # nhắm cười ^
        d.polygon([P(*p) for p in ((-11, 4), (-7, -1), (0, -4), (7, -1), (12, 4), (7, 2), (0, 0), (-7, 2))],
                  fill=rgb(lash))
        d.line([P(9, 1), P(14, 1)], fill=rgb(lash), width=2)
        return
    if kind == "rest":                                           # nhắm êm, mi cong xuống
        d.polygon([P(*p) for p in ((-11, -1), (-7, 3), (0, 5), (7, 3), (12, -1), (8, 6), (0, 8), (-7, 6))],
                  fill=rgb(lash))
        for x in (8, 11):
            d.line([P(x, 4), P(x + 3, 6.5)], fill=rgb(lash), width=2)
        return
    p = EYE_SHAPE[kind]
    top, rx, ry = p["top"], p["rx"], p["ry"]
    ell(0, 0, 12, ry - 0.5, "#fbf3ff")
    ell(0, 0.5, rx, ry, col["K"])
    ell(0, 1, rx - 1.6, ry - 1.6, col["D"])
    ell(0, 3, rx - 2, ry - 3.6, col["M"])
    ell(0, 5.6, rx - 3, ry - 6.4, col["B"])
    ell(0, -0.2, 3.8, 4.6, col["P"])
    for x in (-3.5, 0, 3.5):                                     # tia sáng đáy tròng
        d.line([P(x * 0.8, ry - 6), P(x, ry - 3.4)], fill=mix(col["B"], "#ffffff", 0.45), width=1)
    cover = [P(-14, -18), P(14, -18), P(14, top + p["out"]), P(8, top + 0.5), P(0, top - 1), P(-8, top + 1),
             P(-14, top + p["inn"])]
    d.polygon(cover, fill=rgb(skin["base"]))                     # che phần trên mí
    o, i = p["out"], p["inn"]
    d.polygon([P(*q) for q in ((-12.5, top + i), (-8, top - 0.5), (0, top - 2.5), (9, top - 1.4), (14, top + o - 2),
                               (16.5, top + o - 3.5), (14.5, top + o + 1.5), (9, top + 2), (0, top + 1),
                               (-8, top + 2.4))], fill=rgb(lash))
    if kind in ("sleepy", "cool"):                               # nếp mí sát mí
        d.line([P(-6, top - 3.6), P(1, top - 4.6), P(8, top - 3)], fill=rgb(mix(skin["shade"], skin["line"], 0.35)),
               width=1)
    d.line([P(4, ry - 0.5), P(8.5, ry - 3.5)], fill=rgb(mix(skin["line"], lash, 0.4)), width=1)
    d.line([P(-5, ry + 0.8), P(2, ry + 0.8)], fill=rgb(skin["line"]), width=1)
    # đốm sáng: luôn phía trên bên trái màn hình
    gy = max(top + 6.5, -4.5)
    big = 1.15 if kind == "round" else 1.0
    gx, hy = ex - 4 * z, ey + gy * z
    d.ellipse([round(gx - 3.3 * big * z), round(hy - 3.5 * big * z), round(gx + 3.3 * big * z),
               round(hy + 3.5 * big * z)], fill=(255, 255, 255, 255))
    d.ellipse([round(ex + 2.4 * z), round(ey + 4 * z), round(ex + 5 * z), round(ey + 6.4 * z)], fill=(255, 255, 255, 255))
    d.point((round(ex + 3.6 * z), round(ey - 1 * z)), fill=(255, 255, 255, 255))


def eyes_and_mouth(c):
    kinds, mouth = c.look or LOOK[(c.who, c.ver)]
    col = EYE[c.who]
    if c.res >= 1.5:
        for side, kind in zip((-1, 1), kinds):
            if kind:
                eye_fine(c, side, kind)
        mouth_fine(c, mouth)
        return
    key = dict(L="#2a1430", K=col["K"], D=col["D"], M=col["M"], B=col["B"], P=col["P"], w="#fbf3ff",
               m="#9c3a50", t="#f08088", v="#fffaf6")
    size = "big" if c.res > 0.9 else "mid"
    for side, kind in zip((-1, 1), kinds):
        if kind:
            c.stamp(c.u(side * 12, 2.5), EYES[size][kind], key, side > 0, GLINT[size].get(kind, ()))
    key["D"] = "#7c2438"
    c.stamp(c.u(0, 15 if mouth in ("fang", "laugh", "munch") else 14), MOUTH[size][mouth], key)


def mouth_fine(c, mouth):
    d = ImageDraw.Draw(c.img)
    mx, my = (v * c.k for v in c.u(0, 14))
    z = c.res / 2
    line = rgb("#9c3a50")

    def P(pts):
        return [(mx + x * z, my + y * z) for x, y in pts]

    def E(x, y, rx, ry, color):
        d.ellipse([mx + (x - rx) * z, my + (y - ry) * z, mx + (x + rx) * z, my + (y + ry) * z], fill=rgb(color))

    if mouth == "smile":
        d.line(P([(-8, -1), (-5, 2), (0, 3), (5, 2), (8, -1)]), fill=line, width=2)
    elif mouth == "soft":
        d.line(P([(-6, -0.5), (-3, 2), (0, 2.6), (3, 2), (6, -0.5)]), fill=line, width=2)
        E(0, 6, 3, 1.4, "#f8b0a8")
    elif mouth == "smirk":
        d.line(P([(-7, 2), (-1, 2.5), (4, 1), (8, -2.5)]), fill=line, width=2)
    elif mouth == "flat":
        d.line(P([(-5, 1), (5, 0)]), fill=line, width=2)
    elif mouth == "sing":
        E(0, 4, 5, 6, "#9c3a50")
        E(0, 6.5, 3, 2.8, "#f08088")
    elif mouth == "open":
        d.polygon(P([(-8, -1), (0, 1), (8, -1), (5, 6), (0, 8), (-5, 6)]), fill=rgb("#7c2438"), outline=line)
        E(0, 5.4, 4, 2, "#f08088")
    elif mouth == "munch":                                       # cười lè lưỡi
        E(4, 5, 4.4, 4.6, "#9c3a50")
        E(4, 5, 3, 3.4, "#f8808c")
        d.polygon(P([(-10, -2), (10, -2), (9, 2), (0, 4), (-9, 2)]), fill=rgb(SKIN[c.who]["base"]))
        d.line(P([(-10, -1), (-6, 3), (0, 4.4), (6, 3), (10, -1)]), fill=line, width=2)
    else:                                                        # fang và laugh: cười to
        d.polygon(P([(-12, -2), (0, 0), (12, -2), (10, 6), (5, 11), (0, 12), (-5, 11), (-10, 6)]),
                  fill=rgb("#7c2438"), outline=line)
        d.polygon(P([(-11, -1), (0, 1), (11, -1), (10, 2), (0, 4), (-10, 2)]), fill=rgb("#fffaf6"))
        if mouth == "fang":
            d.polygon(P([(-9, 2), (-4, 3), (-7, 8)]), fill=rgb("#fffaf6"))       # răng khểnh
        E(0.5, 8.5, 5.5, 2.6, "#f08088")


BROWS = {"seoju": ((-16, -8), (-11.5, -10), (-7, -9)), "yeoun": ((-16, -8), (-11.5, -9.6), (-7, -9.6)),
         "hwimo": ((-17, -10), (-12, -9.5), (-7, -7.5)), "dodam": ((-16, -12), (-12, -14), (-8, -12.5)),
         "raon": ((-16, -11), (-12, -13), (-7, -10))}


def brows(c, clear):
    """Mày chỉ vẽ khi nằm gọn trên da; bị mái che thì bỏ, không để lại vệt chữ thập trên tóc."""
    col = mix(HAIR[c.who]["line"], SKIN[c.who]["line"], 0.3)
    for side in (-1, 1):
        if c.who == "hwimo" and side > 0:
            continue
        a, m, b = (c.u(-x * side, y) for x, y in BROWS[c.who])
        line = c.stroke_mask(a, m, b, 2 if c.res >= 1.5 else 1)
        total = sum(line.histogram()[128:])
        inside = sum(ImageChops.multiply(line, clear).histogram()[128:])
        if total and inside >= total * 0.85:
            c.put(line, col)


def earrings(c):
    z = max(1, round(c.res))
    if c.who == "seoju":                                         # trăng khuyết vàng
        c.stamp(c.u(-26, 13), [".oY", "oY.", "oY.", ".oY"], dict(o="#8a5a20", Y="#ffd966"), z=z)
    elif c.who == "yeoun":
        c.stamp(c.u(-25.5, 11), [".s.", "s.s", ".s."], dict(s="#8a6ad0"), z=z)
    elif c.who == "hwimo":                                       # một khuyên dài bên trái
        c.stamp(c.u(-26, 14), [".s.", "s.s", ".s.", ".s.", ".c."], dict(s="#e8ecff", c="#7ce8dc"), z=z)
    elif c.who == "dodam":
        for side in (-1, 1):
            c.stamp(c.u(side * 27, 11), ["p", "p"], dict(p="#ff6f8e"), z=z)
    else:
        for side in (-1, 1):
            c.stamp(c.u(side * 26, 12), [".s.", "s.s", ".s."], dict(s="#fff2b8"), z=z)


def draw_head(c):
    """Toàn bộ đầu, trừ tóc sau (vẽ trước thân)."""
    face = face_base(c)
    blush(c, face)
    eyes_and_mouth(c)
    hair = hair_front(c, face)
    brows(c, ImageChops.multiply(face, ImageChops.invert(hair)))
    earrings(c)
    if c.who == "dodam" and c.ver == "std":                      # vụn bánh trên má
        for x, y in ((-10, 16), (-13, 14), (11, 17)):
            c.stamp(c.u(x, y), ["b"], dict(b="#c07828"), z=max(1, round(c.res)))


# ---------- tay và đồ cầm ----------
def mitten(c, center, r, who=None, thumb=None, fingers=()):
    x, y = center
    skin = SKIN[who or c.who]
    for a, b in fingers:
        c.paint([capsule(a, b, r * 0.42)], skin["base"], skin["line"], skin["shade"], (1, 1), smooth=False)
    c.paint([oval(x, y, r, r * 0.92)], skin["base"], skin["line"], skin["shade"], (1.2, 1.6))
    if thumb:
        c.paint([capsule(thumb[0], thumb[1], r * 0.4)], skin["base"], skin["line"], None, smooth=False)


def heart_shape(x, y, r):
    return [(x, y - r * 0.45), (x + r * 0.55, y - r), (x + r, y - r * 0.55), (x + r * 0.9, y + r * 0.05),
            (x, y + r, 1), (x - r * 0.9, y + r * 0.05), (x - r, y - r * 0.55), (x - r * 0.55, y - r)]


def heart(c, x, y, r):
    c.paint([heart_shape(x, y, r)], "#ff7894", "#a82c50", "#e8506e", (1, 1.5),
            lights=[(oval(x - r * 0.45, y - r * 0.45, r * 0.22, r * 0.16), "#ffd0da")])


def fish_bun(c, x, y, s=1.0):
    """Bánh cá nóng."""
    def pts(seq):
        return [(x + px * s, y + py * s) + tuple(rest) for px, py, *rest in seq]

    c.cloth(pts([(9, 0), (16, -7, 1), (14, 0), (16, 7, 1)]), BUN, smooth=False)
    c.cloth(pts([(-15, 1), (-11, -6), (-2, -8), (7, -5), (11, 0), (7, 5), (-2, 8), (-11, 6)]), BUN, rim=(1.5, 2),
            lights=[(oval(x - 4 * s, y - 4 * s, 6 * s, 2 * s), BUN["light"])])
    for dx in (-1, 4):
        c.stroke((x + dx * s, y - 4 * s), (x + (dx + 3) * s, y), (x + dx * s, y + 4 * s), BUN["line"], 1)
    c.stroke((x - 8 * s, y - 5 * s), (x - 5 * s, y), (x - 8 * s, y + 5 * s), BUN["line"], 1)
    c.paint([oval(x - 10.5 * s, y - 1.5 * s, 1.5 * s, 1.5 * s)], "#4a2414")


def star_shape(x, y, r):
    t = r * 0.28
    return [(x, y - r), (x + t, y - t), (x + r, y), (x + t, y + t), (x, y + r), (x - t, y + t), (x - r, y),
            (x - t, y - t)]


# ---------- thân bán thân (std) ----------
def bust(c):
    u = c.us
    who = c.who
    skin = SKIN[who]
    torso = [(-8, 21), (8, 21), (21, 27), (27, 38), (29, 62, 1), (-29, 62, 1), (-27, 38), (-21, 27)]
    c.paint([u([(-6, 16), (6, 16), (7, 25), (-7, 25)])], skin["shade"], skin["line"], smooth=False)
    if who == "seoju":                                           # áo cổ lọ kem, ghim trăng
        c.cloth(u(torso), CREAM, rim=(3, 2))
        c.cloth(u([(-11, 20), (0, 23), (11, 20), (12, 27), (0, 30), (-12, 27)]), CREAM)
        for x in (-7, -3, 1, 5):
            c.stroke(c.u(x, 23), c.u(x, 26), c.u(x + 0.5, 28), CREAM["shade"])
        for side in (-1, 1):
            c.stroke(c.u(side * 17, 33), c.u(side * 20, 44), c.u(side * 18, 56), CREAM["shade"])
        c.cloth(u([(11, 34), (15, 33), (13, 36), (13, 39), (16, 41), (11, 42), (9, 38)]), GOLDEN)
    elif who == "yeoun":                                         # cardigan tím, ôm gối mây
        c.cloth(u(torso), LILAC, rim=(3, 2))
        c.cloth(u([(-8, 21), (8, 21), (5, 34), (-5, 34)]), CREAM, smooth=False)
        for side in (-1, 1):
            c.stroke(c.u(side * 8, 22), c.u(side * 6, 30), c.u(side * 4, 38), LILAC["light"], c.res * 2)
        cloud = [(-23, 40), (-18, 32), (-9, 33), (-3, 27), (7, 28), (12, 34), (21, 33), (25, 42), (20, 52), (6, 54),
                 (-8, 53), (-21, 50)]
        c.cloth(u(cloud), WHITE, rim=(2, 3))
        for a, m, b in (((-17, 40), (-14, 35), (-8, 36)), ((3, 34), (8, 32), (11, 37))):
            c.stroke(c.u(*a), c.u(*m), c.u(*b), WHITE["shade"])
        for side in (-1, 1):
            c.cloth(u(oval(side * 21, 42, 7, 9)), LILAC)
            mitten(c, c.u(side * 17, 39), 5 * c.head_at[2])
    elif who == "hwimo":                                         # áo da đen, áo trong xanh ngọc
        c.cloth(u(torso), LEATHER, rim=(3, 2))
        c.cloth(u([(-9, 21), (9, 21), (3, 46), (-3, 46)]), TEAL, smooth=False)
        for side in (-1, 1):
            c.cloth(u([(side * 8, 20), (side * 19, 26), (side * 9, 32), (side * 14, 35), (side * 3, 47)]), LEATHER,
                    smooth=False)
            c.stroke(c.u(side * 19, 34), c.u(side * 22, 44), c.u(side * 20, 58), LEATHER["light"])
        c.stroke(c.u(2, 46), c.u(2, 52), c.u(2, 60), "#c8ccdc", c.res)
        c.stroke(c.u(-6, 22), c.u(0, 31), c.u(6, 22), "#e8ecff", 1)
    elif who == "dodam":                                         # áo nỉ hồng có mũ, cầm bánh cá
        c.cloth(u([(-24, 24), (-10, 18), (10, 18), (24, 24), (20, 36), (-20, 36)]), PINK)
        c.cloth(u(torso), PINK, rim=(3, 2))
        for side in (-1, 1):
            c.stroke(c.u(side * 5, 24), c.u(side * 7, 30), c.u(side * 6, 36), "#fff4f0", c.res * 1.4)
            c.paint([oval(*c.u(side * 6, 37), 1.6, 1.8)], "#fff4f0", PINK["line"])
    else:                                                        # áo sân khấu viền vàng
        c.cloth(u(torso), PLUM, rim=(3, 2))
        c.cloth(u([(-8, 21), (8, 21), (0, 44)]), WHITE, smooth=False)
        for side in (-1, 1):
            c.cloth(u([(side * 8, 21), (side * 17, 27), (side * 7, 33), (side * 10, 36), (side * 0.5, 46)]), PLUM,
                    smooth=False)
            c.stroke(c.u(side * 8, 21), c.u(side * 10, 34), c.u(side * 0.5, 46), GOLDEN["base"], c.res)
            c.cloth(u(oval(side * 22, 29, 8, 4.5)), GOLDEN)
            for x in (18, 21, 24):
                c.stroke(c.u(side * x, 32), c.u(side * x, 34), c.u(side * x, 36), GOLDEN["base"])
        c.cloth(u([(-7, 22), (0, 25), (7, 22), (6, 28), (0, 26), (-6, 28)]), RED, smooth=False)


def bust_front(c):
    """Phần nằm trước đầu: dáng tay riêng của từng người."""
    s = c.head_at[2]
    if c.who == "seoju":                                         # xoè tay chào
        c.cloth(c.us(capsule((-30, 58), (-27, 39), 7)), CREAM)
        c.cloth(c.us(capsule((-28, 41), (-26, 36), 6.4)), CREAM)
        mitten(c, c.u(-24.5, 28), 8 * s, thumb=(c.u(-20, 31), c.u(-14.5, 25)),
               fingers=((c.u(-29, 27), c.u(-31.5, 18)), (c.u(-25, 24), c.u(-25.5, 13)), (c.u(-20.5, 25), c.u(-19, 16))))
    elif c.who == "hwimo":                                       # tim hai ngón, làm mà ngại
        c.cloth(c.us(capsule((26, 60), (19, 41), 7)), LEATHER)
        mitten(c, c.u(17, 33), 6.4 * s, fingers=((c.u(16, 32), c.u(23, 22)), (c.u(20, 33), c.u(14, 23))))
        heart(c, *c.u(20, 15), 5.4 * s)
    elif c.who == "dodam":                                       # hai tay ôm bánh cá
        fish_bun(c, *c.u(-2, 33.5), 1.1 * s)
        for side in (-1, 1):
            c.cloth(c.us(capsule((side * 28, 50), (side * 21, 39), 6.5)), PINK)
            mitten(c, c.u(side * 17.5, 36.5), 5.6 * s)
        for a, m, b in (((-6, 24), (-9, 21), (-6, 18)), ((2, 24), (5, 21), (2, 18))):    # hơi nóng
            c.stroke(c.u(a[0] - 16, a[1] + 2), c.u(m[0] - 16, m[1] + 2), c.u(b[0] - 16, b[1] + 2), "#ffffff", c.res)
    elif c.who == "raon":                                        # chữ V sát má
        c.cloth(c.us(capsule((30, 56), (27, 38), 7)), PLUM)
        c.paint([c.us(capsule((21, 33), (31, 35), 3.2))], GOLDEN["base"], GOLDEN["line"], GOLDEN["shade"],
                smooth=False)
        mitten(c, c.u(25, 28), 6.8 * s, fingers=((c.u(23, 26), c.u(19.5, 13)), (c.u(28, 26), c.u(32, 14))),
               thumb=(c.u(20, 30), c.u(26, 31)))


# ---------- cả người (pob) ----------
def shoe(c, x, y, p, flip=1):
    c.cloth([(x - 4, y - 2), (x + 3, y - 2), (x + 5 if flip > 0 else x + 3, y + 1), (x + 5, y + 3, 1),
             (x - 4, y + 3, 1)], p, rim=(1, 1))


def leg(c, pts, p):
    c.cloth(pts, p, smooth=False)


def body_full(c):
    who = c.who
    skin = SKIN[who]
    c.paint([[(37, 56), (43, 56), (43, 62), (37, 62)]], skin["shade"], skin["line"], smooth=False)
    torso = [(34, 60), (46, 60), (52, 65), (54, 83, 1), (26, 83, 1), (28, 65)]
    if who == "seoju":                                           # bộ vest sân khấu xanh đêm, viền vàng
        for x in (31.5, 41.5):
            leg(c, [(x, 81), (x + 7, 81), (x + 7, 97), (x, 97)], NAVY)
        shoe(c, 34, 99, LEATHER)
        shoe(c, 46, 99, LEATHER)
        c.cloth([(34, 60), (46, 60), (53, 66), (56, 87, 1), (43, 85), (40, 79, 1), (37, 85), (24, 87, 1), (27, 66)],
                NAVY, rim=(2, 2))
        c.cloth([(36, 60), (44, 60), (40, 74)], WHITE, smooth=False)
        for side in (-1, 1):
            c.stroke((40 + side * 5, 60), (40 + side * 4.5, 69), (40, 76), GOLDEN["base"], c.k)
            c.stroke((40 + side * 15, 86), (40 + side * 9, 85), (40 + side * 4, 84), GOLDEN["base"], c.k)
        c.cloth([(46, 66), (49, 65), (48, 68), (48, 71), (50, 73), (46, 73), (44.5, 70)], GOLDEN)
    elif who == "yeoun":                                         # áo sân khấu trắng, nơ tím dài
        for x in (32, 41.5):
            leg(c, [(x, 81), (x + 7, 81), (x + 6, 98), (x + 1, 98)], WHITE)
        shoe(c, 34.5, 100, LILAC)
        shoe(c, 45.5, 100, LILAC)
        c.cloth(torso, WHITE, rim=(2, 2))
        for y in (71, 75, 79):                                   # bèo áo
            c.stroke((35, y), (40, y + 3), (45, y), WHITE["shade"], c.k)
        c.cloth([(32, 62), (39, 63), (40, 66), (33, 69)], LILAC, smooth=False)
        c.cloth([(48, 62), (41, 63), (40, 66), (47, 69)], LILAC, smooth=False)
        c.cloth([(39, 65), (37, 79), (40, 77), (43, 79), (41, 65)], LILAC, smooth=False)
        c.cloth(oval(40, 64.5, 2, 2), LILAC)
    elif who == "hwimo":                                         # đồ nhảy: áo khoác lửng xanh ngọc, quần rộng
        leg(c, [(30, 78), (40, 80), (37, 98), (27, 98)], LEATHER)
        leg(c, [(40, 80), (50, 78), (63, 93), (56, 99), (43, 89)], LEATHER)
        shoe(c, 31, 99, WHITE)
        shoe(c, 61, 97, WHITE)
        c.cloth([(33, 70), (47, 70), (48, 81), (32, 81)], LEATHER, smooth=False)
        c.cloth([(34, 60), (46, 60), (53, 65), (52, 74), (28, 74), (27, 65)], TEAL, rim=(2, 2))
        c.cloth([(36, 60), (44, 60), (42, 73), (38, 73)], WHITE, smooth=False)
        c.stroke((33, 76), (40, 78), (47, 76), "#c8ccdc", c.k)
        c.stroke((28, 72), (40, 74), (52, 72), "#ffffff", c.k)
        c.paint([[(36, 58.5), (44, 58.5), (44, 61), (36, 61)]], LEATHER["base"], LEATHER["line"], smooth=False)
    elif who == "dodam":                                         # đầu bếp: áo trắng, khăn hồng
        for x in (31.5, 41.5):
            leg(c, [(x, 81), (x + 7, 81), (x + 7, 97), (x, 97)], PINK)
        shoe(c, 34, 99, CREAM)
        shoe(c, 46, 99, CREAM)
        c.cloth([(33, 60), (47, 60), (54, 65), (55, 85, 1), (25, 85, 1), (26, 65)], WHITE, rim=(2, 2))
        c.cloth([(33, 60), (47, 60), (43, 66), (41, 70), (40, 67), (39, 70), (37, 66)], PINK, smooth=False)
        for y in (72, 78):
            for x in (36, 44):
                c.paint([oval(x, y, 1.3, 1.3)], PINK["base"], PINK["line"])
    else:                                                        # áo bóng chày bạc hà, quần đỏ, đang nhảy
        mint = pal("#8fe8c8", "#5cc4a4", "#22705c", "#d0fff0")
        leg(c, [(31, 79), (40, 79), (36, 87), (28, 90), (25, 85), (32, 83)], RED)
        leg(c, [(40, 79), (49, 79), (48, 83), (55, 85), (52, 90), (44, 87)], RED)
        shoe(c, 26, 89, WHITE, -1)
        shoe(c, 54, 89, WHITE)
        c.cloth([(34, 60), (46, 60), (52, 65), (53, 80), (27, 80), (28, 65)], mint, rim=(2, 2))
        c.cloth([(36, 60), (44, 60), (43, 80), (37, 80)], WHITE, smooth=False)
        c.stroke((27.5, 77), (40, 79), (52.5, 77), "#ff8a4c", c.k * 2)
        c.stroke((32, 62), (31, 68), (31, 74), "#ffffff", c.k)
        c.stroke((48, 62), (49, 68), (49, 74), "#ffffff", c.k)
        c.stroke((33, 58), (40, 68), (47, 58), "#ff8a4c", c.k * 2)     # tai nghe đeo cổ
        for side in (-1, 1):
            c.cloth(oval(40 + side * 8, 61, 3.6, 4.6), pal("#ff8a4c", "#d85c28", "#7c2c14", "#ffc49c"))
            c.paint([oval(40 + side * 8, 61, 1.3, 2)], "#fff2b8")


def pose_full(c):
    """Tay và đồ cầm của bản pob, vẽ sau đầu."""
    who = c.who
    if who == "seoju":                                           # hai tay ôm trái tim
        for side in (-1, 1):
            c.cloth(capsule((40 + side * 13, 66), (40 + side * 10, 75), 3.8), NAVY)
        heart(c, 40, 74, 9.5)
        for side in (-1, 1):
            mitten(c, (40 + side * 9.5, 76.5), 4.4)
    elif who == "yeoun":                                         # hai tay cầm mic, nhắm mắt hát
        for side in (-1, 1):
            c.cloth(capsule((40 + side * 13, 65), (40 + side * 8, 72), 3.8, 3.4), WHITE)
        c.paint([capsule((41, 77), (38, 66), 2.2)], "#6a5a98", "#342a58", smooth=False)
        c.paint([oval(37, 63, 4.4, 4.4)], "#d8d4f0", "#584c88", "#a49cd0", (1.5, 2),
                lights=[(oval(35.5, 61.5, 1.4, 1.4), "#ffffff")])
        c.stroke((34, 65), (37, 66.5), (41, 64), "#ffcf4a", c.k)
        mitten(c, (36.5, 72), 4)
        mitten(c, (43.5, 73.5), 4)
        for x, y in ((67, 58), (10, 68)):                        # nốt nhạc
            c.paint([oval(x, y + 6, 2.6, 2)], "#7a52c0", "#4a2c80")
            c.paint([[(x + 1.5, y - 3), (x + 2.8, y - 3), (x + 2.8, y + 6), (x + 1.5, y + 6)]], "#4a2c80", smooth=False)
            c.stroke((x + 2.5, y - 3), (x + 6, y - 2), (x + 5.5, y + 1.5), "#4a2c80", c.k * 1.4)
    elif who == "hwimo":                                         # dáng nhảy: một tay chỉ lên, một tay chống hông
        c.cloth(capsule((51, 65), (62, 55), 4, 3.6), TEAL)
        mitten(c, (65, 52), 4.4, fingers=(((65, 51), (68.5, 43)),))
        c.cloth(capsule((29, 65), (19, 72), 4, 3.8), TEAL)
        c.cloth(capsule((19, 72), (28, 78), 3.6, 3.4), TEAL)
        mitten(c, (30, 79), 4)
    elif who == "dodam":                                         # mũ đầu bếp và khay bánh kem
        hat = [(-20, -36), (-26, -43), (-22, -50), (-12, -50), (-6, -55), (6, -55), (12, -50), (22, -50),
               (26, -43), (20, -36)]
        c.cloth(c.us(hat), WHITE, rim=(2, 2))
        c.cloth(c.us([(-20, -40), (20, -40), (19, -31), (-19, -31)]), WHITE, smooth=False)
        c.stroke(c.u(-19, -33), c.u(0, -34), c.u(19, -33), PINK["base"], c.res * 3)
        for side in (-1, 1):
            c.cloth(capsule((40 + side * 13, 66), (40 + side * 13, 77), 4, 3.6), WHITE)
        c.paint([[(27, 80), (53, 80), (51, 83), (29, 83)]], "#c8ccf0", "#6a70a8", smooth=False)
        c.cloth([(30, 70), (50, 70), (50, 80), (30, 80)], pal("#ffd9a8", "#eeb478", "#a86a34", "#fff0d8"),
                smooth=False)
        c.cloth([(30, 70), (50, 70), (50, 73), (46, 75), (43, 73), (40, 76), (36, 73), (33, 75), (30, 73)], PINK,
                smooth=False)
        for x in (34, 40, 46):
            c.cloth(oval(x, 68, 2.4, 2.4), RED)
        c.stroke((33, 76), (40, 77), (47, 76), PINK["base"], c.k)
        for side in (-1, 1):
            mitten(c, (40 + side * 13, 80), 4.6)
    else:                                                        # hai tay giơ cao, nhảy cẫng
        mint = pal("#8fe8c8", "#5cc4a4", "#22705c", "#d0fff0")
        for side in (-1, 1):
            c.cloth(capsule((40 + side * 11, 65), (40 + side * 24, 59), 4.2, 3.8), mint)
            mitten(c, (40 + side * 27.5, 55), 4.8,
                   fingers=(((40 + side * 26.5, 53), (40 + side * 24.5, 44)),
                            ((40 + side * 29.5, 53), (40 + side * 33, 45))))


# ---------- nền ----------
def moon(d, x, y, r, color, bg, k):
    d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=rgb(color))
    d.ellipse([(x - r * 0.25) * k, (y - r * 1.25) * k, (x + r * 1.6) * k, (y + r * 0.6) * k], fill=rgb(bg))


def puff(d, x, y, s, color, k):
    for dx, dy, r in ((-4, 1, 3), (0, -1, 4.2), (4.5, 1, 3)):
        d.ellipse([(x + (dx - r) * s) * k, (y + (dy - r) * s) * k, (x + (dx + r) * s) * k, (y + (dy + r) * s) * k],
                  fill=rgb(color))
    d.rectangle([(x - 4 * s) * k, (y + 1 * s) * k, (x + 4.5 * s) * k, (y + 4 * s) * k], fill=rgb(color))


def poly(d, pts, color, k):
    d.polygon([(p[0] * k, p[1] * k) for p in pts], fill=rgb(color))


GRADIENT = {("seoju", "std"): ("#b9c8f4", "#e6d9f7"), ("seoju", "pob"): ("#232a62", "#7280c8"),
            ("yeoun", "std"): ("#d9c8f6", "#ffe3ec"), ("yeoun", "pob"): ("#4c2f80", "#e494c4"),
            ("hwimo", "std"): ("#a8e4e0", "#dcf4ee"), ("hwimo", "pob"): ("#0c3c52", "#34b0ac"),
            ("dodam", "std"): ("#ffd3dd", "#fff0da"), ("dodam", "pob"): ("#c4486e", "#ffc47c"),
            ("raon", "std"): ("#ffd49a", "#ff9aa8"), ("raon", "pob"): ("#8c2040", "#ff9a48")}


def background(who, ver, k):
    w, h = round(W * k), round(H * k)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    top, bottom = GRADIENT[(who, ver)]
    steps = 12 if k <= 1 else 28
    for y in range(h):
        d.line([(0, y), (w, y)], fill=mix(top, bottom, round(y / h * steps) / steps))
    holo = Image.new("RGBA", (w, h))                             # dải ánh cầu vồng chéo
    hd = ImageDraw.Draw(holo)
    strong = 1.0 if ver == "std" else 1.25
    for x0, width, col, a in ((-10, 9, "#8ff0e4", 52), (6, 4, "#ffffff", 70), (44, 12, "#ffc4ee", 46),
                              (62, 5, "#fff3b0", 60), (86, 8, "#9fd4ff", 50)):
        hd.polygon([(x0 * k, 0), ((x0 + width) * k, 0), ((x0 + width - 44) * k, h), ((x0 - 44) * k, h)],
                   fill=rgb(col)[:3] + (int(a * strong),))
    img.alpha_composite(holo)
    d = ImageDraw.Draw(img)
    rng = random.Random(MEMBERS.index(who) * 7 + (3 if ver == "std" else 5))
    if ver == "pob":                                             # đèn sân khấu, quầng sáng, giấy vàng
        light = Image.new("RGBA", (w, h))
        ld = ImageDraw.Draw(light)
        for x0, x1 in ((-14, 10), (30, 50), (70, 94)):
            ld.polygon([(40 * k, -20 * k), (x0 * k, h), (x1 * k, h)], fill=(255, 244, 200, 34))
        for r, a in ((38, 26), (31, 34), (24, 40)):
            ld.ellipse([(40 - r) * k, (44 - r) * k, (40 + r) * k, (44 + r) * k], fill=(255, 238, 190, a))
        img.alpha_composite(light)
        d = ImageDraw.Draw(img)
        for _ in range(34):
            x, y, s = rng.randrange(8, 72), rng.randrange(8, 104), rng.choice((1.0, 1.4, 1.9))
            poly(d, [(x, y - s), (x + s * 0.8, y), (x, y + s), (x - s * 0.8, y)],
                 rng.choice(("#ffd66b", "#ffe9a0", "#ffd66b", "#ffffff")), k)
    if who == "seoju":
        for x, y, r in ((13, 17, 6), (68, 40, 4), (10, 66, 3.5), (69, 86, 5)):
            moon(d, x, y, r, "#fff4b8" if ver == "std" else "#ffd66b", mix(top, bottom, y / H), k)
    elif who == "yeoun":
        for x, y, s in ((13, 18, 1.1), (66, 36, 0.8), (11, 62, 0.8), (68, 80, 1.0)):
            puff(d, x, y, s, "#ffffff" if ver == "std" else "#e8d4ff", k)
        if ver == "std":                                         # chữ z ngủ
            x, y, s = 67, 8, 2.6
            for a, b in (((x, y), (x + 2 * s, y)), ((x + 2 * s, y), (x, y + 2 * s)), ((x, y + 2 * s), (x + 2 * s, y + 2 * s))):
                d.line([(a[0] * k, a[1] * k), (b[0] * k, b[1] * k)], fill=rgb("#7c5cb8"), width=max(1, round(k)))
    elif who == "hwimo":
        for i in range(-3, 6):
            poly(d, [(i * 20, 0), (i * 20 + 4, 0), (i * 20 - 30, H), (i * 20 - 34, H)],
                 "#c6f0ea" if ver == "std" else "#1c5c70", k)
        for x, y, s in ((13, 16, 1.0), (68, 34, 0.8), (10, 76, 0.9), (69, 88, 1.0)):     # tia sét
            poly(d, [(x + 1 * s, y - 6 * s), (x - 3 * s, y + 1 * s), (x, y + 1 * s), (x - 1 * s, y + 7 * s),
                     (x + 4 * s, y - 1 * s), (x + 1 * s, y - 1 * s)], "#ffffff" if ver == "std" else "#8ff4e4", k)
    elif who == "dodam":
        for x, y, s in ((12, 16, 5), (68, 30, 4), (10, 60, 3.4), (69, 76, 4.6), (16, 92, 3)):
            poly(d, spline(heart_shape(x, y, s)), "#ff9cb4" if ver == "std" else "#ffd0dc", k)
        if ver == "std":
            for x, y in ((66, 12), (12, 38)):                    # bánh quy
                d.ellipse([(x - 4) * k, (y - 4) * k, (x + 4) * k, (y + 4) * k], fill=rgb("#f0b868"))
                for dx, dy in ((-1, -1), (2, 0), (-1, 2)):
                    d.rectangle([(x + dx) * k, (y + dy) * k, (x + dx + 1) * k - 1, (y + dy + 1) * k - 1],
                                fill=rgb("#8a4a24"))
    else:
        for i in range(12):                                      # tia nổ sau đầu
            a = i / 12 * 6.2832 + 0.26
            poly(d, [(40, 50), (40 + 90 * math.cos(a - 0.09), 50 + 90 * math.sin(a - 0.09)),
                     (40 + 90 * math.cos(a + 0.09), 50 + 90 * math.sin(a + 0.09))],
                 "#ffe3a0" if ver == "std" else "#e8603c", k)
        for x, y in ((12, 16), (68, 18), (9, 58), (70, 82)):     # tia lửa
            d.line([((x - 3) * k, (y + 4) * k), (x * k, y * k), ((x - 1) * k, (y + 0.5) * k), ((x + 3) * k, (y - 4) * k)],
                   fill=rgb("#fffdf0"), width=max(1, round(1.4 * k)))
    for _ in range(11 if ver == "std" else 17):
        x, y = rng.randrange(8, 72), rng.randrange(8, 100)
        poly(d, star_shape(x, y, rng.choice((2.0, 2.6, 3.4))), rng.choice(("#ffffff", "#ffffff", "#fff3a8", "#a8fff0")), k)
    for _ in range(26):
        x, y = rng.randrange(6, 74), rng.randrange(6, 104)
        d.rectangle([x * k, y * k, x * k + max(0, k - 1), y * k + max(0, k - 1)], fill=(255, 255, 255, 255))
    return img


# ---------- khung ----------
def sticker(fig, k):
    """Viền đậm, viền trắng kiểu sticker và bóng đổ."""
    a = fig.getchannel("A").point(lambda v: 255 if v else 0)
    inner = grow(a, 1 if k <= 1 else 2)
    outer = grow(inner, 2 if k <= 1 else 3)
    out = Image.new("RGBA", fig.size)
    shadow = Image.new("L", fig.size, 0)
    shadow.paste(outer, (round(1.5 * k), round(2 * k)))
    out.paste(Image.new("RGBA", fig.size, rgb("#3a1c50")[:3] + (84,)), (0, 0), shadow)
    out.paste(Image.new("RGBA", fig.size, rgb("#ffffff")), (0, 0), outer)
    out.paste(Image.new("RGBA", fig.size, rgb(EDGE)), (0, 0), inner)
    out.alpha_composite(fig)
    return out


def holo_at(x, y, k):
    """Màu cầu vồng chạy chéo, chuyển bậc."""
    t = ((x + y * 0.75) / (15 * k)) % len(HOLO)
    i, f = int(t), t - int(t)
    return mix(HOLO[i], HOLO[(i + 1) % len(HOLO)], round(f * 3) / 3)


def holo_rim(img, k, inset, width):
    w, h = img.size
    px = img.load()
    for y in range(h):
        for x in range(w):
            if inset <= min(x, y, w - 1 - x, h - 1 - y) < inset + width:
                px[x, y] = holo_at(x, y, k)


def ring(d, w, h, inset, width, color):
    for i in range(width):
        d.rectangle([inset + i, inset + i, w - 1 - inset - i, h - 1 - inset - i], outline=rgb(color))


def name_tag(img, who, k, fill, rim, low=14):
    w, h = img.size
    d = ImageDraw.Draw(img)
    name = who.upper()
    s = max(1, round(k))
    tw = text_width(name, "b", s)
    x0, y0 = (w - tw) // 2, h - low * s
    d.rounded_rectangle([x0 - 4 * s, y0 - 2 * s, x0 + tw + 4 * s - 1, y0 + 9 * s - 1], radius=4 * s, fill=rgb(fill),
                        outline=rgb(rim), width=s)
    c = Canvas(w, h)
    c.text(x0, y0, name, "#ffffff", "b", None, s)
    img.alpha_composite(c.img)


def frame(img, who, ver, k):
    w, h = img.size
    d = ImageDraw.Draw(img)
    tag = TAG[who]
    u = max(1, round(k))
    if ver == "std":
        ring(d, w, h, 0, 3 * u, "#fffaf2")
        ring(d, w, h, 3 * u, u, tag)
        for cx, cy in ((4, 4), (W - 5, 4), (4, H - 5), (W - 5, H - 5)):
            d.ellipse([(cx - 2.2) * k, (cy - 2.2) * k, (cx + 3.2) * k - 1, (cy + 3.2) * k - 1], fill=rgb(tag),
                      outline=rgb("#fffaf2"))
            d.rectangle([cx * k, cy * k, (cx + 1) * k - 1, (cy + 1) * k - 1], fill=rgb("#ffffff"))
        name_tag(img, who, k, tag, "#fffaf2")
    else:                                                        # viền ánh cầu vồng, chỉ vàng, góc sao vàng
        holo_rim(img, k, 0, 4 * u)
        ring(d, w, h, 4 * u, u, "#b8781c")
        ring(d, w, h, 5 * u, u, GOLD)
        for side_x, side_y in ((0, 0), (1, 0), (0, 1), (1, 1)):
            cx, cy = (W - 8 if side_x else 8), (H - 8 if side_y else 8)
            sx, sy = (-1 if side_x else 1), (-1 if side_y else 1)
            poly(d, [(cx - 6 * sx, cy - 6 * sy), (cx + 7 * sx, cy - 6 * sy), (cx - 6 * sx, cy + 7 * sy)], "#b8781c", k)
            poly(d, [(cx - 6 * sx, cy - 6 * sy), (cx + 5 * sx, cy - 6 * sy), (cx - 6 * sx, cy + 5 * sy)], GOLD, k)
            poly(d, star_shape(cx - 1 * sx, cy - 1 * sy, 5.5), "#b8781c", k)
            poly(d, star_shape(cx - 1 * sx, cy - 1 * sy, 4), "#fff6c8", k)
        # vương miện nhỏ giữa cạnh trên
        crown = [(34, 8), (33, 1.5), (37, 4), (40, 0.5), (43, 4), (47, 1.5), (46, 8)]
        poly(d, crown, "#b8781c", k)
        poly(d, [(35, 7), (34.5, 3.5), (37, 5), (40, 2), (43, 5), (45.5, 3.5), (45, 7)], GOLD, k)
        d.ellipse([39 * k, 4.5 * k, 41 * k, 6.5 * k], fill=rgb("#ff6f8e"))
        name_tag(img, who, k, "#8a5418", GOLD, 10)
    # huy hiệu fandom góc phải dưới (bản pob nằm trên góc vàng)
    bx, by, br = (w - 11 * k, h - 11 * k, 5.5 * k) if ver == "std" else (w - 12 * k, h - 12 * k, 5.5 * k)
    d.ellipse([bx - br, by - br, bx + br, by + br], fill=rgb(tag if ver == "std" else "#8a5418"),
              outline=rgb("#fffaf2" if ver == "std" else GOLD), width=u)
    fermata(img, round(bx), round(by), round(8 * k), "#fffaf2")
    d.rectangle([0, 0, w - 1, h - 1], outline=rgb(LINE))
    corners(img)


def corners(img):
    w, h = img.size
    for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        img.putpixel((cx, cy), (0, 0, 0, 0))


# ---------- một card ----------
STD_HEAD = {"seoju": (41, 55, 0.95, -4), "yeoun": (37.5, 55, 0.94, 8), "hwimo": (40, 55.5, 0.95, -6),
            "dodam": (38, 55, 0.94, 5), "raon": (40.5, 55.5, 0.93, -6)}
POB_HEAD = {"seoju": (40, 48, 0.76, -5), "yeoun": (40, 46.5, 0.76, 8), "hwimo": (39, 47, 0.76, -8),
            "dodam": (40, 51, 0.70, 5), "raon": (40, 48, 0.75, -5)}
POB_UP = 3                                 # nhấc cả người lên cho bảng tên không che chân


def figure(who, ver, k):
    c = Fig(who, ver, k)
    c.head(*(STD_HEAD if ver == "std" else POB_HEAD)[who])
    hair_back(c)
    if ver == "std":
        bust(c)
        draw_head(c)
        bust_front(c)
    else:
        body_full(c)
        draw_head(c)
        pose_full(c)
        moved = Image.new("RGBA", c.img.size)
        moved.paste(c.img, (0, -round(POB_UP * k)))
        return moved
    return c.img


def card(name, ver, k=LARGE):
    """Một mặt trước; k = 2 cho cỡ lớn, 1 cho cỡ nhỏ."""
    img = background(name, ver, k)
    if ver == "pob":                                             # bóng dưới chân
        ImageDraw.Draw(img).ellipse([22 * k, 94 * k, 58 * k, 102 * k], fill=rgb(mix(GRADIENT[(name, ver)][1], EDGE, 0.45)))
    img.alpha_composite(sticker(figure(name, ver, k), k))
    frame(img, name, ver, k)
    return img


# ---------- dấu của fandom ----------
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


# ---------- mặt sau, ô trống, lớp bọc ----------
def back(k=LARGE):
    w, h = round(W * k), round(H * k)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    steps = 12 if k <= 1 else 28
    for y in range(h):
        d.line([(0, y), (w, y)], fill=mix("#3d3278", "#8a6cc0", round(y / h * steps) / steps))
    # hoạ tiết nhỏ: mỗi thành viên một thứ (trăng, mây, sét, tim, sao)
    for row in range(9):
        for col in range(5):
            x, y = 10 + col * 16 + (row % 2) * 8, 10 + row * 12
            if x > 72 or (22 < x < 58 and 36 < y < 76):
                continue
            kind = (col + row * 2) % 5
            c = "#a894e0"
            if kind == 0:
                moon(d, x, y, 2.6, c, mix("#3d3278", "#8a6cc0", y / H), k)
            elif kind == 1:
                puff(d, x, y, 0.45, c, k)
            elif kind == 2:
                poly(d, [(x + 0.8, y - 3.4), (x - 1.8, y + 0.6), (x, y + 0.6), (x - 0.8, y + 3.6), (x + 2.2, y - 0.6),
                         (x + 0.4, y - 0.6)], c, k)
            elif kind == 3:
                poly(d, spline(heart_shape(x, y, 2.6)), c, k)
            else:
                poly(d, star_shape(x, y, 3), c, k)
    d.ellipse([20 * k, 36 * k, 60 * k, 76 * k], fill=rgb("#fffaf2"), outline=rgb(LINE))
    d.ellipse([23 * k, 39 * k, 57 * k, 73 * k], fill=rgb("#4c3c88"))
    fermata(img, w // 2, h // 2, round(26 * k), GOLD)
    for x, y, s in ((27, 33, 3.5), (55, 80, 4.2), (60, 37, 2.4)):
        poly(d, star_shape(x, y, s), "#fff3a8", k)
    u = max(1, round(k))
    ring(d, w, h, 0, 3 * u, "#fffaf2")
    holo_rim(img, k, 3 * u, u)
    d.rectangle([0, 0, w - 1, h - 1], outline=rgb(LINE))
    corners(img)
    return img


def empty_slot(k=LARGE):
    """Ô trống trong binder: viền đứt, bóng một đầu chibi và dấu hỏi."""
    w, h = round(W * k), round(H * k)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    d.rectangle([2, 2, w - 3, h - 3], fill=(255, 255, 255, 96))
    u = max(1, round(k))
    col = rgb("#8d7cb8")
    dash = 5 * u
    for x in range(3 * u, w - 3 * u, dash * 2):
        n = min(dash, w - 3 * u - x)
        d.rectangle([x, u, x + n - 1, 2 * u - 1], fill=col)
        d.rectangle([x, h - 2 * u, x + n - 1, h - u - 1], fill=col)
    for y in range(3 * u, h - 3 * u, dash * 2):
        n = min(dash, h - 3 * u - y)
        d.rectangle([u, y, 2 * u - 1, y + n - 1], fill=col)
        d.rectangle([w - 2 * u, y, w - u - 1, y + n - 1], fill=col)
    hair = [(40, 21), (44, 17, 1), (46, 21), (55, 23), (62, 29), (66, 39), (66, 50), (69, 58, 1), (62, 57), (60, 62, 1),
            (55, 57), (25, 57), (20, 62, 1), (18, 57), (11, 58, 1), (14, 50), (14, 39), (18, 29), (25, 23), (34, 21)]
    face = [(22, 45), (28, 42), (31, 46, 1), (37, 39), (41, 44, 1), (48, 37), (52, 43, 1), (58, 45), (58, 52),
            (54, 59), (47, 63), (40, 64), (33, 63), (26, 59), (22, 52)]
    body = [(33, 63), (47, 63), (56, 69), (60, 82), (59, 87, 1), (21, 87, 1), (20, 82), (24, 69)]
    for shape, col2 in ((body, "#cdc0ec"), (hair, "#c2b2e9"), (face, "#ded5f7")):
        poly(d, spline(shape), col2, k)
    c = Canvas(w, h)
    c.text((w - text_width("?", "b", 2 * u)) // 2, round(45 * k), "?", "#8d7cb8", "b", None, 2 * u)
    img.alpha_composite(c.img)
    fermata(img, w // 2, round(98 * k), round(14 * k), "#a996d8")
    return img


def sleeve(k=LARGE):
    """Lớp bọc mỏng đặt lên card: viền xanh nhạt, vệt bóng, tim nhỏ; to hơn card mỗi bên 2k điểm."""
    m = round(2 * k)
    w, h = round(W * k) + 2 * m, round(H * k) + 2 * m
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for a, b in ((10, 18), (24, 27)):
        d.polygon([(a * k, h - 1), (b * k, h - 1), (w - 1, b * k), (w - 1, a * k)], fill=(255, 255, 255, 34))
    u = max(1, round(k))
    ring(d, w, h, 0, 1, (150, 200, 240, 220))
    ring(d, w, h, 1, m - 1, (225, 244, 255, 110))
    d.line([(1, 0), (w - 2, 0)], fill=(0, 0, 0, 0))                       # miệng bao hở phía trên
    d.line([(2, m + u), (w - 3, m + u)], fill=(225, 244, 255, 190), width=u)
    for x, y, s in ((66, 20, 3.0), (70, 26, 1.8), (13, 80, 2.0)):
        poly(d, star_shape(x, y, s), (255, 255, 255, 200), k)
    return img


def toploader(k=LARGE):
    """Vỏ cứng: viền dày, góc bo, khuyết ngón tay ở trên, trang trí deco; to hơn card mỗi bên 6k điểm."""
    m = round(6 * k)
    w, h = round(W * k) + 2 * m, round(H * k) + 2 * m
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = round(6 * k)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=r, outline=(74, 110, 160, 255))
    for i in range(1, m - 1):
        d.rounded_rectangle([i, i, w - 1 - i, h - 1 - i], radius=max(1, r - i), outline=(196, 228, 255, 185))
    ring(d, w, h, m - 1, 1, (255, 255, 255, 235))
    n = round(10 * k)
    d.pieslice([w // 2 - n, -n, w // 2 + n, m], 0, 180, fill=(0, 0, 0, 0))
    d.arc([w // 2 - n, -n, w // 2 + n, m], 0, 180, fill=(74, 110, 160, 255))
    d.polygon([(w * 0.62, m), (w * 0.74, m), (m, h * 0.62), (m, h * 0.52)], fill=(255, 255, 255, 36))
    # sticker tự dán trên vỏ: tim, sao, trăng ở viền
    for x, y, s, color in ((5, 5, 5, "#ff7894"), (W + 7, H + 6, 4.6, GOLD), (W + 6, 24, 3.2, "#8fe0d8"),
                           (7, H - 8, 3.4, "#c2a2ff")):
        pts = spline(heart_shape(x, y, s)) if color == "#ff7894" else star_shape(x, y, s)
        poly(d, [(px, py) for px, py in pts], color, k)
        d.line([(px * k, py * k) for px, py in pts] + [(pts[0][0] * k, pts[0][1] * k)], fill=(255, 255, 255, 255),
               width=max(1, round(k)))
    return img


def sheet(k):
    """Năm thành viên x hai bản, mặt sau, ô trống; sáu khung một hàng."""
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
    m1, m2 = round(2 * k), round(6 * k)
    frames = {"sleeve": [0, 0, a.width, a.height], "toploader": [a.width, 0, b.width, b.height]}
    return out, frames, {"sleeve": [-m1, -m1], "toploader": [-m2, -m2]}


# ---------- đầu chibi ló ra (khung STAGE CLEAR) ----------
PEEK = {"seoju": (("gentle", "gentle"), "smile"), "yeoun": (("gentle", "gentle"), "soft"),
        "hwimo": (("cool", None), "smirk"), "dodam": (("open", "open"), "smile"), "raon": (("open", "happy"), "fang")}


def peek(who, closed=False):
    """Đúng khuôn mặt trên card, thu nhỏ, viền sticker; closed: nhắm mắt chờ đợt sau."""
    c = Fig(who, "std", 1)
    c.head(40, 50, 0.66)
    c.look = (("rest", None if who == "hwimo" else "rest"), "soft") if closed else PEEK[who]
    hair_back(c)
    draw_head(c)
    img = sticker(c.img, 1)
    return img.crop(img.getbbox())


# ---------- đầu tí hon cho đồ trong phòng và trong tiệm ----------
# h tóc, l tóc sáng, d tóc tối, s da, e mắt, b má, m miệng
MINI = {
    "seoju": ["....hhhhhh....",
              "..hhhhhhhllh..",
              ".hhllllhhshhh.",
              ".hhhhhhhhshhh.",
              ".hhhhhhhssshh.",
              ".hhhhsssssshh.",
              ".hhhssssssshh.",
              ".hseesssseesh.",
              ".hseesssseesh.",
              "h.sbbsmmsbbs.h",
              "...ssssssss..."],
    "yeoun": ["....hhhhhh....",
              "..hhllllllhh..",
              ".hhhhhhhhhhhh.",
              "hhhhhhsshhhhhh",
              ".hhhhssssshhh.",
              "hhhsssssssshhh",
              ".hssssssssssh.",
              "hhsddssssddshh",
              ".hseesssseesh.",
              "h.sbbsmmsbbs.h",
              "...ssssssss..."],
    "hwimo": ["....hhhhhh....",
              "..hhhhhlllhh..",
              ".hhhhhhhhhhhh.",
              ".hhhhhhhhhhhh.",
              ".hhhsshhhhhhh.",
              ".hhsssshhhhhh.",
              ".hsssssshhhhh.",
              ".hsddssssshhh.",
              ".sseessssshhh.",
              "..sbbssmmsh.h.",
              "...ssssssss..."],
    "dodam": ["...hh.hh.hh...",
              "..hhhhlhhhhh..",
              ".hllhhhhhllhh.",
              "hhhhhhhhhhhhhh",
              ".hhhhhhhhhhhh.",
              "hhhsshhsshhshh",
              ".hssssssssssh.",
              "hseesssssseesh",
              ".seesssssseesh",
              ".sbbssmmssbbs.",
              "..ssssssssss.."],
    "raon": [".......h......",
             "..h..hhh..h...",
             ".hhhhhllhhhhh.",
             "..hhlhhhhhhhhh",
             "hhhhhhhhhhhhh.",
             ".hhshhshhshhhh",
             ".hsssssssssshh",
             ".hseessssdddsh",
             ".hseesssssssh.",
             "..sbbmmmmsbbs.",
             "...ssmmmmss..."],
}


def mini(who):
    """Đầu chibi 14 x 11 của một thành viên (chưa viền)."""
    hair, skin = HAIR[who], SKIN[who]
    key = dict(h=hair["base"], l=hair["light"], d=EDGE, s=skin["base"], e=EYE[who]["K"], b="#ffaca8", m="#b4505a")
    img = Image.new("RGBA", (14, 11))
    for y, row in enumerate(MINI[who]):
        for x, ch in enumerate(row):
            if ch != ".":
                img.putpixel((x, y), rgb(key[ch]))
    return img


OUTFIT = {"seoju": "#fbf0dc", "yeoun": "#b9a2ea", "hwimo": "#33303f", "dodam": "#ff9cb4", "raon": "#453458"}
