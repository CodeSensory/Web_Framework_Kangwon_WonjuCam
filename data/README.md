# KBO 기록 CSV 가져오기

## 1. CSV 준비

이 폴더에 아래 두 파일을 넣습니다.

- `batters.csv` — 타자
- `pitchers.csv` — 투수

`importCsv.js`는 **첫 줄(헤더) 이름**으로 열을 자동 인식합니다.  
KBO 기록실에서 받은 CSV도 대부분 그대로 사용 가능합니다.

### 타자 (`batters.csv`) — 필수 열

| 헤더 예시 (아무거나 하나씩 인식) | 설명 |
| --- | --- |
| 이름 / 선수명 / name | 선수 이름 |
| 팀 / 팀명 / team | KT 위즈, SSG 랜더스 등 |
| 등번호 / number / backnum | 등번호 |
| 타수 / ab / AB | 타수 |
| 안타 / hits / H | 안타 |
| 2루타 / doubles / 2B | 2루타 |
| 3루타 / triples / 3B | 3루타 |
| 홈런 / hr / HR | 홈런 |
| 볼넷 / bb / BB | 볼넷 |
| 사구 / hbp / HBP | 사구 |
| 희생플라이 / sf / SF | 희생플라이 |
| 타점 / rbi / RBI | 타점 |

선택: 포지션 / position (없으면 `타자`)

### 투수 (`pitchers.csv`) — 필수 열

| 헤더 예시 | 설명 |
| --- | --- |
| 이름 / 선수명 / name | 선수 이름 |
| 팀 / team | 팀명 |
| 등번호 / number | 등번호 |
| 이닝 / ip / IP | `68.1` 또는 `68 1/3` |
| 자책 / er / ER | 자책점 |
| 탈삼진 / so / SO | 삼진 |
| 볼넷 / bb | 볼넷 |
| 피안타 / hits / H | 피안타 |
| 승 / win / W | 승 |
| 패 / loss / L | 패 |
| 세이브 / saves / SV | 세이브 |

## 2. KBO 기록실에서 CSV 받는 방법

1. https://www.koreabaseball.com 접속 → **기록실** → **타자** 또는 **투수** 개인기록
2. **시즌: 2026**, **정규시즌** 선택
3. 기간을 **2026-03-28 ~ 2026-05-31** 로 맞출 수 있으면 설정 (없으면 시즌 누적 후 기간 확인)
4. **엑셀/CSV 다운로드** 버튼이 있으면 저장 후, 열 이름만 위 표와 맞는지 확인
5. 파일명을 `batters.csv`, `pitchers.csv` 로 바꿔 이 폴더에 저장

## 3. DB 반영

```bash
npm run importCsv -- --clear
```

`--clear`: 기존 선수·기록 전부 삭제 후 CSV 기준으로 다시 등록 (관리자 계정은 유지)

## 4. 공개 통계로 CSV 다시 만들기 (참고용)

```bash
npm run exportCsv
```

heroesbaseball 최신 순위를 `batters.csv`, `pitchers.csv` 로 덮어씁니다.  
등번호는 없어서 `0`으로 들어갑니다. KBO에서 받은 CSV로 교체하는 것을 권장합니다.
