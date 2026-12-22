"""Màn a: phòng ngủ ban đêm, hai phong cách."""
import random

from chars import PLAYER, place
from hud import hud, phone_button, bang
from pixel import Canvas, dark, light, mix, rgb

W, H = 130, 282

COZY = dict(
    name="cozy", line="#4a2c44", r=4,
    void="#3a2740", wall="#f6cdb9", wall2="#eebcab", trim="#fbe6d4",
    floor="#d9a178", floor2="#cf956d", seam="#b87f5e",
    wood="#b9744f", wood2="#9a5a42", woodtop="#d99a68",
    bed="#c3a9ee", bed2="#a98bdc", sheet="#fff3e4",
    rug="#f4a9b4", rug2="#fbd3cf", box="#d8ac78", box2="#bd8d5e",
    sky="#4a4684", sky2="#6a5a9e", screen="#8fd3e8",
    accent="#ff8fa3", accent2="#ffd66b", accent3="#8fd1b8", accent4="#9db4f2",
)
NEON = dict(
    name="neon", line="#0b0720", r=1,
    void="#0b0820", wall="#2b2361", wall2="#251e55", trim="#43398a",
    floor="#211a4a", floor2="#1d1742", seam="#342b6e",
    wood="#3c3170", wood2="#2b2256", woodtop="#544596",
    bed="#5a2f8e", bed2="#46237a", sheet="#b9b2ee",
    rug="#19133c", rug2="#2a1f5e", box="#6a5590", box2="#524076",
    sky="#120f36", sky2="#2a1c5c", screen="#6ff3ff",
    accent="#ff4fc3", accent2="#ffe27a", accent3="#4ff5d2", accent4="#7c8cff",
)


