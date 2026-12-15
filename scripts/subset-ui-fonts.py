"""Refresh committed UI subsets from the locked Fontsource files.

Optional authoring tool only. Run after npm ci with Python 3, fonttools and
brotli. The site builds without Python and falls back for new Chinese glyphs.
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "node_modules/@fontsource/noto-sans-sc/files"
OUTPUT = ROOT / "src/assets/fonts"


def ui_codepoints() -> set[int]:
    return {
        ord(char)
        for path in (ROOT / "src").rglob("*")
        if path.suffix in {".ts", ".tsx", ".css"}
        and ".test." not in path.name and ".spec." not in path.name
        for char in path.read_text(encoding="utf-8")
        if ord(char) > 255
    }


def build() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    requested = ui_codepoints()
    for weight in (400, 500, 600, 700):
        source = SOURCE / f"noto-sans-sc-chinese-simplified-{weight}-normal.woff2"
        output = OUTPUT / f"ui-sc-{weight}.woff2"
        with TTFont(source, recalcTimestamp=False) as font:
            supported = requested.intersection(font.getBestCmap())
            options = subset.Options()
            options.name_IDs = ["*"]
            cutter = subset.Subsetter(options=options)
            cutter.populate(unicodes=sorted(supported))
            cutter.subset(font)
            font.flavor = "woff2"
            font.save(output)
        with TTFont(output) as check:
            if not supported.issubset(check.getBestCmap()):
                raise ValueError(f"Glyph loss in {output}")
            print(f"{output.name}: {len(supported)} codepoints, {output.stat().st_size} bytes")


if __name__ == "__main__":
    build()
