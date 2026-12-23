"""Phông quanh phòng của fan và tiệm album, cho màn hình điện thoại cao: tường đi tiếp lên trên, bên
dưới là phần ngoài cửa. Cùng lưới điểm và bảng màu với phòng, nhạt và tối dần ra mép rồi chìm vào màu
`surround`, để người, biển và cửa trong phòng vẫn nổi trước. Không có gì ở đây bấm hay đi vào được.

Toạ độ trong file này lấy góc trên trái của phòng làm gốc (y âm là phía trên phòng).
"""
import json
from pathlib import Path

from PIL import Image

import cards
from pixel import Canvas, mix, rgb

ROOT = Path(__file__).resolve().parent.parent
T = 16
LN = "#4a2c44"
SIDE, TOP, BOTTOM = 48, 144, 144          # phần thêm mỗi phía (điểm tranh)
CEIL = -96                                # mép trần
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


class Pad:
    """Canvas dịch gốc về góc phòng."""

    def __init__(self, w, h):
        self.w, self.h = w, h                                   # cỡ phòng
        self.c = Canvas(w + 2 * SIDE, h + TOP + BOTTOM)

    def rect(self, x, y, w, h, col):
        self.c.rect(x + SIDE, y + TOP, w, h, col)

    def px(self, x, y, col):
        self.c.px(x + SIDE, y + TOP, col)

    def ellipse(self, x, y, w, h, col, line=None):
        self.c.ellipse(x + SIDE, y + TOP, w, h, col, line)

    def round(self, x, y, w, h, r, col, line=None):
        self.c.round(x + SIDE, y + TOP, w, h, r, col, line)

    def poly(self, pts, col, line=None):
        self.c.poly([(x + SIDE, y + TOP) for x, y in pts], col, line)

    def box(self, x, y, w, h, col, line, r=0):
        self.c.box(x + SIDE, y + TOP, w, h, col, line, r)

    def line(self, x0, y0, x1, y1, col):
        self.c.line(x0 + SIDE, y0 + TOP, x1 + SIDE, y1 + TOP, col)

    def blend(self, x, y, w, h, col, a):
        self.c.blend(x + SIDE, y + TOP, w, h, col, a)

    def fermata(self, cx, cy, s, col):
        cards.fermata(self.c.img, cx + SIDE, cy + TOP, s, col)


def ramp(d, stops):
    if d <= stops[0][0]:
        return stops[0][1]
    for (a, fa), (b, fb) in zip(stops, stops[1:]):
        if d <= b:
            return fa + (fb - fa) * (d - a) / (b - a)
    return stops[-1][1]


def settle(p, surround):
    """Chìm dần vào màu surround theo khoảng cách tới phòng (hạt đều, không làm mờ), khoét chỗ phòng."""
    img = p.c.img
    px = img.load()
    base = rgb(surround)
    levels = 14
    for y in range(img.height):
        ry = y - TOP
        if ry < 0:
            fv = ramp(-ry, ((0, 0), (10, 0.02), (44, 0.14), (72, 0.34), (104, 0.74), (128, 1)))
        else:
            fv = ramp(ry - p.h, ((0, 0), (6, 0.06), (30, 0.16), (60, 0.42), (92, 0.78), (124, 1)))
        for x in range(img.width):
            rx = x - SIDE
            inside = 0 <= rx < p.w and 0 <= ry < p.h
            if inside:
                px[x, y] = (0, 0, 0, 0)
                continue
            dx = max(-rx, rx - p.w + 1, 0)
            f = max(fv, ramp(dx, ((0, 0), (3, 0.04), (10, 0.22), (22, 0.55), (34, 0.86), (44, 1))))
            n = f * levels
            step = int(n) + (1 if (n - int(n)) * 16 > BAYER[y % 4][x % 4] else 0)
            f = min(1.0, step / levels)
            c = px[x, y] if px[x, y][3] else base
            px[x, y] = tuple(round(c[i] + (base[i] - c[i]) * f) for i in range(3)) + (255,)
    return img


def soft(col, bg, a=0.22):
    """Màu đồ trên phông: kéo nhẹ về màu nền cho dịu."""
    return mix(col, bg, a)