def wall_and_floor(c, t):
    neon = t["name"] == "neon"
    c.rect(0, 0, W, 112, t["wall"])
    if not neon:                                        # giấy dán tường chấm bi
        for y in range(46, 104, 10):
            for x in range(4 + (y // 10 % 2) * 5, W, 10):
                c.rect(x, y, 2, 2, t["wall2"])
        c.rect(0, 0, W, 4, t["void"])
    else:
        for x in range(8, W, 16):
            c.rect(x, 0, 1, 108, t["wall2"])
    c.rect(0, 108, W, 4, t["trim"])
    c.rect(0, 112, W, 1, t["line"])
    c.rect(0, 113, W, H - 113, t["floor"])
    rnd = random.Random(7)
    if not neon:                                        # sàn gỗ ván dọc
        for i, x in enumerate(range(0, W, 13)):
            if i % 2:
                c.rect(x, 113, 13, H - 113, t["floor2"])
            c.rect(x, 113, 1, H - 113, t["seam"])
            y = 130 + rnd.randrange(30)
            while y < H:
                c.rect(x + 1, y, 12, 1, t["seam"])
                y += 40 + rnd.randrange(20)
    else:                                               # sàn ô 16px
        for j, y in enumerate(range(113, H, 16)):
            for i, x in enumerate(range(1, W, 16)):
                if (i + j) % 2:
                    c.rect(x, y, 16, 16, t["floor2"])
                c.rect(x, y, 16, 1, t["seam"])
                c.rect(x, y, 1, 16, t["seam"])
    c.blend(0, 113, W, 4, t["line"], 0.25)
    if neon:
        c.rect(0, 111, W, 1, "#aab4ff")                  # LED chân tường, nằm sau đồ đạc


def window(c, t, x, y):
    c.box(x, y, 40, 40, t["trim"], t["line"], t["r"])
    c.rect(x + 3, y + 3, 34, 34, t["sky"])
    c.rect(x + 3, y + 22, 34, 15, t["sky2"])
    for sx, sy in ((7, 7), (14, 15), (31, 24), (22, 6), (9, 22), (34, 16)):
        c.rect(x + sx, y + sy, 1, 1, "#fff6d8")
    c.ellipse(x + 23, y + 8, 10, 10, "#ffe9a8")        # trăng khuyết
    c.ellipse(x + 20, y + 6, 10, 10, t["sky"])
    rnd = random.Random(3)
    bx = x + 3
    while bx < x + 37:                                  # nhà cao tầng xa
        bw, bh = 4 + rnd.randrange(4), 5 + rnd.randrange(9)
        bw = min(bw, x + 37 - bx)
        c.rect(bx, y + 37 - bh, bw, bh, dark(t["sky"], 0.45))
        if bw > 3:
            c.rect(bx + 1, y + 37 - bh + 2, 1, 1, t["accent2"])
        bx += bw + 1
    c.rect(x + 19, y + 3, 2, 34, t["trim"])
    c.rect(x - 2, y + 39, 44, 3, t["wood"])
    c.rect(x - 2, y + 41, 44, 1, t["line"])
    if t["name"] == "cozy":                             # rèm vải
        for cx, flip in ((x - 4, False), (x + 34, True)):
            c.rect(cx, y - 2, 10, 24, t["accent"])
            c.rect(cx + (4 if flip else 0), y + 22, 6, 18, t["accent"])
            c.rect(cx + (6 if flip else 2), y, 1, 38, dark(t["accent"], 0.2))
            c.rect(cx + (4 if flip else 0), y + 20, 6, 3, t["accent2"])
        c.rect(x - 7, y - 4, 54, 3, t["wood2"])
    else:                                               # mành sáo
        for k in range(0, 9, 3):
            c.rect(x + 3, y + 3 + k, 34, 1, t["trim"])


def poster(c, t, x, y, w, h, kind):
    """Poster chỉ có mảng màu và hình khối, không mặt người, không chữ."""
    bg = {0: "sky2", 1: "accent", 2: "accent4"}[kind]
    c.box(x, y, w, h, t[bg], t["line"])
    c.rect(x + 1, y + 1, w - 2, 1, light(t[bg], 0.4))
    if kind == 0:                                       # trăng nửa và năm chấm
        c.ellipse(x + 3, y + 5, w - 6, w - 6, t["accent2"])
        c.rect(x + 1, y + 5 + (w - 6) // 2, w - 2, (w - 6) // 2 + 2, t[bg])
        c.rect(x + w // 2 - 1, y + 5 + (w - 6) // 2 - 3, 2, 2, t["line"])
        for i in range(5):
            c.rect(x + 2 + i * ((w - 4) // 5), y + h - 8 + (i % 2), 2, 5, t["sheet"])
    elif kind == 1:                                     # năm bóng sân khấu
        c.poly([(x + 2, y + h - 2), (x + w // 2, y + 2), (x + w - 3, y + h - 2)], t["accent2"])
        for i, hh in enumerate((8, 11, 13, 10, 7)):
            c.rect(x + 2 + i * 3, y + h - 1 - hh, 2, hh, t["line"])
    else:
        c.ellipse(x + 2, y + 3, 9, 9, t["sheet"])
        c.rect(x + 2, y + 14, w - 4, 2, t["accent3"])
        c.rect(x + 2, y + 18, w - 7, 2, t["accent"])


def photo_string(c, t, x0, x1, y):
    c.line(x0, y, (x0 + x1) // 2, y + 4, t["line"])
    c.line((x0 + x1) // 2, y + 4, x1, y, t["line"])
    cols = ["accent", "accent3", "accent4", "accent2"]
    n = 0
    for x in range(x0 + 4, x1 - 6, 11):
        yy = y + 2 + (2 if abs(x - (x0 + x1) / 2) < 18 else 0)
        c.box(x, yy, 7, 9, "#fff8ec", t["line"])
        c.rect(x + 1, yy + 1, 5, 5, t[cols[n % 4]])
        c.rect(x + 2, yy + 3, 2, 3, dark(t[cols[n % 4]], 0.35))
        n += 1


def albums_row(c, t, x, y, w, seed, hmax=12):
    rnd = random.Random(seed)
    cols = ["accent", "accent2", "accent3", "accent4", "sheet", "bed2"]
    cx = x
    while cx < x + w - 3:
        aw = 3 + rnd.randrange(2)
        aw = min(aw, x + w - cx)
        ah = hmax - rnd.randrange(4)
        col = t[cols[rnd.randrange(len(cols))]]
        c.rect(cx, y - ah, aw, ah, col)
        c.rect(cx, y - ah, 1, ah, light(col, 0.35))
        c.rect(cx + aw - 1, y - ah, 1, ah, dark(col, 0.35))
        c.rect(cx + 1, y - ah + 3, max(1, aw - 2), 2, t["line"])
        cx += aw


def wall_shelves(c, t, x, y):
    for k, sy in enumerate((y + 15, y + 33)):
        albums_row(c, t, x + 2, sy, 22 if k == 0 else 30, 11 + k)
        c.rect(x, sy, 34, 3, t["woodtop"])
        c.rect(x, sy + 3, 34, 1, t["line"])
    c.ellipse(x + 26, y + 6, 8, 8, t["accent2"])        # tượng trăng nhỏ
    c.rect(x + 26, y + 11, 8, 4, t["wall"])
    c.rect(x + 29, y + 7, 2, 2, t["line"])
    c.rect(x + 29, y + 11, 2, 4, t["wood2"])


def bed(c, t, x, y):
    r, ln = t["r"], t["line"]
    c.shadow(x + 22, y + 82, 50, 14, 0.3)
    c.box(x, y, 44, 20, t["wood"], ln, r)
    c.rect(x + 4, y + 3, 36, 3, t["woodtop"])
    c.box(x + 1, y + 12, 42, 68, t["sheet"], ln, r)
    c.box(x + 7, y + 16, 30, 14, "#ffffff" if t["name"] == "cozy" else "#d9d4ff", ln, r + 1)
    c.box(x + 1, y + 34, 42, 46, t["bed"], ln, r)
    c.rect(x + 2, y + 35, 40, 6, t["sheet"])
    c.rect(x + 2, y + 41, 40, 2, t["bed2"])
    for j in range(4):                                  # hoạ tiết trăng trên chăn
        for i in range(3):
            px, py = x + 6 + i * 13 + (j % 2) * 4, y + 47 + j * 8
            c.rect(px + 1, py, 3, 1, t["accent2"])
            c.rect(px, py + 1, 5, 2, t["accent2"])
            c.rect(px + 2, py + 2, 1, 1, t["bed2"])
    c.box(x + 1, y + 78, 42, 7, t["wood2"], ln, min(r, 2))
    # gấu bông hình trăng, có mặt ngủ
    px, py = x + 24, y + 22
    c.ellipse(px, py, 15, 15, t["accent2"], ln)
    c.rect(px + 3, py + 6, 3, 1, ln)
    c.rect(px + 9, py + 6, 3, 1, ln)
    c.rect(px + 6, py + 9, 3, 1, ln)
    c.rect(px + 2, py + 8, 2, 1, t["accent"])
    c.rect(px + 11, py + 8, 2, 1, t["accent"])


def desk(c, t, x, y):
    ln = t["line"]
    c.shadow(x + 27, y + 39, 56, 10, 0.3)
    # mặt bàn và thân bàn
    c.box(x, y + 12, 54, 18, t["woodtop"], ln, min(t["r"], 2))
    c.rect(x, y + 29, 54, 6, t["wood"])
    c.rect(x, y + 34, 54, 1, ln)
    c.box(x + 1, y + 34, 5, 11, t["wood2"], ln)
    c.box(x + 37, y + 34, 17, 11, t["wood"], ln)
    c.rect(x + 43, y + 38, 5, 2, t["accent2"])
    # màn hình đang chiếu sân khấu năm người
    mx, my = x + 6, y - 14
    c.rect(mx + 15, my + 26, 6, 5, ln)
    c.rect(mx + 10, my + 30, 16, 2, ln)
    c.box(mx, my, 36, 27, "#2c2540", ln, 1)
    c.rect(mx + 2, my + 2, 32, 22, t["sky2"])
    for k, col in enumerate(("accent", "accent4", "accent3", "accent4", "accent")):
        bx = mx + 4 + k * 6
        c.poly([(bx + 1, my + 2), (bx - 2, my + 19), (bx + 4, my + 19)], mix(t[col], t["sky2"], 0.45))
    for k, hh in enumerate((8, 9, 11, 9, 7)):
        bx = mx + 4 + k * 6
        c.rect(bx, my + 19 - hh, 3, 3, "#fff2e4")
        c.rect(bx - 1, my + 22 - hh, 5, hh - 3, ln)
    c.rect(mx + 2, my + 19, 32, 1, t["screen"])
    c.rect(mx + 4, my + 21, 28, 1, "#ffffff")
    c.rect(mx + 4, my + 21, 11, 1, t["accent"])
    c.rect(mx + 14, my + 20, 2, 3, t["accent"])
    # bàn phím, chuột, ly, đèn
    c.box(x + 14, y + 19, 24, 7, t["sheet"], ln)
    for i in range(x + 16, x + 36, 3):
        c.rect(i, y + 21, 2, 1, t["bed2"])
        c.rect(i + 1, y + 23, 2, 1, t["bed2"])
    c.box(x + 42, y + 20, 5, 6, t["sheet"], ln, 2)
    c.box(x + 2, y + 17, 7, 9, t["accent3"], ln, 1)
    c.rect(x + 9, y + 19, 2, 4, t["accent3"])
    c.rect(x + 3, y + 18, 5, 1, "#6a3f30")
    lx = x + 47
    c.rect(lx + 2, y + 4, 2, 13, ln)
    c.rect(lx - 1, y + 16, 8, 2, ln)
    c.poly([(lx - 3, y + 6), (lx - 1, y - 2), (lx + 4, y - 2), (lx + 6, y + 6)], t["accent2"], ln)


def chair(c, t, x, y):
    ln = t["line"]
    c.shadow(x + 10, y + 25, 24, 8, 0.3)
    c.box(x + 1, y + 6, 18, 12, t["accent"], ln, 3)
    c.box(x + 2, y, 16, 14, dark(t["accent"], 0.18), ln, 4)
    c.rect(x + 5, y + 3, 10, 2, light(t["accent"], 0.25))
    c.rect(x + 8, y + 18, 4, 5, ln)
    c.rect(x + 3, y + 23, 14, 2, ln)
    for wx in (x + 2, x + 9, x + 16):
        c.rect(wx, y + 25, 2, 2, ln)


def cube_shelf(c, t, x, y):
    ln = t["line"]
    c.shadow(x + 15, y + 49, 36, 10, 0.3)
    c.box(x, y, 30, 12, t["woodtop"], ln, 1)
    c.box(x, y + 11, 30, 39, t["wood"], ln)
    for k in range(3):
        yy = y + 14 + k * 12
        c.rect(x + 3, yy, 24, 10, t["wood2"])
        albums_row(c, t, x + 3, yy + 10, 24 if k != 1 else 15, 31 + k, 9)
    c.ellipse(x + 20, y + 28, 7, 7, t["accent4"], ln)    # đĩa trưng bày
    c.rect(x + 23, y + 31, 1, 1, "#ffffff")


def lightstick_stand(c, t, x, y):
    """Lightstick nửa vầng trăng (dấu fermata) dựng trong đế trên nóc kệ."""
    ln = t["line"]
    c.box(x + 3, y + 21, 10, 4, t["sheet"], ln, 1)
    c.box(x + 6, y + 10, 5, 12, "#4a3f70", ln)
    c.rect(x + 7, y + 13, 1, 7, "#8a7cc0")
    c.rect(x + 7, y + 14, 3, 2, t["accent"])
    c.line(x + 11, y + 18, x + 13, y + 23, t["accent3"])  # dây đeo tay
    c.d.pieslice([x + 1, y - 1, x + 15, y + 15], 180, 360, fill=rgb("#fff1b8"), outline=rgb(ln))
    c.rect(x + 7, y + 3, 3, 3, "#9a5ad8")
    c.rect(x + 4, y + 2, 2, 1, "#ffffff")
    c.rect(x + 3, y + 3, 1, 2, "#ffffff")
    c.box(x + 2, y + 7, 13, 4, "#c99bff", ln)
    for sx, sy in ((-4, 2), (19, -1), (20, 12)):          # lấp lánh cho biết là đang sáng
        c.rect(x + sx, y + sy - 2, 1, 5, "#fff6d0")
        c.rect(x + sx - 2, y + sy, 5, 1, "#fff6d0")


def parcel(c, t, x, y, w, h, top, tape, label=True):
    ln = t["line"]
    c.box(x, y, w, top, light(t["box"], 0.18), ln)
    c.box(x, y + top - 1, w, h, t["box2"], ln)
    c.rect(x + w // 2 - 2, y + 1, 4, top - 1, t[tape])
    c.rect(x + w // 2 - 2, y + top, 4, h // 2, dark(t[tape], 0.15))
    if label:
        c.rect(x + 3, y + top + 2, 8, 5, "#fff8ec")
        c.rect(x + 4, y + top + 3, 5, 1, ln)
        c.rect(x + 4, y + top + 5, 6, 1, t["box2"])


def parcels(c, t, x, y):
    c.shadow(x + 24, y + 36, 54, 12, 0.3)
    parcel(c, t, x, y + 6, 28, 16, 10, "accent")
    parcel(c, t, x + 27, y + 14, 20, 12, 9, "accent3")
    parcel(c, t, x + 4, y - 6, 20, 10, 8, "accent4", False)
    ln = t["line"]
    c.box(x + 30, y + 30, 18, 9, t["sheet"], ln, 2)      # bưu phẩm bọc khí
    c.rect(x + 33, y + 33, 7, 1, t["accent"])


def rug(c, t, x, y, w, h):
    if t["name"] == "cozy":
        c.ellipse(x, y, w, h, t["rug"], dark(t["rug"], 0.3))
        c.ellipse(x + 5, y + 5, w - 10, h - 10, t["rug2"])
        c.ellipse(x + 11, y + 11, w - 22, h - 22, t["rug"])
        cx, cy = x + w // 2, y + h // 2
        c.ellipse(cx - 9, cy - 9, 18, 18, t["rug2"])
        c.rect(cx - 9, cy + 1, 18, 9, t["rug"])
        c.rect(cx - 2, cy - 4, 4, 4, t["rug"])
    else:
        c.round(x, y, w, h, 3, t["rug"], t["accent"])
        c.round(x + 4, y + 4, w - 8, h - 8, 2, t["rug2"], t["accent4"])
        cx, cy = x + w // 2, y + h // 2
        c.d.pieslice([cx - 14, cy - 12, cx + 14, cy + 16], 180, 360, fill=rgb("#35277a"))
        c.rect(cx - 2, cy - 5, 4, 4, t["accent3"])
        for sx, sy in ((-26, -12), (24, -10), (-22, 13), (27, 12), (0, 12)):
            c.rect(cx + sx, cy + sy - 1, 1, 3, t["accent4"])
            c.rect(cx + sx - 1, cy + sy, 3, 1, t["accent4"])


def card_table(c, t, x, y):
    ln = t["line"]
    c.shadow(x + 17, y + 20, 38, 9, 0.3)
    c.box(x, y, 34, 16, t["woodtop"], ln, t["r"])
    for lx in (x + 2, x + 28):
        c.box(lx, y + 15, 4, 6, t["wood2"], ln)
    c.box(x + 3, y + 3, 13, 10, t["accent4"], ln, 1)     # binder card
    c.rect(x + 9, y + 3, 1, 10, ln)
    for k, col in enumerate(("accent", "accent2", "accent3")):
        cx = x + 18 + k * 5
        c.box(cx, y + 4 + (k % 2) * 2, 5, 7, "#fff8ec", ln)
        c.rect(cx + 1, y + 5 + (k % 2) * 2, 3, 4, t[col])


def plant(c, t, x, y):
    ln = t["line"]
    g = "#5fae7e" if t["name"] == "cozy" else "#2f9c8a"
    c.shadow(x + 7, y + 22, 18, 6, 0.3)
    for dx, dy, w, h in ((3, 0, 8, 10), (-2, 5, 9, 8), (7, 5, 9, 8), (2, 8, 10, 8)):
        c.ellipse(x + dx, y + dy, w, h, g, ln)
        c.rect(x + dx + 2, y + dy + 2, 2, 2, light(g, 0.3))
    c.poly([(x + 1, y + 14), (x + 13, y + 14), (x + 11, y + 23), (x + 3, y + 23)], t["accent"], ln)


def front_wall(c, t):
    ln = t["line"]
    c.rect(0, 268, W, 14, t["void"])
    c.rect(0, 266, W, 3, t["trim"])
    c.rect(0, 269, W, 1, ln)
    c.rect(52, 262, 28, 20, t["floor2"])                  # cửa phòng
    c.box(50, 262, 3, 20, t["wood"], ln)
    c.box(79, 262, 3, 20, t["wood"], ln)
    c.box(55, 264, 22, 8, t["accent3"], ln, 2)            # thảm chùi chân
    c.rect(59, 267, 14, 2, light(t["accent3"], 0.4))


def fairy_lights(c, t, y):
    pts = []
    for x in range(0, W):
        yy = y + round(4 * (1 - ((x % 26) - 13) ** 2 / 169))
        c.rect(x, yy, 1, 1, t["line"])
        if x % 9 == 4:
            pts.append((x, yy + 1))
    for i, (x, yy) in enumerate(pts):
        col = [t["accent2"], t["accent"], t["accent3"]][i % 3] if t["name"] == "neon" else "#ffe9a8"
        c.glow(x, yy + 1, 5, col, 0.55, steps=2)
        c.rect(x - 1, yy, 2, 3, col)


def neon_sign(c, t, x, y):
    """Đèn neon hình dấu fermata."""
    a = t["accent"]
    c.glow(x + 14, y + 8, 24, a, 0.45, ry=18)
    c.d.arc([x, y, x + 28, y + 28], 180, 360, fill=rgb(a), width=3)
    c.d.arc([x + 1, y + 1, x + 27, y + 27], 180, 360, fill=rgb("#ffd6f2"), width=1)
    c.rect(x + 12, y + 9, 5, 5, t["accent3"])
    c.rect(x + 13, y + 10, 2, 2, "#eafffb")


def bedroom(theme):
    t = theme
    neon = t["name"] == "neon"
    c = Canvas(W, H, t["void"])
    wall_and_floor(c, t)

    window(c, t, 47, 57)
    poster(c, t, 5, 54, 18, 27, 0)
    poster(c, t, 25, 62, 14, 21, 2)
    if neon:
        neon_sign(c, t, 6, 90)
    else:
        poster(c, t, 12, 84, 19, 22, 1)
    wall_shelves(c, t, 93, 49)
    if neon:
        fairy_lights(c, t, 45)
    else:
        photo_string(c, t, 4, 44, 44)

    rug(c, t, 30, 182, 72, 46)
    bed(c, t, 4, 112)
    desk(c, t, 70, 106)
    chair(c, t, 82, 143)
    cube_shelf(c, t, 96, 180)
    lightstick_stand(c, t, 103, 161)
    parcels(c, t, 6, 228)
    card_table(c, t, 62, 238)
    plant(c, t, 53, 104)
    front_wall(c, t)
    place(c, PLAYER, 62, 214, "down", 0, line=t["line"])

    # ánh đêm và đèn
    if neon:
        c.tint("#a9a4ee", 0.28)
        c.glow(94, 106, 40, "#5fdcff", 0.34, ry=34, steps=7)
        c.glow(111, 167, 26, "#c99bff", 0.55, steps=6)
        c.glow(119, 108, 18, "#ffd27a", 0.45)
        c.glow(65, 112, 72, "#5a6cff", 0.22, ry=10)
        c.rect(4, 197, 1, 1, t["accent"])
        c.rect(6, 196, 40, 2, t["accent"])              # đèn LED gầm giường
        c.glow(26, 198, 34, t["accent"], 0.5, ry=12)
        c.glow(66, 205, 30, "#4ff5d2", 0.16, ry=24)
        c.glow(66, 70, 34, "#6a5cff", 0.2)
    else:
        c.tint("#d9a9c8", 0.24)
        c.glow(116, 116, 54, "#ffb25c", 0.38, ry=58, steps=8)
        c.glow(119, 108, 14, "#ffe2a0", 0.55)
        c.glow(91, 105, 26, "#9fe0ff", 0.2)
        c.glow(111, 167, 18, "#ffd98a", 0.45)
        c.glow(62, 205, 44, "#ffc890", 0.14, ry=38)
        fairy_lights(c, t, 45)

    # gợi ý tương tác và HUD
    bang(c, 20, 212, t)
    hud(c, t, "3", "FIRST ALBUM", "OPEN YOUR PARCELS  0/3")
    phone_button(c, t, 102, 243, 2)
    return c
