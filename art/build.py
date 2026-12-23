"""Xuất toàn bộ tranh thật của khu phố:  python art/build.py
Kiểm xem src/assets có cũ so với nguồn không (chỉ cần Python):  python art/build.py --check

Đọc content/areas/*.json và content/walk/*.json, ghi vào src/assets/ và art/preview/.
Cần Pillow, fontTools và brotli (pip install pillow fonttools brotli). Chạy lại cho đúng kết quả cũ.
"""
import hashlib
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "src" / "assets"
PREVIEW = ROOT / "art" / "preview"
FRAMES = [(d, f) for d in ("down", "right", "up") for f in (0, 1, 2)]
FOOT_IN_TILE = 13
# Độ đậm tối đa của lớp che: người đứng sau còn khoảng 60% độ rõ. Không ai đứng sau thì lớp che
# trùng màu nền nên nhìn y như cũ.
SEE_THROUGH = 100
# tấm lớn, đậm hoặc nhiều hình: trong hơn nữa, không thì người đứng sau lẫn vào hình vẽ
THINNER = {"ad_screen": 65, "big_screen": 75, "notice_board": 75, "banner_stand": 75, "birthday_poster": 75}


def load_drawing():
    """Nạp Pillow và các file vẽ; để riêng cho --check chạy được trên máy không có Pillow."""
    global Image, chars, Canvas, draw_ground, T, FRONTS, PROPS, VARIANTS, interiors
    from PIL import Image

    import chars
    from fronts import FRONTS as OLD_FRONTS
    from fronts_town import FRONTS_TOWN
    from ground import T, draw_ground
    import interiors
    from pixel import Canvas
    from props import PROPS as OLD_PROPS
    from props_town import NEW, VARIANTS

    FRONTS = {**{name: [f] for name, f in OLD_FRONTS.items()}, **FRONTS_TOWN}
    PROPS = {**OLD_PROPS, **NEW, **interiors.PROPS}


def people_sheet():
    img = Image.new("RGBA", (chars.CW * len(FRAMES), chars.CH * len(chars.SHEET)), (0, 0, 0, 0))
    for row, (_, spec) in enumerate(chars.SHEET):
        for col, (d, f) in enumerate(FRAMES):
            img.paste(chars.sprite(spec, d, f), (col * chars.CW, row * chars.CH))
    return img


def footprint(prop):
    w, h = prop.get("solid", [1, 1])
    return prop["at"][0], prop["at"][1], w, h


def walkable_tiles(area):
    blocked = {(x, y) for y, row in enumerate(area["rows"]) for x, c in enumerate(row) if c in area["solid"]}
    for p in area["props"]:
        if "solid" in p:
            x, y, w, h = footprint(p)
            blocked |= {(x + i, y + j) for i in range(w) for j in range(h)}
    return [(x, y) for y, row in enumerate(area["rows"]) for x in range(len(row)) if (x, y) not in blocked]


