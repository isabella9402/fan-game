"""Cắt hai font (OFL 1.1) theo đúng chữ có trong game, cộng Latin cơ bản và dấu câu.

Galmuri11 cho tiếng Anh, Dongle cho tiếng Hàn (ở chế độ tiếng Hàn mọi chữ đều bằng Dongle nên
cả hai cùng một bộ chữ). Chữ lấy từ content/walk/bubbles.json và chữ giao diện của trang đi thử.
"""
import json
import shutil

UI_SOURCE = "src/walk/strings.ts"
PUNCT = "\u2018\u2019\u201c\u201d\u2026\u2013\u2014\u00b7\u2605"   # \u2605: ngôi sao ở dòng gợi ý
# (file gốc trong art/fonts, file giấy phép, file xuất ra)
FONTS = (
    ("Galmuri11.woff2", "LICENSE-Galmuri.txt", "galmuri11-walk.woff2"),
    ("Dongle-Regular.ttf", "LICENSE-Dongle.txt", "dongle-walk.woff2"),
)
# Dongle không ghi giấy phép trong font, nên ghi thêm vào bản cắt
OFL = "This Font Software is licensed under the SIL Open Font License, Version 1.1. https://openfontlicense.org"


def wanted(root):
    lines = json.loads((root / "content" / "walk" / "bubbles.json").read_text(encoding="utf-8"))
    used = "".join(line["en"] + line["ko"] for line in lines)
    ui = root / UI_SOURCE
    if ui.exists():
        used += "".join(c for c in ui.read_text(encoding="utf-8") if ord(c) > 0x7F)
    basic = "".join(chr(c) for c in range(0x20, 0x7F))
    return "".join(sorted(set(used + basic + PUNCT)))


def build(root, assets):
    from fontTools import subset                  # chỉ cần khi xuất, không cần cho --check
    from fontTools.ttLib import TTFont

    text = wanted(root)
    outputs = []
    for source, licence, name in FONTS:
        font = TTFont(root / "art" / "fonts" / source, recalcTimestamp=False)
        missing = [c for c in text if ord(c) not in font.getBestCmap()]
        if missing:
            raise SystemExit(f"{source} thiếu chữ: {''.join(missing)!r}")
        if not font["name"].getDebugName(13):
            font["name"].setName(OFL, 13, 3, 1, 0x409)
        options = subset.Options()
        options.flavor = "woff2"
        options.name_IDs = ["*"]                  # giữ bản quyền và giấy phép trong font
        options.name_languages = ["*"]
        options.layout_features = ["*"]
        options.recalc_timestamp = False
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(text=text)
        subsetter.subset(font)
        out = assets / "fonts" / name
        font.flavor = "woff2"
        font.save(out)
        shutil.copyfile(root / "art" / "fonts" / licence, assets / "fonts" / licence)
        outputs.append(out)
    return outputs
