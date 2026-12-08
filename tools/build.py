#!/usr/bin/env python3
"""ARCANUM XXII 빌드: 글꼴·그림 아틀라스 생성 → JS 결합 → 단일 HTML 출력 → 검사.

사용법
  python tools/build.py           빌드 + 검사
  python tools/build.py --check   검사만(출력 파일을 쓰지 않음)

필요: Pillow, fontTools
"""
import base64
import io
import json
import re
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC_JS = ROOT / "src" / "js"
SHELL = ROOT / "src" / "shell.html"
GEN = ROOT / "gen" / "font_atlas.js"
GEN_ART = ROOT / "gen" / "art_atlas.js"
ART_DIR = ROOT / "assets" / "art"
OUT = ROOT / "dist" / "index.html"
FONT_DIR = ROOT / "assets" / "fonts" / "galmuri"
FONT_LICENSE = FONT_DIR / "LICENSE"
FONTS = {"body": "Galmuri11-Condensed.ttf", "bold": "Galmuri11-Bold.ttf"}

SIZE = 12          # 갈무리11 설계 크기(px). 이 크기에서만 픽셀이 정확히 맞음
ASCENT = 12
CELL_H = 14
ATLAS_W = 1024
MAX_BYTES = 4 * 1024 * 1024
TARGET_BYTES = 1024 * 1024

# AI 기본값 외형 차단 목록(부록B 3-7절)
FORBIDDEN = [
    (r"border-radius", "둥근 모서리"),
    (r"box-shadow", "그림자"),
    (r"backdrop-filter", "유리 질감"),
    (r"linear-gradient|radial-gradient|createLinearGradient|createRadialGradient", "그라데이션"),
    (r"text-shadow", "글자 그림자·글로우"),
    (r"\bInter\b|Roboto|Arial|Helvetica|system-ui|Space Grotesk|sans-serif", "기본 웹 글꼴"),
    (r"https?://", "외부 주소(오프라인 단일 파일 원칙)"),
]
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿️]")
HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")


def palette():
    text = (SRC_JS / "00_core.js").read_text(encoding="utf-8")
    block = re.search(r"A\.PAL\s*=\s*\{(.*?)\}", text, re.S)
    if not block:
        sys.exit("팔레트(A.PAL)를 찾지 못함")
    return {h.lower() for h in HEX.findall(block.group(1))}


def collect_chars():
    chars = {chr(c) for c in range(32, 127)}
    for p in sorted(SRC_JS.glob("*.js")):
        chars.update(ch for ch in p.read_text(encoding="utf-8") if ch >= " " and ch != "\x7f")
    return sorted(chars)


def build_font(path, chars):
    font = ImageFont.truetype(str(path), SIZE)
    cmap = TTFont(str(path)).getBestCmap()
    cells, missing = [], []
    for ch in chars:
        if ord(ch) not in cmap:
            missing.append(ch)
            continue
        adv = int(round(font.getlength(ch)))
        right = font.getbbox(ch)[2]
        width = max(adv, right, 1)
        cell = Image.new("L", (width, CELL_H), 0)
        ImageDraw.Draw(cell).text((0, ASCENT), ch, font=font, fill=255, anchor="ls")
        cells.append((ch, cell, adv))
    x = y = 0
    placed = []
    for ch, cell, adv in cells:
        if x + cell.width > ATLAS_W:
            x, y = 0, y + CELL_H
        placed.append((ch, cell, adv, x, y))
        x += cell.width + 1
    atlas = Image.new("RGBA", (ATLAS_W, y + CELL_H), (0, 0, 0, 0))
    glyphs = {}
    for ch, cell, adv, px, py in placed:
        mask = cell.point(lambda v: 255 if v >= 128 else 0)
        atlas.paste((255, 255, 255, 255), (px, py), mask)
        glyphs[ch] = [px, py, cell.width, adv]
    buf = io.BytesIO()
    atlas.save(buf, "PNG", optimize=True)
    data = buf.getvalue()
    return {"src": "data:image/png;base64," + base64.b64encode(data).decode(), "h": CELL_H, "glyphs": glyphs}, missing, len(data)


