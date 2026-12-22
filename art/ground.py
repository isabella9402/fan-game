"""Nền của khu, vẽ từ các hàng ô trong content/areas/*.json nên hình và va chạm không lệch nhau.

Mỗi quận có một kiểu lát riêng để đứng đâu cũng biết mình đang ở đâu.
"""
import random

from pixel import dark, mix

T = 16
LN = "#4a2c44"
PAVE, JOINT, PAVE_LO, PAVE_HI = "#dccdcb", "#c9b5ba", "#d3c2c4", "#e6d9d6"
ROAD, ROAD_LO, ROAD_HI, KERB = "#7a7192", "#6f6686", "#847b9c", "#c3b4c6"
GRASS, GRASS_LO, TUFT, GRASS_HI = "#a8d297", "#99c68c", "#7cae7b", "#bcdea4"
PATH, PATH_LO, PATH_HI = "#ebd6b0", "#d8bd96", "#f5e6c6"
HEDGE, HEDGE_HI, HEDGE_LO = "#6aab7c", "#86c08a", "#4c8667"
SKY = ("#8f9fd6", "#a3a9dd", "#bcb4e0", "#d6bedd", "#ecc8d3")
ROADS = ("road", "crossing")


def names(area):
    rows = area["rows"]
    return len(rows[0]), len(rows), lambda x, y: area["legend"][rows[y][x]] if 0 <= x < len(rows[0]) and 0 <= y < len(rows) else None


def district(x, y):
    if y >= 44:
        return "terminal" if x >= 51 else "park"
    if x >= 51:
        return "shops" if y <= 26 else "square" if 29 <= y <= 39 else "street"
    if x >= 48:
        return "street"
    if y <= 20:
        return "residential" if x <= 29 else "food"
    if x <= 15:
        return "plaza" if 29 <= y <= 39 else "garden" if y <= 26 else "street"
    return "block"


# ---------- các kiểu lát ----------
def pave_block(c, x, y, rnd):
    """Gạch lát so le 16x8 của khu phố cũ."""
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


def pave_residential(c, x, y, rnd):
    """Phiến đá vuông to màu cát ấm."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, "#f0dcc0" if rnd.random() > 0.12 else "#e9d2b4")
    if x % 2 == 0:
        c.rect(px, py, 1, T, "#d8bd9c")
    if y % 2 == 0:
        c.rect(px, py, T, 1, "#d8bd9c")
    if rnd.random() < 0.08:
        c.rect(px + rnd.randrange(3, 12), py + rnd.randrange(3, 12), 2, 1, "#c9ab8c")


def pave_food(c, x, y, rnd):
    """Gạch đất nung lát đan rổ."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, "#d9a292")
    for j in range(2):
        for i in range(2):
            bx, by = px + i * 8, py + j * 8
            col = rnd.choice(("#dfab99", "#d69d8d", "#e3b2a0"))
            if (x * 2 + i + y * 2 + j) % 2:
                c.rect(bx, by, 7, 3, col)
                c.rect(bx, by + 4, 7, 3, col)
            else:
                c.rect(bx, by, 3, 7, col)
                c.rect(bx + 4, by, 3, 7, col)


def pave_shops(c, x, y, rnd):
    """Gạch vuông xanh xám."""
    px, py = x * T, y * T
    for j in range(2):
        for i in range(2):
            c.rect(px + i * 8, py + j * 8, 8, 8, "#cdd5e4" if (i + j) % 2 else "#c3cbdd")
    c.rect(px, py, T, 1, "#aab3c9")
    c.rect(px, py, 1, T, "#aab3c9")


