#!/usr/bin/env python3
"""
把得意黑（Smiley Sans，SIL OFL 1.1）裁剪为站点实际用到的字符，
生成 assets/fonts/wandian-display.woff2，并改名为「Wandian Display」。

用法：
    pip install fonttools brotli
    python3 scripts/subset-font.py --source /path/to/SmileySans-Oblique.ttf.woff2

说明：
- 扫描 index.html、site.webmanifest 与 assets/js 下的所有脚本，收集其中出现的字符；
- 额外补充 ASCII 与常用标点，保证动态生成的数字、计时与符号都有字形；
- 得意黑带有保留字体名（Reserved Font Name），裁剪属于修改版本，
  因此按 OFL 要求重命名内部字体名，不复用「Smiley / 得意黑」名称；
- 新增界面文案后重新运行本脚本即可，未收录的字符会回退到系统字体。
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "assets" / "fonts" / "wandian-display.woff2"
FAMILY = "Wandian Display"

EXTRA_CHARS = (
    " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`"
    "abcdefghijklmnopqrstuvwxyz{|}~"
    "×÷·—–…“”‘’「」『』《》〈〉【】、。，；：？！（）％＋－＝／～•→←↑↓★☆♥"
)


def collect_sources() -> list[Path]:
    files = [ROOT / "index.html", ROOT / "site.webmanifest"]
    files += sorted((ROOT / "assets" / "js").rglob("*.js"))
    return [path for path in files if path.exists()]


def collect_chars() -> set[str]:
    chars: set[str] = set(EXTRA_CHARS)
    for path in collect_sources():
        chars |= set(path.read_text(encoding="utf-8"))
    return {ch for ch in chars if ord(ch) >= 0x20 and ch not in "\u200b\ufeff"}


def rename_font(font) -> None:
    """按 OFL 对修改版本的要求重命名，保留版权、作者与许可信息。"""
    replacements = {
        1: FAMILY,
        2: "Regular",
        3: f"2.0.1;WD;WandianDisplay-Subset",
        4: FAMILY,
        6: "WandianDisplay-Regular",
        16: FAMILY,
        17: "Regular",
    }
    for record in font["name"].names:
        if record.nameID not in replacements:
            continue
        text = replacements[record.nameID]
        try:
            record.string = text.encode(record.getEncoding())
        except Exception:
            record.string = text.encode("utf-16-be")


def main() -> int:
    parser = argparse.ArgumentParser(description="Subset and rename Smiley Sans for 玩点 PLAYDOT")
    parser.add_argument("--source", required=True, help="得意黑完整字体路径（.ttf / .otf / .woff2）")
    parser.add_argument("--output", default=str(OUTPUT), help="输出 woff2 路径")
    args = parser.parse_args()

    source = Path(args.source)
    if not source.exists():
        print(f"找不到字体文件：{source}", file=sys.stderr)
        return 1

    try:
        from fontTools import subset
        from fontTools.ttLib import TTFont
    except ImportError:
        print("缺少 fonttools：请先执行 pip install fonttools brotli", file=sys.stderr)
        return 1

    chars = collect_chars()
    text = "".join(sorted(chars))
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)

    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.hinting = False
    options.desubroutinize = True

    font = subset.load_font(str(source), options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    rename_font(font)
    subset.save_font(font, str(output), options)

    # 校验覆盖情况
    saved = TTFont(str(output))
    cmap: set[int] = set()
    for table in saved["cmap"].tables:
        cmap |= set(table.cmap.keys())
    missing = sorted(ch for ch in chars if ord(ch) not in cmap)

    print(f"字符数：{len(chars)}，字形数：{len(cmap)}")
    print(f"输出：{output}（{output.stat().st_size / 1024:.1f} KB）")
    if missing:
        print("原字体中不存在的字符（将回退系统字体）：" + "".join(missing))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