def write_atlas(chars):
    fonts, report = {}, []
    for key, name in FONTS.items():
        built, missing, size = build_font(FONT_DIR / name, chars)
        fonts[key] = built
        report.append(f"  글꼴 {key}({name}): 글자 {len(built['glyphs'])}개, PNG {size:,}B")
        visible_missing = [m for m in missing if not m.isspace()]
        if visible_missing:
            report.append(f"    글꼴에 없는 글자({key}): {''.join(visible_missing)}")
    js = (
        "// 자동 생성 파일(tools/build.py). 직접 고치지 말 것.\n"
        "globalThis.A22 = globalThis.A22 || {};\n"
        "globalThis.A22.FONTS = " + json.dumps(fonts, ensure_ascii=False, separators=(",", ":")) + ";\n"
    )
    GEN.write_text(js, encoding="utf-8")
    return report


# 텍스트 격자 키 → 팔레트 이름(assets/art/sprites.pix 머리말과 같음)
PIX_KEYS = dict(K="void", k="ink", d="deep", l="line", p="plum", m="mauve", b="blood", w="wine",
                r="red", f="flame", g="gold", c="cream", s="stone", a="ash", o="bone", n="night",
                e="slate", i="mist", u="dusk", t="rust", v="moss", h="lichen")


def palette_named():
    text = (SRC_JS / "00_core.js").read_text(encoding="utf-8")
    block = re.search(r"A\.PAL\s*=\s*\{(.*?)\}", text, re.S).group(1)
    return {k: v.lower() for k, v in re.findall(r"(\w+):\s*'(#[0-9a-fA-F]{6})'", block)}


def read_pix(path, named):
    """@sprite 이름 WxH + 행들 → {이름: RGBA 이미지}"""
    rgb = {k: tuple(int(named[n][j:j + 2], 16) for j in (1, 3, 5)) for k, n in PIX_KEYS.items()}
    lines = path.read_text(encoding="utf-8").splitlines()
    out, i = {}, 0
    while i < len(lines):
        if lines[i].startswith("@sprite"):
            _, name, size = lines[i].split()
            w, h = map(int, size.split("x"))
            im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            for y, row in enumerate(lines[i + 1:i + 1 + h]):
                if len(row) != w:
                    sys.exit(f"{path.name}: {name} {y}행 길이 {len(row)} ≠ {w}")
                for x, ch in enumerate(row):
                    if ch == ".":
                        continue
                    if ch not in rgb:
                        sys.exit(f"{path.name}: {name} {y}행 {x}열 모르는 키 {ch!r}")
                    im.putpixel((x, y), rgb[ch] + (255,))
            out[name] = im
            i += 1 + h
        else:
            i += 1
    return out


def check_art(name, im, allowed_rgb):
    errors = []
    for x, y in ((x, y) for y in range(im.height) for x in range(im.width)):
        r, g, b, a = im.getpixel((x, y))
        if a not in (0, 255):
            errors.append(f"assets/art/{name}: ({x},{y}) 반투명 알파 {a}")
        elif a == 255 and (r, g, b) not in allowed_rgb:
            errors.append(f"assets/art/{name}: ({x},{y}) 팔레트 외 색 #{r:02x}{g:02x}{b:02x}")
        if len(errors) > 5:
            break
    return errors


