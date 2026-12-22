"""HUD mẫu: thanh tên stage, dòng mục tiêu, nút điện thoại, bong bóng thoại."""
from pixel import dark, light, text_width

PAPER, INK = "#fff6e6", "#3a2440"


def skin_of(t):
    if t["name"] == "neon":
        return dict(bg="#171040", edge="#ff4fc3", ink="#fdf6ff", chip="#4ff5d2", chipink="#0b0720",
                    goalbg="#120c34", goaledge="#7c8cff", shadow="#0b0720")
    return dict(bg=PAPER, edge=INK, ink=INK, chip="#ff8fa3", chipink="#ffffff",
                goalbg="#fdeacb", goaledge=INK, shadow="#3a2440")


def panel(c, x, y, w, h, bg, edge, r=3):
    c.blend(x + 1, y + 2, w, h - 1, "#140a20", 0.35)
    c.round(x, y, w, h, r, bg, edge)


def star(c, x, y, col):
    for j, row in enumerate(("..#..", ".###.", "#####", ".###.", ".#.#.")):
        for i, v in enumerate(row):
            if v == "#":
                c.rect(x + i, y + j, 1, 1, col)


def hud(c, t, num, title, goal):
    s = skin_of(t)
    # chừa 16px trên cùng cho tai thỏ iPhone (47 px CSS)
    panel(c, 3, 17, 124, 15, s["bg"], s["edge"])
    c.round(5, 19, 31, 11, 2, s["chip"])
    c.text(7, 22, "STAGE " + num, s["chipink"])
    c.text(40, 21, title, s["ink"], "b")
    panel(c, 3, 34, 124, 11, s["goalbg"], s["goaledge"], 2)
    star(c, 7, 37, "#ffb02e")
    c.text(15, 37, goal, s["ink"])


def phone_button(c, t, x, y, badge=0):
    s = skin_of(t)
    panel(c, x, y, 23, 23, s["bg"], s["edge"], 6)
    c.round(x + 7, y + 4, 10, 15, 2, s["ink"])
    c.rect(x + 8, y + 6, 8, 10, "#8fd3e8")
    c.rect(x + 9, y + 7, 6, 3, "#ffffff")
    c.rect(x + 9, y + 11, 6, 1, "#ff8fa3")
    c.rect(x + 9, y + 13, 4, 1, "#ff8fa3")
    c.rect(x + 11, y + 17, 2, 1, s["bg"])
    if badge:
        c.round(x + 16, y - 3, 10, 10, 4, "#ff4f6d", s["edge"])
        c.text(x + 20, y - 1, str(badge), "#ffffff")


def bang(c, x, y, t):
    """Dấu chấm than báo chỗ bấm được."""
    s = skin_of(t)
    c.round(x - 5, y - 6, 11, 13, 3, s["bg"], s["edge"])
    c.rect(x, y - 3, 1, 5, "#ff4f6d")
    c.rect(x, y + 3, 1, 2, "#ff4f6d")
    c.rect(x - 1, y - 3, 1, 4, "#ff4f6d")
    c.rect(x - 1, y + 3, 1, 2, "#ff4f6d")
    c.rect(x - 1, y + 7, 3, 1, s["edge"])
    c.rect(x, y + 8, 1, 1, s["edge"])


def bubble(c, cx, bottom, lines, tail_x):
    w = max(text_width(s) for s in lines) + 9
    h = len(lines) * 7 + 6
    x = max(2, min(c.w - w - 2, cx - w // 2))
    y = bottom - h - 4
    panel(c, x, y, w, h, "#ffffff", INK)
    for k, (dw, yy) in enumerate(((7, 0), (5, 1), (3, 2), (1, 3))):
        c.rect(tail_x - dw // 2 - 1, y + h - 1 + yy, dw + 2, 1, INK)
        c.rect(tail_x - dw // 2, y + h - 1 + yy, dw, 1, "#ffffff")
    for i, s in enumerate(lines):
        c.text(x + 5, y + 4 + i * 7, s, INK)
