"""Nền của khu, vẽ từ các hàng ô trong content/areas/*.json nên hình và va chạm không lệch nhau."""
import random

from pixel import dark, light, mix, rgb

T = 16
LN = "#4a2c44"
PAVE, JOINT, PAVE_LO, PAVE_HI = "#dccdcb", "#c9b5ba", "#d3c2c4", "#e6d9d6"
ROAD, ROAD_LO, ROAD_HI, KERB = "#7a7192", "#6f6686", "#847b9c", "#c3b4c6"
GRASS, GRASS_LO, TUFT, GRASS_HI = "#a8d297", "#99c68c", "#7cae7b", "#bcdea4"
PATH, PATH_LO, PATH_HI = "#ebd6b0", "#d8bd96", "#f5e6c6"
HEDGE, HEDGE_HI, HEDGE_LO = "#6aab7c", "#86c08a", "#4c8667"
SKY = ("#8f9fd6", "#a3a9dd", "#bcb4e0", "#d6bedd", "#ecc8d3")


def names(area):
    rows = area["rows"]
    return len(rows[0]), len(rows), lambda x, y: area["legend"][rows[y][x]] if 0 <= x < len(rows[0]) and 0 <= y < len(rows) else None


def pavement(c, x, y, rnd):
    """Gạch lát so le 16x8."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, PAVE)
    for half, off in ((0, 0), (1, 8)):
        yy = py + half * 8
        for bx, bw in (((0, 16),) if off == 0 else ((0, 8), (8, 8))):
            k = rnd.random()
            if k < 0.1:
                c.rect(px + bx, yy, bw, 8, PAVE_LO)
            elif k < 0.16:
                c.rect(px + bx, yy, bw, 8, PAVE_HI)
        c.rect(px, yy, T, 1, JOINT)
        c.rect(px + off, yy, 1, 8, JOINT)
    if rnd.random() < 0.07:
        c.rect(px + rnd.randrange(3, 13), py + rnd.randrange(3, 13), 2, 1, JOINT)


def road(c, x, y, rnd):
    px, py = x * T, y * T
    c.rect(px, py, T, T, ROAD)
    for _ in range(5):
        c.rect(px + rnd.randrange(T), py + rnd.randrange(T), 2, 1, ROAD_LO if rnd.random() < 0.6 else ROAD_HI)


def grass(c, x, y, rnd):
    px, py = x * T, y * T
    c.rect(px, py, T, T, GRASS)
    if (x // 2 + y // 2) % 2:
        c.rect(px, py, T, T, mix(GRASS, GRASS_LO, 0.5))
    for _ in range(2):
        tx, ty = px + rnd.randrange(1, 13), py + rnd.randrange(2, 13)
        c.rect(tx, ty, 1, 2, TUFT)
        c.rect(tx + 2, ty, 1, 2, TUFT)
        c.rect(tx + 1, ty + 1, 1, 2, TUFT)
    if rnd.random() < 0.22:
        fx, fy = px + rnd.randrange(2, 13), py + rnd.randrange(2, 13)
        col = rnd.choice(["#fff6e6", "#ffd66b", "#ffb0c0", "#c9b4f6"])
        c.rect(fx, fy - 1, 1, 3, col)
        c.rect(fx - 1, fy, 3, 1, col)
        c.rect(fx, fy, 1, 1, "#ffb02e")


def park_path(c, x, y, rnd):
    px, py = x * T, y * T
    c.rect(px, py, T, T, PATH)
    for _ in range(4):
        c.rect(px + rnd.randrange(14), py + rnd.randrange(15), 2, 1, PATH_LO if rnd.random() < 0.5 else PATH_HI)


def bush_blob(c, x, y, w, h, rnd):
    c.ellipse(x, y, w, h, HEDGE, HEDGE_LO)
    c.ellipse(x + 2, y + 1, w - 6, h - 7, HEDGE_HI)
    for _ in range(3):
        c.rect(x + rnd.randrange(2, w - 3), y + rnd.randrange(3, h - 3), 2, 1, HEDGE_LO)
    if rnd.random() < 0.3:
        fx, fy = x + rnd.randrange(3, w - 4), y + rnd.randrange(2, h - 4)
        col = rnd.choice(["#ffd9e0", "#fff1c4", "#e3d4ff"])
        c.rect(fx, fy, 2, 2, col)


def hedge(c, x, y, rnd):
    px, py = x * T, y * T
    c.rect(px, py, T, T, HEDGE_LO)
    bush_blob(c, px - 1, py - 1, 12, 11, rnd)
    bush_blob(c, px + 6, py + 1, 11, 12, rnd)
    bush_blob(c, px, py + 6, 13, 11, rnd)


def skyline(c, width, height):
    """Trời và mái nhà phía xa sau dãy tiệm đầu tiên; mép trên trùng màu nền của màn vẽ."""
    for i, col in enumerate(SKY):
        y = i * height // len(SKY)
        c.rect(0, y, width, height // len(SKY) + 1, col)
        if i:
            for x in range(0, width, 2):
                c.rect(x + 1, y - 1, 1, 1, col)
                c.rect(x, y, 1, 1, SKY[i - 1])
    rnd = random.Random(41)
    for x in range(20, width, 92):
        yy = 5 + rnd.randrange(8)
        c.round(x, yy, 26, 6, 3, "#f4e9f6")
        c.round(x + 5, yy - 3, 14, 7, 3, "#f4e9f6")
    x = 0
    while x < width:                                    # nhà xa
        w, h = 14 + rnd.randrange(16), 12 + rnd.randrange(18)
        col = rnd.choice(["#a996c2", "#b39dc4", "#9c93bf", "#bda3c0"])
        c.rect(x, height - h, w, h, col)
        if rnd.random() < 0.5:
            c.poly([(x, height - h), (x + w // 2, height - h - 6), (x + w - 1, height - h)], col)
        else:
            c.rect(x + 2, height - h - 3, 5, 3, col)
        for wy in range(height - h + 4, height - 3, 6):
            for wx in range(x + 3, x + w - 3, 5):
                c.rect(wx, wy, 2, 3, "#fbe3b4" if rnd.random() < 0.3 else dark(col, 0.18))
        x += w + rnd.randrange(3)


def zone(c, at, tx0, ty0, tx1, ty1, base, joint, step=8):
    """Đổi màu gạch một mảng lát (chỉ trên ô vỉa hè), để mỗi góc phố có nét riêng."""
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            if at(tx, ty) != "pavement":
                continue
            px, py = tx * T, ty * T
            c.rect(px, py, T, T, base)
            for j in range(0, T, step):
                c.rect(px, py + j, T, 1, joint)
                off = step // 2 if (j // step) % 2 else 0
                for i in range(off, T, step):
                    c.rect(px + i, py + j, 1, step, joint)


def draw_ground(c, area):
    w, h, at = names(area)
    rnd = random.Random(7)
    painters = {"pavement": pavement, "road": road, "crossing": road, "grass": grass,
                "park_path": park_path, "hedge": hedge}
    for y in range(h):
        for x in range(w):
            kind = at(x, y)
            if kind == "building_lot":
                pavement(c, x, y, rnd)
            elif kind != "roof":
                painters[kind](c, x, y, rnd)
    skyline(c, w * T, 3 * T)

    # sân trước từng tiệm và quảng trường
    zone(c, at, 12, 7, 19, 8, "#d5cbdc", "#beb1ca")            # trước tiệm album
    zone(c, at, 1, 7, 9, 8, "#e6d3c0", "#d2bba7")              # trước nhà
    zone(c, at, 22, 7, 30, 8, "#d3dcd3", "#bccabf")            # trước tiệm in
    zone(c, at, 11, 16, 20, 18, "#eac9bd", "#d5ada3")          # hàng chờ quán cà phê
    zone(c, at, 1, 16, 9, 17, "#cfcbdd", "#b9b3cd")            # trước quán net
    zone(c, at, 22, 16, 30, 17, "#e3d9c2", "#cec0a4")          # trước tạp hoá

    for x0 in (10, 20):                                        # hai ngõ lát đá cuội
        for ty in range(12, 16):
            for tx in (x0, x0 + 1):
                if at(tx, ty) != "pavement":
                    continue
                c.rect(tx * T, ty * T, T, T, "#b9a9bc")
                for j in range(0, T, 5):
                    for i in range((j // 5 % 2) * 3 - 3, T, 6):
                        x1, x2 = max(0, i), min(T, i + 5)
                        c.rect(tx * T + x1, ty * T + j, x2 - x1, 4, rnd.choice(("#d8ccd6", "#d0c3d0", "#dfd4da")))

    # đường: vạch giữa, vạch qua đường, lề
    for y in range(h):
        for x in range(w):
            kind = at(x, y)
            if kind not in ("road", "crossing"):
                continue
            px, py = x * T, y * T
            top = at(x, y - 1) not in ("road", "crossing")
            bottom = at(x, y + 1) not in ("road", "crossing")
            if kind == "road" and top and x % 2 == 0:
                c.rect(px + 2, py + T - 1, 11, 2, "#e9e1ea")
            if kind == "crossing":
                for i in (1, 9):
                    c.rect(px + i, py + (4 if top else 0), 6, T - 4, "#efe8ee")
                    c.rect(px + i, py + (T - 2 if bottom else T - 1), 6, 1, "#d8cedb")
            if top:
                c.rect(px, py, T, 2, KERB)
                c.rect(px, py + 2, T, 1, LN)
            if bottom:
                c.rect(px, py + T - 3, T, 3, KERB)
                c.rect(px, py + T - 1, T, 1, "#9a89a0")

    # viền cỏ và đường mòn
    for y in range(h):
        for x in range(w):
            if at(x, y) != "park_path":
                continue
            px, py = x * T, y * T
            if at(x, y - 1) == "grass":
                c.rect(px, py, T, 1, TUFT)
            if at(x, y + 1) == "grass":
                c.rect(px, py + T - 1, T, 1, TUFT)
            if at(x - 1, y) == "grass":
                c.rect(px, py, 1, T, TUFT)
            if at(x + 1, y) == "grass":
                c.rect(px + T - 1, py, 1, T, TUFT)

    # bóng đổ dưới bờ rào
    for y in range(h - 1):
        for x in range(w):
            if at(x, y) == "hedge" and at(x, y + 1) not in ("hedge", "building_lot"):
                c.blend(x * T, (y + 1) * T, T, 3, LN, 0.2)
            if at(x, y) == "hedge" and x + 1 < w and at(x + 1, y) not in ("hedge", "building_lot", "road"):
                c.blend((x + 1) * T, y * T, 3, T, LN, 0.16)

    # hàng rào trắng trước vườn cuối phố
    base = (h - 2) * T
    for px in range(2, w * T, 8):
        c.rect(px, base - 2, 3, 12, "#f6efe6")
        c.rect(px + 1, base - 3, 1, 1, "#f6efe6")
        c.rect(px + 2, base - 1, 1, 11, "#cdbfd0")
    c.rect(0, base + 1, w * T, 2, "#f6efe6")
    c.rect(0, base + 6, w * T, 2, "#f6efe6")
