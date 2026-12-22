"""Vẽ lại toàn bộ ảnh ý tưởng: python art/concept/make.py (chạy ở đâu cũng cho cùng kết quả)."""
import os
import sys

sys.dont_write_bytecode = True
from PIL import Image

from bedroom import COZY, NEON, bedroom
from chars import CH, CW, FRIENDS, IDOLS, PLAYER, silhouette, sprite
from outdoor import concert, street
from pixel import Canvas, rgb, save_scaled, text_width

HERE = os.path.dirname(os.path.abspath(__file__))
PHONE = (780, 1688)          # khung 390x844 ở 2x; pixel gốc 130x282, phóng 6 lần


def out(name):
    return os.path.join(HERE, name)


def scaled(img, k):
    return img.resize((img.width * k, img.height * k), Image.NEAREST)


def label(img, cx, y, text, color="#3a2440", scale=2, font="s"):
    w, h = text_width(text, font), 5 if font == "s" else 7
    c = Canvas(w, h)
    c.text(0, 0, text, color, font)
    img.alpha_composite(scaled(c.img, scale), (cx - w * scale // 2, y))


def figure(img, x, feet_y, s, direction="down", frame=0, big=4):
    """Một nhân vật phóng to, kèm bản kích thước gốc đứng cạnh."""
    sp = sprite(s, direction, frame)
    img.alpha_composite(scaled(sp, big), (x, feet_y - 38 * big))
    img.alpha_composite(sp, (x + CW * big + 4, feet_y - 38))


def panel(img, y, h, title, fill="#fbf4ea"):
    c = Canvas(img.width, h)
    c.round(10, 0, img.width - 20, h, 10, fill, "#3a2440")
    img.alpha_composite(c.img, (0, y))
    label(img, img.width // 2, y + 10, title, scale=3)


def sheet():
    img = Image.new("RGBA", (800, 1190), rgb("#cdbfe0"))
    label(img, 400, 16, "CHARACTER SHEET", scale=4, font="b")
    label(img, 400, 52, "EACH ONE BIG (4X) AND AT NATIVE SIZE", scale=2)

    panel(img, 72, 424, "PLAYER FAN - 4 WAYS, 2 WALK FRAMES")
    for i, d in enumerate(("down", "left", "right", "up")):
        x = 40 + i * 186
        label(img, x + 52, 100, d.upper())
        for f in (1, 2):
            figure(img, x, 100 + f * 184, PLAYER, d, f)
            label(img, x + 52, 100 + f * 184 + 10, "STEP " + str(f), "#8a7a96")

    panel(img, 508, 226, "FANDOM FRIENDS")
    for i, (n, s) in enumerate(FRIENDS):
        x = 108 + i * 230
        figure(img, x, 700, s)
        label(img, x + 52, 710, n)

    panel(img, 746, 226, "NOCTAVE - STAGE SPRITES", "#e6dcf6")
    for i, (n, s) in enumerate(IDOLS):
        x = 30 + i * 152
        c = Canvas(130, 14)
        c.ellipse(4, 0, 100, 14, "#b9a5e4")
        img.alpha_composite(c.img, (x, 929))
        figure(img, x, 938, s)
        label(img, x + 52, 950, n)

    panel(img, 984, 194, "BLACK FILL: CAN YOU TELL THEM APART?")
    for i, (n, s) in enumerate([("YOU", PLAYER)] + FRIENDS + IDOLS):
        x = 24 + i * 85
        img.alpha_composite(scaled(silhouette(sprite(s)), 3), (x, 1152 - 38 * 3))
        label(img, x + 39, 1158, n)
    img.convert("RGB").save(out("05_characters.png"), optimize=True)


def compare(a, b):
    """Hai phương án phòng ngủ đặt cạnh nhau, đúng cỡ 390x844 (CSS px)."""
    img = Image.new("RGBA", (810, 900), rgb("#ffffff"))
    for i, (c, name) in enumerate(((a, "1  COZY PASTEL"), (b, "2  NIGHT NEON"))):
        x = 10 + i * 400
        img.alpha_composite(scaled(c.img, 3).crop((0, 0, 390, 844)), (x, 46))
        label(img, x + 195, 12, name, scale=4)
    img.convert("RGB").save(out("00_bedroom_compare.png"), optimize=True)


def main():
    a, b = bedroom(COZY), bedroom(NEON)
    for name, canvas in (("01_bedroom_v1_cozy.png", a), ("02_bedroom_v2_neon.png", b),
                         ("03_street.png", street()), ("04_concert_dusk.png", concert())):
        save_scaled(canvas, out(name), 6, crop=PHONE)
    compare(a, b)
    sheet()
    for f in sorted(os.listdir(HERE)):
        if f.endswith(".png"):
            with Image.open(out(f)) as im:
                print(f, im.size, os.path.getsize(out(f)) // 1024, "KB")


if __name__ == "__main__":
    main()
