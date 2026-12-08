# 그림 원본 출처

| 파일 | 출처 | 비고 |
|---|---|---|
| `../art_src/keyart_original.png` | `ARCANUM_XXII_concept.zip` → `01_key_art/keyart_320x180_1x.png` | 제작자 본인 컨셉 키아트(22색) 원본. 내용 변경 없이 v1.1에서 이동 |
| `keyart.png` | `tools/seer_paint.py`가 위 원본에서 생성 | 점술가 덧칠판(테두리 빛·주름·장식), 제목 화면 배경·손님 초상 |
| `keyart_seer.png`, `keyart_fx.json` | `tools/seer_paint.py`가 위 원본에서 생성 | 숨쉬기용 점술가 층, 움직임 좌표 |
| `icon_*.png` | `ARCANUM_XXII_concept.zip` → `04_icons/16px/` | 제작자 본인 모티프 아이콘 9종(16px), 카드 문양 |
| `sprites.pix` | 이 프로젝트에서 작성한 텍스트 격자 원본 | 탑·별·수레바퀴 문양(16px). 빌드 때 PNG로 렌더 |

- 1배 원본만 넣음. 확대는 실행 중 정수배로 처리
- 빌드 검사: 모든 픽셀이 22색 팔레트 안, 알파 0/255만 허용
- 피의 성배 아이콘은 표현 기준(유혈 축소)에 따라 미사용
