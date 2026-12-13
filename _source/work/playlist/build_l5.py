"""Build the L5 playlist files from the plain-text sources.

Source of truth (this folder):
  home_zh.txt / home_en.txt
  lao_zh.txt / lao_en.txt
  zhuang_zh.txt / zhuang_en.txt
  kaozheng_zh.txt / kaozheng_en.txt
  wendao_001_zh.txt / wendao_001_en.txt

Output (www-l5):
  src/playlist-home.js
  src/playlist-pieces.js

Does NOT touch G:\\OpenMythosData\\Websites\\www.
"""

import base64
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, r"G:\OpenMythosData\tools\pylibs")
from opencc import OpenCC

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "www-l5" / "src"
KEY = "jiangzhang.ca/dao".encode("utf-8")

ORIGINAL_TEXT_LINES = ("老子曰", "《老子》初始本")
HEADING_LINES = ("华夏古道溯源", "先秦经典考证", "智能追光 · 经典不朽", "何为道？", "滕王阁序", "德道经", "庄子", "中医之道", "黄帝内经·养生", "易经", "资治通鉴", "史记", "永乐大典")
SOURCE_NOTE = ("引自", "本站撰")
SEAL_HEADINGS = ("德道經",)
TRADITIONAL_FIXES = {"飄發": "飄髮", "道衝": "道沖", "併立": "並立", "瞭解": "了解", "益幹啟位": "益干啟位", "荃不察餘": "荃不察余", "歷數": "曆數", "遊士輔": "游士輔", "不準盜發": "不准盜發", "傳種放": "傳种放", "繫於末度": "係於末度", "鬥形": "斗形", "“鬥”字": "“斗”字", "虎、鬥": "虎、斗", "定歷": "定曆", "《系年》": "《繫年》", "這隻能": "這只能", "遊士賓客": "游士賓客"}
TO_TRADITIONAL = OpenCC("s2tw")
COLUMN_PIECES = {"问1": ("wendao_001_zh.txt", "wendao_001_en.txt")}


def read_lines(name):
    return [line for line in (HERE / name).read_text(encoding="utf-8").splitlines() if line.strip()]


def for_display(line):
    if line in HEADING_LINES:
        line = "" + line
    if line.startswith(SOURCE_NOTE):
        line = "\ue003" + line
    if line.startswith(ORIGINAL_TEXT_LINES):
        line = line.replace("“", "“").replace("”", "”")
        line = re.sub(".*?", lambda run: re.sub("[，。；：、？！]", "", run[0]), line)
    line = TO_TRADITIONAL.convert(line)
    for wrong, right in TRADITIONAL_FIXES.items():
        line = line.replace(wrong, right)
    if line[1:] in SEAL_HEADINGS:
        return "" + line[1:] + ""
    return line


def column_zh(lines):
    def traditional(run):
        text = TO_TRADITIONAL.convert(run[0])
        for wrong, right in TRADITIONAL_FIXES.items():
            text = text.replace(wrong, right)
        return text

    out = []
    for line in lines:
        for mark, code in (("### ", "\ue005"), ("## ", "\ue004"), ("# ", "\ue002")):
            if line.startswith(mark):
                out.append(code + line[len(mark):])
                break
        else:
            out.append(re.sub("\u201c[^\u201d]*\u201d", traditional, line))
    return out


def column_en(lines):
    out = []
    for line in lines:
        for mark, code in (("### ", "\ue005"), ("## ", "\ue004"), ("# ", "\ue002")):
            if line.startswith(mark):
                out.append(code + line[len(mark):])
                break
        else:
            out.append(line)
    return out


def essay_en(name):
    lines = read_lines(name)
    return ["\ue002" + lines[0], *lines[1:]]


def piece_en(name):
    lines = (HERE / name).read_text(encoding="utf-8").splitlines()
    return ["\ue002" + lines[0], "\ue003" + lines[1],
            *("\ue002" + line[2:] if line.startswith("# ") else line for line in lines[2:])]


def encode(value):
    raw = json.dumps(value, ensure_ascii=False).encode("utf-8")
    return base64.b64encode(bytes(b ^ KEY[i % len(KEY)] for i, b in enumerate(raw))).decode("ascii")


def main():
    # Home: one round, the site's own rewrite.
    home_zh = read_lines("home_zh.txt")
    home_en = read_lines("home_en.txt")
    playlist_zh = [[for_display(line) for line in home_zh]]
    playlist_en = [essay_en("home_en.txt")]

    shown = {}
    pieces_en = {}
    for name, file in (("老", "lao_zh.txt"), ("庄", "zhuang_zh.txt")):
        lines = read_lines(file)
        shown[name] = [for_display(lines[0]), *lines[1:]]

    shown["考"] = [for_display(line) for line in read_lines("kaozheng_zh.txt")]

    for name, (zh_file, en_file) in COLUMN_PIECES.items():
        zh, en = read_lines(zh_file), read_lines(en_file)
        if len(zh) != len(en):
            raise SystemExit(f"{name}: Chinese {len(zh)} lines, English {len(en)}")
        shown[name], pieces_en[name] = column_zh(zh), column_en(en)

    pieces_en = {
        "老": piece_en("lao_en.txt"),
        "庄": piece_en("zhuang_en.txt"),
        "考": essay_en("kaozheng_en.txt"),
        **pieces_en,
    }

    (OUT / "playlist-home.js").write_text(
        f'const PLAYLIST_CODE = "{encode(playlist_zh)}";\nconst PLAYLIST_EN_CODE = "{encode(playlist_en)}";\n\nexport {{ PLAYLIST_CODE, PLAYLIST_EN_CODE }};\n',
        encoding="utf-8", newline="\n")
    (OUT / "playlist-pieces.js").write_text(
        f'const PIECES_CODE = "{encode(shown)}";\nconst PIECES_EN_CODE = "{encode(pieces_en)}";\n\nexport {{ PIECES_CODE, PIECES_EN_CODE }};\n',
        encoding="utf-8", newline="\n")
    print(f"home {len(home_zh)} lines; pieces {len(shown)}; -> {OUT}")


if __name__ == "__main__":
    main()
