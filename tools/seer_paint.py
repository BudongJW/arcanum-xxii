#!/usr/bin/env python3
"""키아트 점술가 보강(원본은 그대로 두고 새 판을 만듦)

입력: assets/art_src/keyart_original.png(제작자 컨셉 키아트 원본, 22색)
출력:
  assets/art/keyart.png       원본 + 덧칠(촛불 쪽 테두리 빛, 두건 주름·명암, 얼굴 둘레 수 장식, 목걸이, 반지, 소매 장식, 손끝 그림자)
  assets/art/keyart_seer.png  숨쉬기용 점술가 층(두건·머리, 나머지는 투명)
  assets/art/keyart_fx.json   실행 중 움직일 자리(테두리 빛·눈·얼굴 속 별·반지·손가락·목걸이·수정 구슬·연기)

원칙(레퍼런스 정리: 9_수련_점술가_반영.md)
  - 빛은 아래·옆(촛불·카드)에서. 두건 꼭대기가 가장 어둡고 아래로 갈수록 밝게
  - 촛불을 향한 바깥 테두리만 1px 따뜻한 빛, 3~5px마다 끊음. 왼쪽(촛불 4개)이 오른쪽보다 밝음
  - 두건 위쪽 테두리는 차가운 색(dusk) 띄엄띄엄: 배경과 분리
  - 22색 밖 색·반투명 없음. 얼굴은 별이 보이는 어둠 그대로(입·코를 새로 그리지 않음)
실행: python tools/seer_paint.py (그 뒤 python tools/build.py)
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "art_src" / "keyart_original.png"
OUT = ROOT / "assets" / "art" / "keyart.png"
OUT_SEER = ROOT / "assets" / "art" / "keyart_seer.png"
OUT_FX = ROOT / "assets" / "art" / "keyart_fx.json"

C = {
    "void": "#0a060e", "ink": "#180e1e", "deep": "#2a1830", "line": "#442646", "plum": "#6a3a5e", "mauve": "#965876",
    "blood": "#4a0c14", "wine": "#8a1620", "red": "#d42e2a", "flame": "#e47028", "gold": "#f4ba48", "cream": "#fcecba",
    "stone": "#6a5e56", "ash": "#aa9e8a", "bone": "#e6decc", "night": "#283848", "slate": "#4e6c7a", "mist": "#9cc6c2",
    "dusk": "#4e4856", "rust": "#825422", "moss": "#465430", "lichen": "#8c9c4e",
}
NAME = {v: k for k, v in C.items()}
CX = 160          # 두건 좌우 대칭 축
HOOD_Y = (55, 96)  # 숨쉬기 층에 넣는 두건 줄(아래는 카드·탁자)


def rgb(name):
    h = C[name]
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


class Canvas:
    def __init__(self, im):
        self.im = im
        self.w, self.h = im.size

    def get(self, x, y):
        return NAME.get("#%02x%02x%02x" % self.im.getpixel((x, y))[:3], "?")

    def put(self, x, y, name):
        self.im.putpixel((x, y), rgb(name))


def hood_rows(cv):
    """줄마다 두건 바깥 테두리(왼쪽·오른쪽 x). 윤곽선 색(line·plum) 중 가장 바깥"""
    rows = {}
    for y in range(HOOD_Y[0], HOOD_Y[1] + 1):
        xs = [x for x in range(124, 201) if cv.get(x, y) in ("line", "plum")]
        if xs:
            rows[y] = (min(xs), max(xs))
    return rows


def face_cells(cv, rows):
    """얼굴(두건 속 어둠) 칸: 두건 안쪽에서 void로 이어진 영역(눈·별 포함)"""
    seen = set()
    start = (CX, 75)
    stack = [start]
    inner = {"void", "flame", "gold", "cream", "red", "stone", "ash", "bone"}
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or y not in rows or not rows[y][0] < x < rows[y][1]:
            continue
        if cv.get(x, y) not in inner:
            continue
        seen.add((x, y))
        stack.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return seen


def line_pts(a, b):
    """두 점 사이 1px 선(브레젠험)"""
    (x0, y0), (x1, y1) = a, b
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    out = []
    while True:
        out.append((x0, y0))
        if (x0, y0) == (x1, y1):
            return out
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def paint(cv):
    rows = hood_rows(cv)
    face = face_cells(cv, rows)
    fx = {"rim": [], "stars": [], "eyes": [], "ring": [], "finger": [], "pendant": None, "ball": None, "smoke": None}

    def inside(x, y):
        return y in rows and rows[y][0] < x < rows[y][1] and (x, y) not in face

    # 1) 명암: 꼭대기는 어둡게(deep → ink 체크), 아래쪽은 탁자·카드에서 올라온 빛(deep → line 드문 점)
    for y, (l, r) in rows.items():
        for x in range(l + 1, r):
            if not inside(x, y) or cv.get(x, y) != "deep":
                continue
            if y <= 63 and (x + y) % 2 == 0:
                cv.put(x, y, "ink")
            elif y >= 86 and (x + 2 * y) % 5 == 0:
                cv.put(x, y, "line")

    # 2) 주름: 접힌 골(void) + 바깥쪽 면에 빛(line, 아래쪽은 plum 한 칸 더). 좌우 대칭
    folds = [[(150, 61), (146, 72), (143, 84), (140, 95)], [(147, 82), (145, 96)]]
    for poly in folds:
        for side in (1, -1):
            pts = []
            for a, b in zip(poly, poly[1:]):
                pa = (a[0], a[1]) if side == 1 else (2 * CX - a[0], a[1])
                pb = (b[0], b[1]) if side == 1 else (2 * CX - b[0], b[1])
                pts += line_pts(pa, pb)
            for x, y in pts:
                if inside(x, y):
                    cv.put(x, y, "void" if y >= 66 else "ink")
                hx = x - side  # 바깥쪽(촛불 쪽) 면
                if inside(hx, y) and y >= 66:
                    cv.put(hx, y, "plum" if y >= 84 and y % 2 == 0 else "line")

    # 3) 테두리 빛: 위쪽은 차가운 dusk 띄엄띄엄, 촛불을 향한 아래쪽은 따뜻한 빛(왼쪽이 더 밝음)
    for y in range(HOOD_Y[0], 60):
        for x in range(rows[y][0], rows[y][1] + 1):
            if cv.get(x, y) == "line" and (x + y) % 2 == 0 and not inside(x, y):
                cv.put(x, y, "dusk")
    for side, x_of in (("L", lambda y: rows[y][0]), ("R", lambda y: rows[y][1])):
        left = side == "L"
        for y in range(64, HOOD_Y[1] + 1):
            x = x_of(y)
            if (y % 5 == 0) if left else (y % 4 == 0):
                continue  # 끊김
            if y < 72:
                col = "plum"
            elif y < (80 if left else 84):
                col = "rust"
            elif left and 86 <= y <= 89:
                col = "gold"
            else:
                col = "flame" if (left or 84 <= y <= 92) else "rust"
            cv.put(x, y, col)
            fx["rim"].append([x, y, col, 0 if left else 1])

    # 4) 얼굴 둘레 수 장식: 얼굴 아래쪽 절반 가장자리(두건 쪽 1px)에 rust, 3칸마다 금실
    edge = []
    for (x, y) in face:
        if y < 80:
            continue
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y + 1)):
            if inside(nx, ny) and (nx, ny) not in edge:
                edge.append((nx, ny))
    for (x, y) in edge:
        # 얼굴 속에 갇힌 한 칸(좌우가 모두 얼굴)은 얼굴로
        if (x - 1, y) in face and (x + 1, y) in face:
            cv.put(x, y, "void")
            face.add((x, y))
            continue
        cv.put(x, y, "gold" if (x + y) % 3 == 0 else "rust")
    # 수 장식 바깥 한 줄: 아래 얼굴 둘레가 아래 빛을 받는 턱(plum)
    for (x, y) in edge:
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y + 1)):
            if y >= 88 and inside(nx, ny) and (nx, ny) not in edge and cv.get(nx, ny) in ("deep", "ink"):
                cv.put(nx, ny, "plum")

    # 5) 목걸이: 얼굴 아래 양쪽에서 내려오는 점선 줄 + 가운데 3×3 펜던트(가운데 mist, 수정 구슬과 함께 빛남)
    chain = [(152, 97), (154, 98), (156, 99), (158, 100)]
    for i, (x, y) in enumerate(chain):
        cv.put(x, y, "gold" if i % 2 == 0 else "rust")
        cv.put(2 * CX - x, y, "gold" if i % 2 == 0 else "rust")
    for dx in (-1, 0, 1):
        for dy in (0, 1, 2):
            cv.put(CX + dx, 100 + dy, "gold")
    cv.put(CX, 101, "mist")
    cv.put(CX, 103, "rust")
    fx["pendant"] = [CX, 101]

    # 6) 손: 손가락 끝 아래 그림자, 반지(금 1px), 소매 끝 수 장식
    def finger_bottom(x):
        ys = [y for y in range(109, 121) if cv.get(x, y) in ("bone", "ash")]
        return max(ys) if ys else None
    for x in (101, 104, 107, 212, 215, 218):
        yb = finger_bottom(x)
        if yb is not None and cv.get(x, yb + 1) in ("mauve", "plum"):
            cv.put(x, yb + 1, "line")
    for x, y in ((104, 116), (215, 116)):
        if cv.get(x, y) in ("bone", "ash"):
            cv.put(x, y, "gold")
            fx["ring"].append([x, y])
    # 손가락 하나(오른손 가운데)를 들어 올리는 자리: 끝 픽셀과 그 아래 탁자 색
    yb = finger_bottom(215)
    if yb is not None:
        fx["finger"].append([215, yb, cv.get(214, yb) if cv.get(214, yb) not in ("bone", "ash") else "plum"])
    for x0, x1 in ((97, 112), (209, 222)):
        for x in range(x0, x1 + 1):
            if cv.get(x, 106) in ("line", "plum", "mauve", "deep"):
                cv.put(x, 106, "gold" if (x - x0) % 3 == 1 else "rust")

    # 7) 움직일 자리: 눈(불꽃 십자 가운데), 얼굴 속 별
    for (x, y) in sorted(face):
        col = cv.get(x, y)
        if col == "cream" and cv.get(x - 1, y) == "gold" and cv.get(x + 1, y) == "gold":
            fx["eyes"].append([x, y])
        elif col in ("stone", "ash") and y > 74:
            fx["stars"].append([x, y, col])
    fx["ball"] = {"cx": 286, "cy": 119, "r": 4, "keep": ["red"]}
    fx["smoke"] = {"x": 257, "y": 75}
    return rows, face, fx


def seer_layer(cv, rows):
    """숨쉬기 층: 두건 테두리 안쪽(테두리 포함)만 남기고 투명"""
    ys = sorted(rows)
    x0 = min(rows[y][0] for y in ys)
    x1 = max(rows[y][1] for y in ys)
    y0, y1 = ys[0], ys[-1]
    layer = Image.new("RGBA", (x1 - x0 + 1, y1 - y0 + 1), (0, 0, 0, 0))
    for y in ys:
        l, r = rows[y]
        for x in range(l, r + 1):
            layer.putpixel((x - x0, y - y0), cv.im.getpixel((x, y)))
    return layer, [x0, y0]


SUB_BOX = (100, 38, 220, 48)                 # 부제 '스물세 번째 패'와 양옆 붉은 줄(x0, y0, x1, y1)
CARD_BACK = (176, 106, 24, 38)               # 원본 오른쪽 카드(뒷면): x, y, 폭, 높이
CARD_TO = [(120, 106), (148, 104), (176, 106)]  # 세 장 자리(가운데는 2px 들림)
LOGO_COLS = ("flame", "gold", "red", "wine", "blood", "cream", "rust")


def title_v13(cv, fx):
    """제목 화면 손질(v1.3): 부제 지움, 앞면 카드 두 장을 뒷면으로, 카드 뒷면 눈·로고 자리 기록

    - 부제 자리는 위(36·37줄)·아래(49·50줄) 배경 줄을 같은 홀짝으로 옮겨 채움(배경 점묘 무늬 유지)
    - 카드: 원본 오른쪽 뒷면 카드를 왼쪽·가운데 자리에 그대로 복사
    """
    x0, y0, x1, y1 = SUB_BOX
    for y in range(y0, y1 + 1):
        src = (36 if y % 2 == 0 else 37) if y <= 43 else (50 if y % 2 == 0 else 49)
        for x in range(x0, x1 + 1):
            cv.im.putpixel((x, y), cv.im.getpixel((x, src)))
    bx, by, bw, bh = CARD_BACK
    block = [[cv.im.getpixel((bx + i, by + j)) for i in range(bw)] for j in range(bh)]
    for tx, ty in CARD_TO[:2]:
        for j in range(bh):
            for i in range(bw):
                cv.im.putpixel((tx + i, ty + j), block[j][i])
    # 뒷면 눈: 붉은 눈동자 한 칸과 둘레 흰자(뼈색) 칸
    pupil = next((i, j) for j in range(bh) for i in range(bw)
                 if NAME.get("#%02x%02x%02x" % block[j][i][:3]) == "red"
                 and NAME.get("#%02x%02x%02x" % block[j][i - 1][:3]) == "bone")
    white = [[i - pupil[0], j - pupil[1]] for j in range(pupil[1] - 2, pupil[1] + 3) for i in range(pupil[0] - 4, pupil[0] + 5)
             if 0 <= i < bw and 0 <= j < bh and NAME.get("#%02x%02x%02x" % block[j][i][:3]) == "bone"]
    fx["cardEyes"] = [[tx + pupil[0], ty + pupil[1]] for tx, ty in CARD_TO]
    fx["eyeWhite"] = white
    # 로고 자리(어둠 가림에서 따로 다룸)
    xs, ys = [], []
    for y in range(2, 35):
        for x in range(60, 261):
            if cv.get(x, y) in LOGO_COLS:
                xs.append(x)
                ys.append(y)
    fx["logo"] = [min(xs) - 1, min(ys) - 1, max(xs) - min(xs) + 3, max(ys) - min(ys) + 3]


def main():
    im = Image.open(SRC).convert("RGBA")
    cv = Canvas(im)
    rows, face, fx = paint(cv)
    title_v13(cv, fx)
    layer, origin = seer_layer(cv, rows)
    fx["seer"] = origin
    im.save(OUT, optimize=True)
    layer.save(OUT_SEER, optimize=True)
    OUT_FX.write_text(json.dumps(fx, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"키아트 보강: 두건 {len(rows)}줄, 얼굴 {len(face)}칸, 테두리 빛 {len(fx['rim'])}점, 눈 {len(fx['eyes'])}, 별 {len(fx['stars'])}, 숨쉬기 층 {layer.size[0]}×{layer.size[1]}")


if __name__ == "__main__":
    main()
