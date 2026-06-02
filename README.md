# ⚾ 야구 기록·통계 관리 서비스

선수별 경기 기록을 입력하면 타율·출루율·장타율·OPS, 평균자책점(ERA)·WHIP 등 주요 지표를
자동으로 계산해 순위표와 선수별 통계로 보여주는 웹 서비스입니다.

- 기술 스택: Node.js, Express 5, EJS(express-ejs-layouts), MongoDB(Mongoose)
- 인증: bcrypt + JWT(쿠키) 기반 관리자 로그인

## 폴더 구조

```
finalProject/
├─ app.js                 # 진입점 (Express 설정)
├─ config/db.js           # MongoDB 연결
├─ models/                # User, Player, BattingRecord, PitchingRecord
├─ routes/                # main(공개), admin(인증 CRUD)
├─ utils/stats.js         # 타율/OPS/ERA 등 통계 계산
├─ views/                 # EJS 템플릿 (layouts, 공개, admin)
├─ public/css/style.css   # 스타일
└─ createAdmin.js         # 관리자 계정 1회 생성 스크립트
```

## 로컬 실행

1. 의존성 설치
   ```
   npm install
   ```
2. `.env` 파일 설정 (아래 환경변수 참고) — **본인 MongoDB Atlas 주소가 필요합니다.**
3. 관리자 계정 생성 (최초 1회)
   ```
   npm run createAdmin
   ```
4. 서버 실행
   ```
   npm start
   ```
5. 브라우저에서 `http://localhost:3000` 접속

## 환경변수 (.env)

```
MONGODB_URI = mongodb+srv://<사용자>:<비밀번호>@<클러스터>/baseballStats
JWT_SECRET = (임의의 문자열)
ADMIN_USERNAME = admin
ADMIN_PASSWORD = (원하는 비밀번호)
```

## Render 배포 (14주차 수업 방식)

1. 이 프로젝트를 GitHub 저장소에 올린다. (`.env`, `node_modules`는 `.gitignore`로 제외)
2. MongoDB Atlas에서 클러스터를 만들고, Network Access에 `0.0.0.0/0`을 허용한다.
3. Render → New → Web Service → 해당 GitHub 저장소 선택
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Render의 Environment에 `.env`와 동일한 변수들(`MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`)을 등록한다.
5. 첫 배포 후 관리자 계정이 없으면, 로컬에서 같은 `MONGODB_URI`로 `npm run createAdmin`을 1회 실행한다.

## 주요 페이지

| 경로 | 설명 | 접근 |
| --- | --- | --- |
| `/` | 순위표(타율/홈런/ERA/다승) | 공개 |
| `/players` | 선수 목록 | 공개 |
| `/player/:id` | 선수 상세 통계·경기 기록 | 공개 |
| `/admin` | 관리자 로그인 | 공개 |
| `/manage` | 선수/기록 관리 | 로그인 |
