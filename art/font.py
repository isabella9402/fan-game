"""Cắt Galmuri11 (OFL 1.1) theo đúng chữ có trong game, cộng Latin cơ bản và dấu câu.

Chữ lấy từ content/walk/bubbles.json và chữ giao diện của trang đi thử (cũng dùng font này).
"""
import json
import shutil

from fontTools import subset
from fontTools.ttLib import TTFont

UI_SOURCE = "src/walk/strings.ts"
PUNCT = "\u2018\u2019\u201c\u201d\u2026\u2013\u2014\u00b7"


def wanted(root):
    lines = json.loads((root / "content" / "walk" / "bubbles.json").read_text(encoding="utf-8"))
    used = "".join(line["en"] + line["ko"] for line in lines)
    ui = root / UI_SOURCE
    if ui.exists():
        used += "".join(c for c in ui.read_text(encoding="utf-8") if ord(c) > 0x7F)
    basic = "".join(chr(c) for c in range(0x20, 0x7F))
    return "".join(sorted(set(used + basic + PUNCT)))


def build(root, assets):
    text = wanted(root)
    source = root / "art" / "fonts" / "Galmuri11.woff2"
    font = TTFont(source, recalcTimestamp=False)
    missing = [c for c in text if ord(c) not in font.getBestCmap()]
    if missing:
        raise SystemExit(f"Galmuri11 thiếu chữ: {''.join(missing)!r}")
    options = subset.Options()
    options.flavor = "woff2"
    options.name_IDs = ["*"]                      # giữ bản quyền và giấy phép trong font
    options.name_languages = ["*"]
    options.layout_features = ["*"]
    options.recalc_timestamp = False
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    out = assets / "fonts" / "galmuri11-walk.woff2"
    font.flavor = "woff2"
    font.save(out)
    shutil.copyfile(root / "art" / "fonts" / "LICENSE-Galmuri.txt", assets / "fonts" / "LICENSE-Galmuri.txt")
    return out