def pave_plaza(c, x, y, rnd):
    """Ô cờ lớn tím oải hương."""
    px, py = x * T, y * T
    col = "#bfa9e0" if (x // 2 + y // 2) % 2 else "#e4daf5"
    c.rect(px, py, T, T, col)
    if x % 2 == 0:
        c.rect(px, py, 1, T, mix(col, "#8a72b8", 0.35))
    if y % 2 == 0:
        c.rect(px, py, T, 1, mix(col, "#8a72b8", 0.35))


def pave_square(c, x, y, rnd):
    """Gạch hồng lát chéo."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, "#f3cdd4")
    c.poly([(px + 8, py), (px + 15, py + 8), (px + 8, py + 15), (px, py + 8)], "#fbe4e2")
    c.rect(px + 7, py + 7, 2, 2, "#e8a9b8")


def pave_terminal(c, x, y, rnd):
    """Sân bê tông tấm lớn."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, "#c4c6d6")
    if x % 3 == 0:
        c.rect(px, py, 1, T, "#a5a8bd")
    if y % 3 == 0:
        c.rect(px, py, T, 1, "#a5a8bd")
    if rnd.random() < 0.2:
        c.rect(px + rnd.randrange(2, 13), py + rnd.randrange(2, 13), 2, 1, "#b1b3c7")


PAVERS = {"residential": pave_residential, "food": pave_food, "shops": pave_shops, "plaza": pave_plaza,
          "square": pave_square, "terminal": pave_terminal, "garden": pave_residential, "park": pave_block,
          "block": pave_block, "street": pave_block}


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
    if rnd.random() < 0.16:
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


def picket(c, x, y, rnd, front):
    """Vườn hoa nhỏ giữa các nhà ở; hàng ô dưới cùng có hàng rào gỗ trắng thấp."""
    px, py = x * T, y * T
    c.rect(px, py, T, T, "#8cc283")
    for _ in range(3):
        fx, fy = px + rnd.randrange(1, 12), py + rnd.randrange(1, 11 if not front else 5)
        col = rnd.choice(["#ff9fb4", "#ffd66b", "#fff6e6", "#c9b4f6"])
        c.ellipse(fx - 1, fy, 6, 6, "#5fa46e")
        c.rect(fx, fy + 1, 3, 3, col)
    if not front:
        return
    for i in (1, 6, 11):
        c.rect(px + i, py + 7, 3, 9, "#fff6ec")
        c.rect(px + i + 1, py + 6, 1, 1, "#fff6ec")
        c.rect(px + i + 3, py + 8, 1, 8, "#c9aeb8")
    c.rect(px, py + 10, T, 2, "#fff6ec")
    c.rect(px, py + 12, T, 1, "#c9aeb8")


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


def block_zones(c, at, rnd):
    """Khu phố cũ (chủ game đã xem): các mảng gạch trước tiệm và hai ngõ đá cuội."""
    zone(c, at, 28, 25, 35, 26, "#d5cbdc", "#beb1ca")            # trước tiệm album
    zone(c, at, 17, 25, 25, 26, "#e6d3c0", "#d2bba7")            # trước tiệm ảnh
    zone(c, at, 38, 25, 46, 26, "#d3dcd3", "#bccabf")            # trước tiệm in
    zone(c, at, 27, 34, 36, 36, "#eac9bd", "#d5ada3")            # hàng chờ quán cà phê
    zone(c, at, 17, 34, 25, 35, "#cfcbdd", "#b9b3cd")            # trước phòng hát
    zone(c, at, 38, 34, 46, 35, "#e3d9c2", "#cec0a4")            # trước tạp hoá
    for x0 in (26, 36):                                          # hai ngõ lát đá cuội
        for ty in range(30, 34):
            for tx in (x0, x0 + 1):
                if at(tx, ty) != "pavement":
                    continue
                c.rect(tx * T, ty * T, T, T, "#b9a9bc")
                for j in range(0, T, 5):
                    for i in range((j // 5 % 2) * 3 - 3, T, 6):
                        x1, x2 = max(0, i), min(T, i + 5)
                        c.rect(tx * T + x1, ty * T + j, x2 - x1, 4, rnd.choice(("#d8ccd6", "#d0c3d0", "#dfd4da")))


def district_marks(c, at, rnd):
    """Hình vẽ trên nền của từng quận (đi lên được, không đổi va chạm)."""
    # thảm cửa và lối đá trước nhà ở
    for tx, ty, col in ((5, 8, "#8fd1b8"), (14, 8, "#ff8fa3"), (24, 8, "#ffd66b"), (5, 16, "#9db4f2"), (14, 16, "#c9b4f6")):
        c.round(tx * T - 6, ty * T + 1, 28, 9, 3, col, LN)
        for k in range(3):
            c.ellipse(tx * T + (k % 2) * 5, ty * T + 14 + k * 9, 11, 7, "#d8cfd8", "#a89ab0")
    # hố cát và thảm cao su ở sân chơi
    c.round(20 * T + 4, 13 * T - 4, 76, 46, 14, "#f2d9a4", "#c9a870")
    for _ in range(40):
        c.rect(20 * T + 10 + rnd.randrange(64), 13 * T + rnd.randrange(34), 2, 1, "#d8b878")
    c.round(24 * T, 14 * T + 6, 76, 30, 8, "#e8947f", "#c47060")
    for k in range(4):
        c.ellipse(24 * T + 7 + k * 17, 14 * T + 13, 13, 13, "#ffd66b" if k % 2 else "#8fd1b8")
    # khu bàn ngoài trời của phố ăn
    for tx, ty in ((40, 13), (43, 14), (46, 13), (41, 17), (45, 17)):
        c.ellipse(tx * T - 10, ty * T - 1, 36, 24, "#f0c9a8", "#c48a70")
    # viền quảng trường fan và dải sao
    x0, y0, x1, y1 = 1 * T, 29 * T, 16 * T, 40 * T
    for x, y, w, h in ((x0, y0, x1 - x0, 4), (x0, y1 - 4, x1 - x0, 4), (x0, y0, 4, y1 - y0), (x1 - 4, y0, 4, y1 - y0)):
        c.rect(x, y, w, h, "#8a6fc0")
    for x in range(x0 + 18, x1 - 12, 32):
        for y in (y0 + 11, y1 - 12):
            c.rect(x, y - 3, 1, 7, "#fff1c4")
            c.rect(x - 3, y, 7, 1, "#fff1c4")
            c.rect(x - 1, y - 1, 3, 3, "#ffd66b")
    # lòng bến: nhựa đường, vạch vàng, mép bục đón khách
    c.rect(53 * T - 4, 50 * T + 6, 7 * T + 8, 17 * T, "#8e89a6")
    for _ in range(260):
        c.rect(53 * T + rnd.randrange(7 * T), 50 * T + 8 + rnd.randrange(17 * T - 4), 2, 1, "#827d9a")
    for x in (53 * T - 6, 60 * T + 2):
        for y in range(50 * T + 6, 67 * T + 6, 12):
            c.rect(x, y, 4, 7, "#ffd04f")
    for y in (50 * T + 3, 67 * T + 5):
        c.rect(53 * T - 6, y, 7 * T + 12, 3, "#ffd04f")
    for ty in (52, 57, 62):                                      # ô đỗ của từng xe
        c.rect(53 * T + 4, ty * T - 6, 6 * T + 4, 2, "#e9e1ea")
    # vạch chờ trước cửa bến
    for k in range(5):
        c.rect(55 * T + 8 + k * 14, 48 * T + 4, 8, 3, "#ffd04f")
    # cánh hoa rụng dưới vườn
    for _ in range(90):
        x, y = 1 * T + rnd.randrange(14 * T), 21 * T + rnd.randrange(5 * T)
        if at(x // T, y // T) == "grass":
            c.rect(x, y, 2, 1, rnd.choice(["#ffd9e0", "#ffb9cb"]))


def roads(c, w, h, at):
    """Vạch đường: ngang hay dọc tuỳ đoạn, ngã tư để trống, lề đá ở mọi mép giáp vỉa hè."""
    def run(x, y, dx, dy):
        n = 0
        for s in (1, -1):
            k = 1
            while at(x + dx * s * k, y + dy * s * k) in ROADS:
                k, n = k + 1, n + 1
        return n + 1

    for y in range(h):
        for x in range(w):
            kind = at(x, y)
            if kind not in ROADS:
                continue
            px, py = x * T, y * T
            across, down = run(x, y, 1, 0), run(x, y, 0, 1)
            crosswise = across > 3 and down > 3
            horizontal = across >= down
            edges = [at(x + dx, y + dy) not in ROADS + (None,) for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0))]
            top, bottom, left, right = edges
            if kind == "crossing" and not crosswise:
                if horizontal:                                   # qua đường ngang: người đi bắc nam, sọc dọc
                    for i in (1, 9):
                        c.rect(px + i, py + (4 if top else 0), 6, T - (4 if top else 0) - (3 if bottom else 0), "#efe8ee")
                else:                                            # qua đường dọc: người đi đông tây, sọc ngang
                    for j in (1, 9):
                        c.rect(px + (4 if left else 0), py + j, T - (4 if left else 0) - (4 if right else 0), 6, "#efe8ee")
            elif kind == "road" and not crosswise:
                if horizontal and top and x % 2 == 0:
                    c.rect(px + 2, py + T - 1, 11, 2, "#e9e1ea")
                if not horizontal and left and y % 2 == 0:
                    c.rect(px + T - 1, py + 2, 2, 11, "#e9e1ea")
            if top:
                c.rect(px, py, T, 2, KERB)
                c.rect(px, py + 2, T, 1, LN)
            if bottom:
                c.rect(px, py + T - 3, T, 3, KERB)
                c.rect(px, py + T - 1, T, 1, "#9a89a0")
            if left:
                c.rect(px, py, 2, T, KERB)
                c.rect(px + 2, py, 1, T, LN)
            if right:
                c.rect(px + T - 3, py, 3, T, KERB)
                c.rect(px + T - 1, py, 1, T, "#9a89a0")


def draw_ground(c, area):
    w, h, at = names(area)
    rnd = random.Random(7)
    painters = {"road": road, "crossing": road, "grass": grass, "park_path": park_path}
    for y in range(h):
        for x in range(w):
            kind = at(x, y)
            if kind in ("pavement", "building_lot"):
                PAVERS[district(x, y)](c, x, y, rnd)
            elif kind == "hedge":
                # giữa các nhà ở là vườn rào thấp, chỗ khác là bờ cây
                if district(x, y) == "residential" and 4 <= y <= 15 and x >= 1:
                    picket(c, x, y, rnd, at(x, y + 1) != "hedge")
                else:
                    hedge(c, x, y, rnd)
            elif kind != "roof":
                painters[kind](c, x, y, rnd)
    skyline(c, w * T, 3 * T)

    block_zones(c, at, rnd)
    district_marks(c, at, rnd)
    roads(c, w, h, at)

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
            if at(x, y) == "hedge" and at(x, y + 1) not in ("hedge", "building_lot", None):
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
