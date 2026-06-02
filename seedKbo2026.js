/**
 * 2026 KBO 1군 시즌 누적 기록 시드 (2026-03-28 ~ 2026-05-31)
 * 출처: heroesbaseball.co.kr 전체타자/전체투수 공개 기록 (경기수 약 52G = 해당 기간과 동일)
 * 저장 방식: 선수 1명당 누적 기록 1건 (gameDate: 2026-05-31)
 *
 * 실행: npm run seedKbo
 * 기존 선수/기록 삭제 후 재입력: npm run seedKbo -- --clear
 */
require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
const Player = require("./models/Player");
const BattingRecord = require("./models/BattingRecord");
const PitchingRecord = require("./models/PitchingRecord");

if (!process.env.RENDER) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const TEAM = {
  KT: "KT 위즈",
  SSG: "SSG 랜더스",
  롯데: "롯데 자이언츠",
  NC: "NC 다이노스",
  삼성: "삼성 라이언즈",
  한화: "한화 이글스",
  LG: "LG 트윈스",
  두산: "두산 베어스",
  KIA: "KIA 타이거즈",
  키움: "키움 히어로즈",
};

const PERIOD_END = new Date("2026-05-31T12:00:00+09:00");
const OPPONENT_LABEL = "KBO 누적(3.28~5.31)";

function stripTags(html) {
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function parseTable(html) {
  const rows = [];
  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let tr;
  while ((tr = trRe.exec(html))) {
    const cells = [];
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let td;
    while ((td = tdRe.exec(tr[1]))) cells.push(stripTags(td[1]));
    if (cells.length >= 15) rows.push(cells);
  }
  return rows;
}

function parseInnings(s) {
  const t = String(s).trim();
  const m = t.match(/^(\d+)\s*(\d)?\/(\d)?/);
  if (!m) return parseFloat(t) || 0;
  const whole = parseInt(m[1], 10);
  const outs = m[2] ? parseInt(m[2], 10) : 0;
  return Math.round((whole + outs / 3) * 10) / 10;
}

function toInt(v) {
  const n = parseInt(String(v).replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function teamName(short) {
  return TEAM[short] || short;
}

/** 타자 행: 이름, 팀, 타율, 경기, 타수, 득점, 타점, 안타, 2루타, 3루타, HR, 도루, ... */
function mapBatter(cells) {
  return {
    name: cells[0],
    teamShort: cells[1],
    ab: toInt(cells[4]),
    hits: toInt(cells[7]),
    doubles: toInt(cells[8]),
    triples: toInt(cells[9]),
    hr: toInt(cells[10]),
    bb: toInt(cells[15]),
    hbp: toInt(cells[16]),
    sf: toInt(cells[14]),
    rbi: toInt(cells[6]),
  };
}

/** 투수 행: 이름, 팀, ERA, 경기, 승, 패, 세, 홀드, 이닝, 피안타, ... */
function mapPitcher(cells) {
  return {
    name: cells[0],
    teamShort: cells[1],
    ip: parseInnings(cells[8]),
    er: toInt(cells[15]),
    so: toInt(cells[13]),
    bb: toInt(cells[11]),
    hits: toInt(cells[9]),
    win: toInt(cells[4]),
    loss: toInt(cells[5]),
    saves: toInt(cells[6]),
  };
}

async function fetchBatters() {
  const res = await fetch("https://heroesbaseball.co.kr/stats/allBatter/list.do");
  const html = await res.text();
  return parseTable(html).map(mapBatter).filter((b) => b.name && b.ab > 0);
}

async function fetchPitchers() {
  const res = await fetch("https://heroesbaseball.co.kr/stats/allPitcher/list.do");
  const html = await res.text();
  return parseTable(html).map(mapPitcher).filter((p) => p.name && p.ip > 0);
}

async function run() {
  const clear = process.argv.includes("--clear");

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("DB 연결 OK");

  if (clear) {
    await BattingRecord.deleteMany({});
    await PitchingRecord.deleteMany({});
    await Player.deleteMany({});
    console.log("기존 선수·기록 데이터 삭제 완료");
  }

  const [batters, pitchers] = await Promise.all([fetchBatters(), fetchPitchers()]);
  console.log(`가져온 기록: 타자 ${batters.length}명, 투수 ${pitchers.length}명`);

  let jersey = 1;
  const playerByKey = new Map();

  for (const b of batters) {
    const team = teamName(b.teamShort);
    const key = `${team}:${b.name}`;
    if (playerByKey.has(key)) continue;

    const player = await Player.create({
      name: b.name,
      number: jersey++ % 99 || 1,
      team,
      position: "타자",
      type: "타자",
    });
    playerByKey.set(key, player);

    await BattingRecord.create({
      player: player._id,
      gameDate: PERIOD_END,
      opponent: OPPONENT_LABEL,
      ab: b.ab,
      hits: b.hits,
      doubles: b.doubles,
      triples: b.triples,
      hr: b.hr,
      bb: b.bb,
      hbp: b.hbp,
      sf: b.sf,
      rbi: b.rbi,
    });
  }

  for (const p of pitchers) {
    const team = teamName(p.teamShort);
    const key = `${team}:${p.name}`;
    if (playerByKey.has(key)) continue;

    const player = await Player.create({
      name: p.name,
      number: jersey++ % 99 || 1,
      team,
      position: "투수",
      type: "투수",
    });
    playerByKey.set(key, player);

    await PitchingRecord.create({
      player: player._id,
      gameDate: PERIOD_END,
      opponent: OPPONENT_LABEL,
      ip: p.ip,
      er: p.er,
      so: p.so,
      bb: p.bb,
      hits: p.hits,
      win: p.win,
      loss: p.loss,
      saves: p.saves,
    });
  }

  console.log(`등록 완료: 선수 ${playerByKey.size}명 (타자+투수)`);
  console.log(`기록 기준일: 2026-05-31, 상대팀 표기: ${OPPONENT_LABEL}`);
  console.log("출처: https://heroesbaseball.co.kr/stats/allBatter|allPitcher/list.do");

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