def key_art_marks(im):
    """키아트에서 깜박일 곳 찾기: 촛불 끝(불꽃 색, 위는 배경, 아래 3줄 안에 크림 심지), 두건 속 눈"""
    flame, cream, gold = (0xe4, 0x70, 0x28), (0xfc, 0xec, 0xba), (0xf4, 0xba, 0x48)
    hot = {flame, cream, gold}
    px = lambda x, y: im.getpixel((x, y))[:3]
    tips, eyes = [], []
    for y in range(60, im.height - 4):
        for x in range(1, im.width - 1):
            if px(x, y) != flame:
                continue
            if 145 <= x <= 175 and 74 <= y <= 90:
                eyes.append([x, y, "#%02x%02x%02x" % px(x - 1, y)])
                continue
            if px(x, y - 1) in hot:
                continue
            if any(px(x, y + k) == cream for k in (1, 2, 3)):
                tips.append([x, y, "#%02x%02x%02x" % px(x, y - 1)])
    return tips, eyes


def flame_pixels(im, tips):
    """촛불마다 불꽃 칸(끝 아래 7줄 × 좌우 1칸 안 불꽃·금·크림·빨강)과 그 자리를 덮을 배경색(왼쪽 3칸)"""
    hot = {(0xe4, 0x70, 0x28), (0xfc, 0xec, 0xba), (0xf4, 0xba, 0x48), (0xd4, 0x2e, 0x2a)}
    px = lambda x, y: im.getpixel((x, y))[:3]
    out = []
    for t in tips:
        cells = []
        for y in range(t[1], t[1] + 7):
            for x in range(t[0] - 1, t[0] + 2):
                if px(x, y) in hot:
                    bx = x - 3 if px(x - 3, y) not in hot else x + 3
                    cells.append([x, y, "#%02x%02x%02x" % px(bx, y)])
        out.append(cells)
    return out


def write_art(named):
    allowed_rgb = {tuple(int(h[j:j + 2], 16) for j in (1, 3, 5)) for h in named.values()}
    images = {}
    for p in sorted(ART_DIR.glob("*.png")):
        images[p.stem] = Image.open(p).convert("RGBA")
    images.update(read_pix(ART_DIR / "sprites.pix", named))
    errors = []
    for name, im in images.items():
        errors += check_art(name, im, allowed_rgb)
    # 선반 채우기: 큰 것부터
    order = sorted(images, key=lambda n: (-images[n].height, n))
    width = max(320, max(im.width for im in images.values()))
    x = y = shelf = 0
    rects = {}
    for n in order:
        im = images[n]
        if x + im.width > width:
            x, y, shelf = 0, y + shelf + 1, 0
        rects[n] = [x, y, im.width, im.height]
        x += im.width + 1
        shelf = max(shelf, im.height)
    atlas = Image.new("RGBA", (width, y + shelf), (0, 0, 0, 0))
    for n, (ax, ay, w, h) in rects.items():
        atlas.paste(images[n], (ax, ay))
    buf = io.BytesIO()
    atlas.save(buf, "PNG", optimize=True)
    data = buf.getvalue()
    tips, eyes = key_art_marks(images["keyart"]) if "keyart" in images else ([], [])
    flames = flame_pixels(images["keyart"], tips) if "keyart" in images else []
    art = {"src": "data:image/png;base64," + base64.b64encode(data).decode(), "s": rects, "keyFlames": tips, "keyEyes": eyes, "keyFlamePx": flames}
    # 점술가 움직임 자리(tools/seer_paint.py 출력). 없으면 움직임 없이 원래 깜박임만
    fx_path = ART_DIR / "keyart_fx.json"
    if fx_path.exists():
        art["keyFx"] = json.loads(fx_path.read_text(encoding="utf-8"))
    GEN_ART.write_text(
        "// 자동 생성 파일(tools/build.py). 직접 고치지 말 것.\n"
        "globalThis.A22 = globalThis.A22 || {};\n"
        "globalThis.A22.ART = " + json.dumps(art, separators=(",", ":")) + ";\n", encoding="utf-8")
    report = [f"  그림: {len(images)}장, 아틀라스 {atlas.width}×{atlas.height}, PNG {len(data):,}B, 키아트 불꽃 {len(tips)}곳·눈 {len(eyes)}점, 점술가 움직임 {'있음' if 'keyFx' in art else '없음'}"]
    return report, errors