def album_row(p, x0, x1, base, seed, bg, board):
    """Một tầng kệ album: đáy hộp ở y = base, ván kệ ngay dưới."""
    cols = ("#2b2f5e", "#ff8fa3", "#b79cf0", "#ffd66b", "#8fd1b8", "#5a78c8")
    widths = (5, 7, 8, 5, 7)
    x, i = x0, seed
    while x < x1 - 3:
        bw = min(widths[i % 5], x1 - x)
        col = soft(cols[(i * 5 + seed) % 6], bg, 0.28)
        h = 11 - (i * 7 + seed) % 3
        p.box(x, base - h, bw, h, col, soft(LN, bg, 0.3))
        if bw >= 7:
            p.rect(x + bw // 2 - 1, base - h + 4, 2, 2, soft("#fff6e8", bg, 0.2))
        x += bw
        i += 1
    p.rect(x0 - 2, base, x1 - x0 + 4, 2, board)


# ---------- phòng của fan ----------
def home(p, surround):
    w, h = p.w, p.h
    ceil = -72                                                   # thấp hơn để đường trần còn thấy trên máy cao
    wall, side, cap, door = "#d9ccf2", "#7b6899", "#a593c4", 4 * T
    # tường sau đi tiếp lên tới trần; hai bức tường bên đi cùng
    p.rect(-SIDE, -TOP, w + 2 * SIDE, TOP, surround)
    p.rect(-SIDE, ceil, w + 2 * SIDE, h - ceil, side)
    p.rect(T, ceil, w - 2 * T, -ceil, wall)
    for j in range(-7, 0):                                      # hoa văn nối đúng nhịp của phòng
        y = 4 + 9 * j
        if y < ceil + 8:
            continue
        for x in range(T + 4 + (j % 2) * 8, w - T - 6, 17):
            col = "#c9b8ec"
            p.rect(x + 1, y, 3, 1, col); p.rect(x, y + 1, 1, 1, col); p.rect(x + 4, y + 1, 1, 1, col)
            p.rect(x + 2, y + 2, 1, 1, col)
    p.rect(-SIDE, ceil - 5, w + 2 * SIDE, 5, "#eee6f6")        # phào trần
    p.rect(-SIDE, ceil - 6, w + 2 * SIDE, 1, soft(LN, side, 0.4))
    p.rect(-SIDE, ceil, w + 2 * SIDE, 1, soft(LN, wall, 0.45))
    p.rect(-SIDE, -TOP, w + 2 * SIDE, TOP + ceil - 6, mix(side, surround, 0.45))

    def shade(x, y, ww):
        p.blend(x + 1, y, ww, 2, "#5a3a50", 0.2)

    # kệ album bên trái, hai tầng
    for x0, x1, base, seed in ((21, 46, -6, 1), (60, 92, -54, 4)):
        album_row(p, x0, x1, base, seed, wall, soft("#c98e66", wall, 0.15))
        shade(x0 - 2, base + 2, x1 - x0 + 4)
    # hai áp phích nhỏ (trăng và sao), không vẽ mặt người để khỏi tưởng bấm được
    for x, y, ww, hh, col, mark in ((91, -26, 15, 20, "#8e86c8", "moon"), (110, -22, 14, 17, "#f2a8ba", "star"),
                                    (26, -58, 18, 24, "#8fc4bc", "moon")):
        col = soft(col, wall, 0.12)
        p.box(x, y, ww, hh, col, soft(LN, wall, 0.35))
        if mark == "moon":
            p.fermata(x + ww // 2, y + hh // 2 - 1, 9, "#fff1c4")
        else:
            p.poly(cards.star_shape(x + ww // 2, y + hh // 2, 4), "#fff6e8")
        p.rect(x + ww // 2 - 2, y - 1, 4, 2, "#fff6e8")            # băng dính
        shade(x, y + hh, ww)
    # dây đèn nhỏ võng thành hai nhịp
    for x0, x1 in ((T, 72), (72, w - T)):
        span = x1 - x0
        pts = [(x0 + i, round(-40 + 8 * (1 - (2 * i / span - 1) ** 2))) for i in range(span + 1)]
        for x, y in pts:
            p.px(x, y, soft(LN, wall, 0.4))
        for i in range(5, span - 2, 9):
            x, y = pts[i]
            col = ("#fff1a8", "#ffb8c8", "#b8ead8")[(i // 9) % 3]
            p.ellipse(x - 3, y, 7, 7, mix(wall, col, 0.45))
            p.rect(x, y + 1, 2, 3, col)

    # ----- ngoài cửa: hiên nhà -----
    floor, joint = "#8d7a96", "#7d6a88"
    p.rect(-SIDE, h, w + 2 * SIDE, BOTTOM, floor)
    for y in range(h + 8, h + BOTTOM, 16):
        p.rect(-SIDE, y + 15, w + 2 * SIDE, 1, joint)
        for x in range(-SIDE + (y // 16 % 2) * 12, w + SIDE, 24):
            p.rect(x, y, 1, 15, joint)
    p.rect(-SIDE, h, w + 2 * SIDE, 8, "#6a5886")                # mặt ngoài tường trước
    p.rect(-SIDE, h + 8, w + 2 * SIDE, 2, soft(LN, floor, 0.35))
    p.rect(door, h, T, 9, "#d8c2a8")                              # bậc cửa
    p.rect(door - 2, h, 2, 9, soft(LN, floor, 0.2)); p.rect(door + T, h, 2, 9, soft(LN, floor, 0.2))
    p.round(door - 9, h + 13, 34, 14, 3, soft("#79b6a4", floor, 0.2), soft(LN, floor, 0.35))       # thảm
    p.round(door - 6, h + 16, 28, 8, 2, soft("#9fd0bf", floor, 0.25))
    p.fermata(door + 8, h + 20, 9, soft("#fff6e8", floor, 0.2))

    def shoe(x, y, col):
        p.round(x, y, 6, 11, 2, soft(col, floor, 0.15), soft(LN, floor, 0.3))
        p.rect(x + 1, y + 7, 4, 2, soft("#fff6e8", floor, 0.25))

    shoe(28, h + 14, "#e8859c"); shoe(36, h + 13, "#e8859c")      # giày thể thao và dép
    shoe(97, h + 16, "#b79cf0"); shoe(105, h + 17, "#b79cf0")
    # tủ giày thấp bên phải, chậu cây trên nóc
    p.box(120, h + 12, 30, 20, soft("#c98e66", floor, 0.2), soft(LN, floor, 0.3))
    p.rect(121, h + 13, 28, 3, soft("#dca57c", floor, 0.2))
    p.rect(135, h + 17, 1, 14, soft(LN, floor, 0.3))
    for x in (131, 138):
        p.rect(x, h + 23, 2, 2, soft("#fff1c4", floor, 0.2))
    # ống cắm dù (hai cây dù gập, cán cong) và mấy chậu cây
    for x, top, col in ((3, 6, "#ff9db0"), (9, 9, "#8f9fd6")):
        col = soft(col, floor, 0.2)
        p.poly([(x - 2, h + top + 6), (x + 4, h + top + 6), (x + 2, h + 24), (x, h + 24)], col, soft(LN, floor, 0.35))
        p.rect(x + 1, h + top, 1, 6, soft(LN, floor, 0.2))
        p.rect(x + 2, h + top, 2, 1, soft(LN, floor, 0.2)); p.rect(x + 4, h + top + 1, 1, 2, soft(LN, floor, 0.2))
    p.box(1, h + 23, 13, 15, soft("#c98e66", floor, 0.25), soft(LN, floor, 0.3), 2)
    p.rect(2, h + 26, 11, 2, soft("#dca57c", floor, 0.25))
    for x, y in ((-20, h + 26), (150, h + 46), (18, h + 52)):
        p.ellipse(x - 2, y - 8, 9, 10, soft("#7cb894", floor, 0.2), soft(LN, floor, 0.35))
        p.ellipse(x + 4, y - 6, 9, 9, soft("#8fd1b8", floor, 0.25), soft(LN, floor, 0.35))
        p.poly([(x - 1, y), (x + 11, y), (x + 9, y + 10), (x + 1, y + 10)], soft("#d9805f", floor, 0.2),
               soft(LN, floor, 0.35))


# ---------- tiệm album ----------
def shop(p, surround):
    w, h = p.w, p.h
    wall, side, cap, door = "#a9d8c6", "#5f8f86", "#8fc0b4", 5 * T
    p.rect(-SIDE, -TOP, w + 2 * SIDE, TOP, surround)
    p.rect(-SIDE, CEIL, w + 2 * SIDE, h - CEIL, side)
    p.rect(T, CEIL, w - 2 * T, -CEIL, wall)
    for x in range(T + 8, w - T, 16):                            # sọc tường mờ
        p.rect(x, CEIL, 6, -CEIL, "#a2d2c0")
    board = soft("#c98e66", wall, 0.15)
    for base, seed in ((-2, 2), (-15, 5)):                       # hai tầng kệ nối tiếp kệ trong tiệm
        album_row(p, 18, 56, base, seed, wall, board)
        album_row(p, 104, 142, base, seed + 3, wall, board)
    # dây cờ tam giác
    cols = ("#ff8fa3", "#ffd66b", "#b79cf0", "#fff6e8", "#8f9fd6")
    for x0, x1, high, sag in ((T, 80, -40, 7), (80, w - T, -40, 7), (58, 102, -22, 7)):
        span = x1 - x0
        pts = [(x0 + i, round(high + sag * (1 - (2 * i / span - 1) ** 2))) for i in range(span + 1)]
        for x, y in pts:
            p.px(x, y, soft(LN, wall, 0.3))
        for n, i in enumerate(range(3, span - 7, 10)):
            x, y = pts[i]
            x2, y2 = pts[i + 7]
            p.poly([(x, y + 1), (x2, y2 + 1), ((x + x2) // 2, max(y, y2) + 9)], soft(cols[n % 5], wall, 0.18))
    # hai băng rôn treo và hai đèn thả
    for x, col in ((24, "#b79cf0"), (116, "#ff9db0")):
        col = soft(col, wall, 0.18)
        p.rect(x - 2, -76, 24, 2, soft(LN, wall, 0.35))
        p.poly([(x, -74), (x + 19, -74), (x + 19, -48), (x + 10, -54), (x, -48)], col, soft(LN, wall, 0.4))
        p.fermata(x + 10, -65, 11, "#fff6e8")
    for x in (64, 96):
        p.rect(x, CEIL, 1, 30, soft(LN, wall, 0.3))
        p.ellipse(x - 14, -66, 29, 22, mix(wall, "#fff1c4", 0.35))
        p.poly([(x - 3, -66), (x + 4, -66), (x + 8, -59), (x - 7, -59)], soft("#ffd66b", wall, 0.1), soft(LN, wall, 0.35))
        p.rect(x - 4, -58, 9, 2, "#fff6d8")
    p.rect(-SIDE, CEIL - 5, w + 2 * SIDE, 5, "#e8f2ec")
    p.rect(-SIDE, CEIL - 6, w + 2 * SIDE, 1, soft(LN, side, 0.4))
    p.rect(-SIDE, CEIL, w + 2 * SIDE, 1, soft(LN, wall, 0.45))
    p.rect(-SIDE, -TOP, w + 2 * SIDE, TOP + CEIL - 6, mix(side, surround, 0.45))

    # ----- trước cửa tiệm: vỉa hè -----
    floor, joint = "#b5a6ae", "#a2929e"
    p.rect(-SIDE, h, w + 2 * SIDE, BOTTOM, floor)
    for row, y in enumerate(range(h + 8, h + BOTTOM, 10)):
        p.rect(-SIDE, y + 9, w + 2 * SIDE, 1, joint)
        for x in range(-SIDE + (row % 2) * 10, w + SIDE, 20):
            p.rect(x, y, 1, 9, joint)
    p.rect(-SIDE, h, w + 2 * SIDE, 8, "#4f7a72")               # mặt ngoài tường trước
    p.rect(door, h, T, 10, "#d8c2a8")
    p.rect(door - 2, h, 2, 10, soft(LN, floor, 0.2)); p.rect(door + T, h, 2, 10, soft(LN, floor, 0.2))
    # mái hiên sọc hai bên cửa (nhìn từ trên), mép vỏ sò
    for x0, x1 in ((2, door - 8), (door + T + 8, w - 2)):
        p.blend(x0 + 2, h + 8, x1 - x0, 14, "#4a2c44", 0.16)
        for n, x in enumerate(range(x0, x1, 8)):
            col = soft("#8fd1b8" if n % 2 else "#fff6e8", floor, 0.42)
            ww = min(8, x1 - x)
            p.rect(x, h + 6, ww, 11, col)
            p.ellipse(x, h + 13, ww, 7, col)
        p.rect(x0, h + 5, x1 - x0, 2, soft("#5f8f86", floor, 0.1))
    # hai bồn cây hai bên lối vào
    for x in (door - 22, door + T + 8):
        for dx, dy, col in ((0, 0, "#7cb894"), (6, -2, "#8fd1b8"), (3, -6, "#7cb894")):
            p.ellipse(x + dx, h + 30 + dy, 10, 10, soft(col, floor, 0.18), soft(LN, floor, 0.35))
        for dx, dy, col in ((4, 30, "#ff9db0"), (10, 27, "#ffd66b")):
            p.rect(x + dx, h + dy, 2, 2, soft(col, floor, 0.15))
        p.poly([(x - 1, h + 38), (x + 16, h + 38), (x + 13, h + 48), (x + 2, h + 48)], soft("#d9805f", floor, 0.22),
               soft(LN, floor, 0.35))
    # biển chữ A quay lưng ra: ván gỗ trên hẹp dưới rộng, khung sau chống xiên, bản lề trên đỉnh
    bx, by = 26, h + 34
    edge, wood = soft(LN, floor, 0.3), soft("#c98e66", floor, 0.2)
    p.blend(bx - 2, by + 21, 24, 4, "#4a2c44", 0.18)
    for x0, x1 in ((bx + 6, bx - 1), (bx + 13, bx + 20)):        # hai chân sau xoè ra
        p.line(x0, by + 4, x1, by + 23, edge)
    p.poly([(bx + 5, by), (bx + 14, by), (bx + 18, by + 20), (bx + 1, by + 20)], wood, edge)
    p.rect(bx + 6, by - 2, 2, 3, edge); p.rect(bx + 12, by - 2, 2, 3, edge)
    p.line(bx + 4, by + 8, bx + 15, by + 8, soft(LN, floor, 0.45))
    p.rect(bx + 2, by + 21, 2, 3, edge); p.rect(bx + 16, by + 21, 2, 3, edge)


ROOMS = {"home.room": home, "town.shop": shop}


def paletted(img):
    """Đổi sang PNG bảng màu mà không đổi điểm nào (tối đa 256 màu)."""
    rgba = list(img.get_flattened_data() if hasattr(img, "get_flattened_data") else img.getdata())
    colours = sorted(set(rgba), key=lambda c: (c[3], c))        # màu trong suốt đứng đầu
    assert len(colours) <= 256, len(colours)
    at = {c: i for i, c in enumerate(colours)}
    out = Image.new("P", img.size)
    out.putpalette([v for c in colours for v in c[:3]])
    out.putdata([at[c] for c in rgba])
    out.info["transparency"] = bytes(c[3] for c in colours)
    return out


def build(folder):
    """Ghi backdrop.<khu>.png; trả về (đường dẫn, mục cho index.json)."""
    out, index = [], {}
    for name, draw in ROOMS.items():
        area = json.loads((ROOT / "content" / "areas" / f"{name}.json").read_text(encoding="utf-8"))
        p = Pad(len(area["rows"][0]) * T, len(area["rows"]) * T)
        draw(p, area["surround"])
        img = settle(p, area["surround"])
        path = folder / f"backdrop.{name}.png"
        paletted(img).save(path, optimize=True)
        out.append(path)
        index[f"backdrop.{name}"] = {"file": path.name, "frames": {"all": [0, 0, img.width, img.height]},
                                     "room": [SIDE, TOP]}
    return out, index
