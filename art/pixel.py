"""Đồ nghề vẽ pixel: khung, khối, quầng sáng, viền và hai bộ chữ bitmap tự vẽ."""
import math
from PIL import Image, ImageDraw


def rgb(c, a=255):
    if isinstance(c, str):
        c = c.lstrip("#")
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)
    if len(c) == 3:
        return (c[0], c[1], c[2], a)
    return tuple(c)


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)


def dark(c, t=0.25):
    return mix(c, "#1a1030", t)


def light(c, t=0.25):
    return mix(c, "#fff6e8", t)


class Canvas:
    def __init__(self, w, h, bg=(0, 0, 0, 0)):
        self.w, self.h = w, h
        self.img = Image.new("RGBA", (w, h), rgb(bg))
        self.d = ImageDraw.Draw(self.img)

    # --- khối cơ bản (toạ độ x, y, rộng, cao) ---
    def rect(self, x, y, w, h, c):
        if w > 0 and h > 0:
            self.d.rectangle([x, y, x + w - 1, y + h - 1], fill=rgb(c))

    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((x, y), rgb(c))

    def line(self, x0, y0, x1, y1, c):
        self.d.line([x0, y0, x1, y1], fill=rgb(c))

    def round(self, x, y, w, h, r, fill, outline=None):
        self.d.rounded_rectangle(
            [x, y, x + w - 1, y + h - 1], radius=r, fill=rgb(fill),
            outline=rgb(outline) if outline else None)

    def box(self, x, y, w, h, fill, outline, r=0):
        if r:
            self.round(x, y, w, h, r, fill, outline)
        else:
            self.rect(x, y, w, h, outline)
            self.rect(x + 1, y + 1, w - 2, h - 2, fill)

    def ellipse(self, x, y, w, h, c, outline=None):
        self.d.ellipse([x, y, x + w - 1, y + h - 1], fill=rgb(c) if c else None,
                       outline=rgb(outline) if outline else None)

    def poly(self, pts, c, outline=None):
        self.d.polygon(pts, fill=rgb(c), outline=rgb(outline) if outline else None)

    # --- trong suốt, bóng, sáng ---
    def over(self, layer, x, y):
        """Ghép một mảnh nhỏ lên khung tại (x, y), phần ngoài khung bỏ đi."""
        sx, sy = max(0, -x), max(0, -y)
        if sx < layer.width and sy < layer.height and x + sx < self.w and y + sy < self.h:
            self.img.alpha_composite(layer, (x + sx, y + sy), (sx, sy))

    def blend(self, x, y, w, h, c, a):
        self.over(Image.new("RGBA", (w, h), rgb(c)[:3] + (int(a * 255),)), x, y)

    def shadow(self, cx, cy, w, h, a=0.3):
        layer = Image.new("RGBA", (w + 1, h + 1), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse([0, 0, w // 2 + (w - 1) // 2, h // 2 + (h - 1) // 2],
                                      fill=(30, 14, 50, int(a * 255)))
        self.over(layer, cx - w // 2, cy - h // 2)

    def tint(self, c, a):
        """Nhân màu cả khung (ánh đêm)."""
        c = rgb(c)
        p = self.img.load()
        for y in range(self.h):
            for x in range(self.w):
                r, g, b, al = p[x, y]
                p[x, y] = (round(r * (1 - a + a * c[0] / 255)), round(g * (1 - a + a * c[1] / 255)),
                           round(b * (1 - a + a * c[2] / 255)), al)

    def glow(self, cx, cy, rx, color, strength, ry=None, steps=4):
        """Quầng sáng chia bậc (screen blend) để vẫn là pixel art."""
        ry = ry or rx
        c = rgb(color)
        p = self.img.load()
        for y in range(max(0, cy - ry), min(self.h, cy + ry + 1)):
            for x in range(max(0, cx - rx), min(self.w, cx + rx + 1)):
                d = math.hypot((x - cx) / rx, (y - cy) / ry)
                if d >= 1:
                    continue
                k = math.ceil((1 - d) * steps) / steps * strength
                r, g, b, al = p[x, y]
                p[x, y] = (round(255 - (255 - r) * (1 - c[0] / 255 * k)),
                           round(255 - (255 - g) * (1 - c[1] / 255 * k)),
                           round(255 - (255 - b) * (1 - c[2] / 255 * k)), al)

    def paste(self, img, x, y):
        self.over(img, x, y)

    def text(self, x, y, s, color, font="s", shadow=None, scale=1):
        if shadow:
            self.text(x + scale, y + scale, s, shadow, font, None, scale)
        glyphs = FONT_S if font == "s" else FONT_B
        for ch in s.upper():
            g = glyphs.get(ch, glyphs["?"])
            for j, row in enumerate(g):
                for i, v in enumerate(row):
                    if v == "#":
                        self.rect(x + i * scale, y + j * scale, scale, scale, color)
            x += (len(g[0]) + 1) * scale


def text_width(s, font="s", scale=1):
    glyphs = FONT_S if font == "s" else FONT_B
    return (sum(len(glyphs.get(c, glyphs["?"])[0]) + 1 for c in s.upper()) - 1) * scale


def outline(img, color, inner=False):
    """Thêm viền 1px quanh hình (4 hướng)."""
    out = img.copy()
    a = img.load()
    o = out.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            if a[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and a[nx, ny][3] == 255:
                        o[x, y] = rgb(color)
                        break
    return out


def save_scaled(canvas, path, scale, crop=None):
    img = canvas.img.resize((canvas.w * scale, canvas.h * scale), Image.NEAREST)
    if crop:
        img = img.crop((0, 0, crop[0], crop[1]))
    img.convert("RGB").save(path, optimize=True)


def _font(src):
    return {k: v.split("/") for k, v in src.items()}


# Bộ nhỏ 3x5 (M, N, W rộng hơn cho dễ đọc)
FONT_S = _font({
    "A": ".#./#.#/###/#.#/#.#", "B": "##./#.#/##./#.#/##.", "C": ".##/#../#../#../.##",
    "D": "##./#.#/#.#/#.#/##.", "E": "###/#../##./#../###", "F": "###/#../##./#../#..",
    "G": ".##/#../#.#/#.#/.##", "H": "#.#/#.#/###/#.#/#.#", "I": "###/.#./.#./.#./###",
    "J": "..#/..#/..#/#.#/.#.", "K": "#.#/#.#/##./#.#/#.#", "L": "#../#../#../#../###",
    "M": "#...#/##.##/#.#.#/#...#/#...#", "N": "#..#/##.#/#.##/#..#/#..#",
    "O": ".#./#.#/#.#/#.#/.#.", "P": "##./#.#/##./#../#..", "Q": ".#./#.#/#.#/##./.##",
    "R": "##./#.#/##./#.#/#.#", "S": ".##/#../.#./..#/##.", "T": "###/.#./.#./.#./.#.",
    "U": "#.#/#.#/#.#/#.#/###", "V": "#.#/#.#/#.#/.#./.#.", "W": "#...#/#...#/#.#.#/##.##/#...#",
    "X": "#.#/#.#/.#./#.#/#.#", "Y": "#.#/#.#/.#./.#./.#.", "Z": "###/..#/.#./#../###",
    "0": "###/#.#/#.#/#.#/###", "1": ".#./##./.#./.#./###", "2": "##./..#/.#./#../###",
    "3": "##./..#/.#./..#/##.", "4": "#.#/#.#/###/..#/..#", "5": "###/#../##./..#/##.",
    "6": ".##/#../###/#.#/###", "7": "###/..#/.#./.#./.#.", "8": "###/#.#/###/#.#/###",
    "9": "###/#.#/###/..#/##.", " ": "../../../../..", ":": "./#/./#/.", ".": "./././././#"[2:],
    "!": "#/#/#/./#", "?": "##./..#/.#./.../.#.", "/": "..#/..#/.#./#../#..", "-": ".../.../###/.../...",
    ",": "../../../.#/#.", "'": "#/#/././.", "+": ".../.#./###/.#./...", "x": "#.#/#.#/.#./#.#/#.#",
    "&": ".#./#.#/.#./#.#/.##", "(": ".#/#./#./#./.#", ")": "#./.#/.#/.#/#.",
})

# Bộ lớn 5x7 cho tiêu đề
FONT_B = _font({
    "A": ".###./#...#/#...#/#####/#...#/#...#/#...#", "B": "####./#...#/#...#/####./#...#/#...#/####.",
    "C": ".###./#...#/#..../#..../#..../#...#/.###.", "D": "####./#...#/#...#/#...#/#...#/#...#/####.",
    "E": "#####/#..../#..../####./#..../#..../#####", "F": "#####/#..../#..../####./#..../#..../#....",
    "G": ".###./#...#/#..../#.###/#...#/#...#/.###.", "H": "#...#/#...#/#...#/#####/#...#/#...#/#...#",
    "I": "###/.#./.#./.#./.#./.#./###", "J": "..###/...#./...#./...#./...#./#..#./.##..",
    "K": "#...#/#..#./#.#../##.../#.#../#..#./#...#", "L": "#..../#..../#..../#..../#..../#..../#####",
    "M": "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#", "N": "#...#/##..#/##..#/#.#.#/#..##/#..##/#...#",
    "O": ".###./#...#/#...#/#...#/#...#/#...#/.###.", "P": "####./#...#/#...#/####./#..../#..../#....",
    "Q": ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#", "R": "####./#...#/#...#/####./#.#../#..#./#...#",
    "S": ".####/#..../#..../.###./....#/....#/####.", "T": "#####/..#../..#../..#../..#../..#../..#..",
    "U": "#...#/#...#/#...#/#...#/#...#/#...#/.###.", "V": "#...#/#...#/.#.#./.#.#./.#.#./..#../..#..",
    "W": "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#", "X": "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
    "Y": "#...#/#...#/.#.#./..#../..#../..#../..#..", "Z": "#####/....#/...#./..#../.#.../#..../#####",
    "0": ".###./#...#/#..##/#.#.#/##..#/#...#/.###.", "1": ".#./##./.#./.#./.#./.#./###",
    "2": ".###./#...#/....#/...#./..#../.#.../#####", "3": "####./....#/....#/.###./....#/....#/####.",
    "4": "...#./..##./.#.#./#..#./#####/...#./...#.", "5": "#####/#..../####./....#/....#/#...#/.###.",
    "6": ".###./#..../#..../####./#...#/#...#/.###.", "7": "#####/....#/...#./..#../.#.../.#.../.#...",
    "8": ".###./#...#/#...#/.###./#...#/#...#/.###.", "9": ".###./#...#/#...#/.####/....#/....#/.###.",
    " ": ".../.../.../.../.../.../...", "!": "#/#/#/#/#/./#", "?": ".###./#...#/....#/...#./..#../...../..#..",
    ".": "././././././#", ":": "././#/././#/.", "-": "..../..../..../####/..../..../....",
    "/": "....#/....#/...#./..#../.#.../#..../#....", "'": "#/#/./././././.",
})