def allowed_urls():
    """외부 주소 예외: 00_core.js의 A.REPO_URL(제목 화면 GitHub 링크), A.GAME_URL(공유문 끝 게임 페이지 주소)"""
    text = (SRC_JS / "00_core.js").read_text(encoding="utf-8")
    return [m.group(1) for m in re.finditer(r"A\.(?:REPO_URL|GAME_URL)\s*=\s*'([^']+)'", text)]


def lint(name, text, allowed):
    errors = []
    for url in allowed_urls():
        text = text.replace(url, "_" * len(url))
    for pattern, label in FORBIDDEN:
        for m in re.finditer(pattern, text):
            line = text.count("\n", 0, m.start()) + 1
            errors.append(f"{name}:{line}: 금지 항목 [{label}] {m.group(0)}")
    for m in EMOJI.finditer(text):
        line = text.count("\n", 0, m.start()) + 1
        errors.append(f"{name}:{line}: 이모지 사용 {m.group(0)!r}")
    for m in HEX.finditer(text):
        if m.group(0).lower() not in allowed:
            line = text.count("\n", 0, m.start()) + 1
            errors.append(f"{name}:{line}: 팔레트 외 색 {m.group(0)}")
    return errors


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    check_only = "--check" in sys.argv
    allowed = palette()
    chars = collect_chars()
    report = write_atlas(chars) if not check_only else []
    errors = []
    if not check_only:
        art_report, art_errors = write_art(palette_named())
        report += art_report
        errors += art_errors
    shell = SHELL.read_text(encoding="utf-8")
    errors += lint("src/shell.html", shell, allowed)
    parts = []
    for p in sorted(SRC_JS.glob("*.js")):
        text = p.read_text(encoding="utf-8")
        errors += lint(f"src/js/{p.name}", text, allowed)
        parts.append(f"// ---- {p.name} ----\n{text}")
    gens = [GEN, GEN_ART]
    for g in gens:
        if not g.exists():
            errors.append(f"{g.relative_to(ROOT)} 없음: --check 없이 먼저 빌드할 것")
    js = "\n".join(g.read_text(encoding="utf-8") for g in gens if g.exists()) + "\n" + "\n".join(parts)
    if "</script" in js.lower():
        errors.append("JS 안에 </script 문자열 존재")

    license_text = FONT_LICENSE.read_text(encoding="utf-8").replace("--", "- -")
    notice = (
        "<!--\nARCANUM XXII · 스물세 번째 패\n"
        "그림: 키아트·아이콘은 제작자 컨셉 원본(22색), 카드 문양 14종은 assets/art/sprites.pix(텍스트 격자)\n"
        "소리: Web Audio로 직접 합성(외부 음원 없음)\n"
        "글꼴: Galmuri11 Condensed, Galmuri11 Bold (Lee Minseo), SIL Open Font License 1.1\n"
        "게임에는 사용 글자만 비트맵으로 변환해 포함함. 아래는 원본 라이선스 전문.\n\n"
        + license_text + "\n-->"
    )
    html = shell.replace("<!--LICENSE-->", notice).replace("/*__JS__*/", js)
    size = len(html.encode("utf-8"))

    print("ARCANUM XXII 빌드")
    for line in report:
        print(line)
    print(f"  글자 후보 {len(chars)}개, 결과 크기 {size:,}B (목표 {TARGET_BYTES:,}B 이하, 한도 {MAX_BYTES:,}B)")
    if size > MAX_BYTES:
        errors.append("용량 한도 4MB 초과")
    elif size > TARGET_BYTES:
        print("  경고: 목표 용량 1MB 초과")
    if errors:
        print("검사 실패")
        for e in errors:
            print("  " + e)
        sys.exit(1)
    if not check_only:
        OUT.write_text(html, encoding="utf-8")
        print(f"  출력: {OUT.relative_to(ROOT)}")
    print("검사 통과")


if __name__ == "__main__":
    main()