def bake(area, head_row):
    """Nền (mọi thứ) và lớp che người.

    Một điểm ảnh của đồ vật vào lớp che khi nó cao hơn đầu người đứng ngay phía trước (nên người
    phía trước không bao giờ bị che) và có chỗ đứng phía sau với tới được.
    """
    width, height = len(area["rows"][0]) * T, len(area["rows"]) * T
    base = Canvas(width, height)
    interiors.GROUNDS.get(area["id"], draw_ground)(base, area)
    over = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    open_tiles = walkable_tiles(area)

    items, seen = [], {}
    for i, p in enumerate(area["props"]):
        art = p["art"]
        nth = seen[art] = seen.get(art, -1) + 1
        x, y, w, h = footprint(p)
        if art in FRONTS:
            img = FRONTS[art][nth % len(FRONTS[art])]()
            it = dict(img=img, shadow=None, flat=False, overhead=False, center=False)
        else:
            it = (VARIANTS[art][nth % len(VARIANTS[art])] if art in VARIANTS else PROPS[art])()
        img = it["img"]
        left = x * T + ((w * T - img.width) // 2 if it["center"] else 0)
        bottom = (y + h) * T
        items.append(((0 if it["flat"] else 1, bottom, i), p, it, left, bottom - img.height, y + h - 1))

    for _, p, it, left, top, last_row in sorted(items, key=lambda e: e[0]):
        img = it["img"]
        if it["shadow"]:
            sw, sh = it["shadow"]
            fx, _, fw, _ = footprint(p)
            base.shadow(fx * T + fw * T // 2 if it["center"] else left + img.width // 2, top + img.height - 2, sw, sh, 0.26)
        base.paste(img, left, top)
        if it["flat"]:
            continue
        # chỗ người đứng sau (hoặc ngang) đồ này có thể chồng lên
        reach = Image.new("1", img.size, 0)
        for tx, ty in open_tiles:
            if ty <= last_row and abs(tx * T - left - img.width // 2) <= img.width // 2 + 2 * T:
                x0 = tx * T + 8 - chars.CX - left
                y0 = ty * T + FOOT_IN_TILE - chars.FEET + head_row - top
                x1, y1 = x0 + chars.CW, ty * T + FOOT_IN_TILE + 2 - top
                if x1 > 0 and y1 > 0 and x0 < img.width and y0 < img.height:
                    reach.paste(1, (max(0, x0), max(0, y0), min(img.width, x1), min(img.height, y1)))
        cut = img.height if it["overhead"] else (last_row * T + T + FOOT_IN_TILE - chars.FEET + head_row) - top
        src, mask = img.load(), reach.load()
        for y in range(img.height):
            for x in range(img.width):
                r, g, b, a = src[x, y]
                ax, ay = left + x, top + y
                if a == 0 or not (0 <= ax < width and 0 <= ay < height):
                    continue
                if y < cut and mask[x, y]:
                    over.putpixel((ax, ay), (r, g, b, min(a, THINNER.get(p["art"], SEE_THROUGH))))
                elif over.getpixel((ax, ay))[3]:
                    over.putpixel((ax, ay), (0, 0, 0, 0))          # đồ phía trước đã che chỗ này
    return base.img, over


def digest(path):
    data = path.read_bytes()
    if path.suffix in (".py", ".json", ".ts", ".txt"):
        data = data.replace(b"\r\n", b"\n")                        # Windows đổi xuống dòng
    return hashlib.sha256(data).hexdigest()


def rel(path):
    return path.relative_to(ROOT).as_posix()


def sources():
    """Những gì làm đổi file trong src/assets (preview.py và cast.json chỉ đổi ảnh xem thử)."""
    import font

    areas = sorted((ROOT / "content" / "areas").glob("*.json"))
    inputs = sorted(p for p in (ROOT / "art").glob("*.py") if p.name != "preview.py")
    inputs += sorted((ROOT / "art" / "fonts").glob("*")) + areas
    inputs += [p for p in (ROOT / "content" / "walk" / "bubbles.json", ROOT / font.UI_SOURCE) if p.exists()]
    return areas, inputs


def check():
    """Trả về danh sách file lệch so với manifest.json (rỗng là còn mới)."""
    path = ASSETS / "manifest.json"
    if not path.exists():
        return [rel(path)]
    manifest = json.loads(path.read_text(encoding="utf-8"))
    now = {rel(p): digest(p) for p in sources()[1]}
    stale = sorted(k for k in now.keys() | manifest["inputs"].keys() if now.get(k) != manifest["inputs"].get(k))
    for name, want in manifest["outputs"].items():
        if not (ROOT / name).exists() or digest(ROOT / name) != want:
            stale.append(name)
    return stale


def main():
    if "--check" in sys.argv[1:]:
        stale = check()
        if stale:
            print("src/assets is stale, run: python art/build.py")
            for name in stale:
                print("  changed:", name)
            sys.exit(1)
        print("src/assets is up to date")
        return

    load_drawing()
    import font
    import items
    import preview

    for d in (ASSETS / "area", ASSETS / "chars", ASSETS / "fonts", PREVIEW):
        d.mkdir(parents=True, exist_ok=True)

    sheet = people_sheet()
    sheet.save(ASSETS / "chars" / "street.png", optimize=True)
    head_row = min(sheet.crop((0, r * chars.CH, sheet.width, (r + 1) * chars.CH)).getbbox()[1]
                   for r in range(len(chars.SHEET)))
    outputs = [ASSETS / "chars" / "street.png"]

    areas, inputs = sources()
    for path in areas:
        area = json.loads(path.read_text(encoding="utf-8"))
        base, over = bake(area, head_row)
        for img, name in ((base.convert("RGB"), f"{area['id']}.png"), (over, f"{area['id']}.over.png")):
            img.save(ASSETS / "area" / name, optimize=True)
            outputs.append(ASSETS / "area" / name)
        preview.make(area, base, over, sheet)

    outputs.extend(items.build(ASSETS))
    outputs.extend(interiors.build(ASSETS))
    preview.stage3(ASSETS)
    outputs.extend(font.build(ROOT, ASSETS))

    manifest = {
        "note": "python art/build.py. sha256; .py .json .ts .txt are hashed with CRLF read as LF.",
        "inputs": {rel(p): digest(p) for p in inputs},
        "outputs": {rel(p): digest(p) for p in outputs},
    }
    (ASSETS / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")
    for p in outputs:
        print(f"{rel(p):40} {p.stat().st_size / 1024:6.1f} KB")


if __name__ == "__main__":
    main()
