/**
 * data/batters.csv, data/pitchers.csv → MongoDB 반영
 * 실행: npm run importCsv
 *       npm run importCsv -- --clear
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const dns = require("dns");
const Player = require("./models/Player");
const BattingRecord = require("./models/BattingRecord");
const PitchingRecord = require("./models/PitchingRecord");

if (!process.env.RENDER) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const DATA_DIR = path.join(__dirname, "data");
const PERIOD_END = new Date("2026-05-31T12:00:00+09:00");
const OPPONENT_LABEL = "KBO 누적(3.28~5.31)";

const TEAM_SHORT = {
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
  위즈: "KT 위즈",
  랜더스: "SSG 랜더스",
  자이언츠: "롯데 자이언츠",
  다이노스: "NC 다이노스",
  라이온즈: "삼성 라이온즈",
  이글스: "한화 이글스",
  트윈스: "LG 트윈스",
  베어스: "두산 베어스",
  타이거즈: "KIA 타이거즈",
  히어로즈: "키움 히어로즈",
};

// 헤더 별칭 → 내부 필드명
const HEADER_ALIASES = {
  name: ["이름", "선수", "선수명", "name", "player", "선수이름"],
  team: ["팀", "팀명", "team", "구단", "소속"],
  number: ["등번호", "번호", "number", "backnum", "등번", "no"],
  position: ["포지션", "position", "pos", "포지"],
  ab: ["타수", "ab", "AB"],
  hits: ["안타", "hits", "H", "안타수"],
  doubles: ["2루타", "doubles", "2B", "2b"],
  triples: ["3루타", "triples", "3B", "3b"],
  hr: ["홈런", "hr", "HR", "홈런수"],
  bb: ["볼넷", "bb", "BB", "볼넷수", "사사구"],
  hbp: ["사구", "hbp", "HBP"],
  sf: ["희생플라이", "sf", "SF", "희플"],
  rbi: ["타점", "rbi", "RBI"],
  ip: ["이닝", "ip", "IP", "투구이닝", "이닝수"],
  er: ["자책", "er", "ER", "자책점"],
  so: ["탈삼진", "so", "SO", "삼진", "삼진수"],
  pHits: ["피안타", "피안타수", "phits", "피H"],
  win: ["승", "win", "W"],
  loss: ["패", "loss", "L"],
  saves: ["세이브", "saves", "sv", "SV", "세"],
};

function normalizeHeader(h) {
  return String(h).replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\s+/g, "");
}

function mapHeaders(headerRow) {
  const idx = {};
  headerRow.forEach((raw, i) => {
    const key = normalizeHeader(raw);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.some((a) => normalizeHeader(a) === key)) {
        idx[field] = i;
      }
    }
  });
  return idx;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { headers: [], rows: [] };
  const rows = [];
  for (const line of lines) {
    const cells = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        inQ = !inQ;
        continue;
      }
      if ((c === "," || c === "\t") && !inQ) {
        cells.push(cur.trim());
        cur = "";
        continue;
      }
      cur += c;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return { headers: rows[0], rows: rows.slice(1) };
}

function cell(row, idx, field) {
  if (idx[field] === undefined) return "";
  return row[idx[field]] ?? "";
}

function toInt(v) {
  const n = parseInt(String(v).replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function parseInnings(s) {
  const t = String(s).trim();
  if (!t) return 0;
  const m = t.match(/^(\d+)\s*(\d)?\/(\d)?/);
  if (!m) return parseFloat(t) || 0;
  const whole = parseInt(m[1], 10);
  const outs = m[2] ? parseInt(m[2], 10) : 0;
  return Math.round((whole + outs / 3) * 10) / 10;
}

function normalizeTeam(raw) {
  const t = String(raw).trim();
  if (!t) return "";
  if (Object.values(TEAM_SHORT).includes(t)) return t;
  if (TEAM_SHORT[t]) return TEAM_SHORT[t];
  for (const [short, full] of Object.entries(TEAM_SHORT)) {
    if (t.includes(short) || t.includes(full.replace(/\s/g, ""))) return full;
  }
  return t;
}

function readCsvFile(filename) {
  const file = path.join(DATA_DIR, filename);
  if (!fs.existsSync(file)) {
    throw new Error(`파일 없음: ${file}\nKBO에서 받은 CSV를 data/${filename} 로 저장해 주세요.`);
  }
  return parseCsv(fs.readFileSync(file, "utf8"));
}

async function importBatters() {
  const { headers, rows } = readCsvFile("batters.csv");
  const idx = mapHeaders(headers);
  if (idx.name === undefined || idx.team === undefined) {
    throw new Error("batters.csv: '이름', '팀' 열을 찾을 수 없습니다. data/README.md 참고");
  }

  let n = 0;
  for (const row of rows) {
    const name = cell(row, idx, "name");
    if (!name) continue;
    const team = normalizeTeam(cell(row, idx, "team"));
    const number = toInt(cell(row, idx, "number")) || 0;
    const position = cell(row, idx, "position") || "타자";
    const ab = toInt(cell(row, idx, "ab"));
    if (ab <= 0 && toInt(cell(row, idx, "hits")) <= 0) continue;

    const player = await Player.create({
      name,
      number,
      team,
      position,
      type: "타자",
    });

    await BattingRecord.create({
      player: player._id,
      gameDate: PERIOD_END,
      opponent: OPPONENT_LABEL,
      ab,
      hits: toInt(cell(row, idx, "hits")),
      doubles: toInt(cell(row, idx, "doubles")),
      triples: toInt(cell(row, idx, "triples")),
      hr: toInt(cell(row, idx, "hr")),
      bb: toInt(cell(row, idx, "bb")),
      hbp: toInt(cell(row, idx, "hbp")),
      sf: toInt(cell(row, idx, "sf")),
      rbi: toInt(cell(row, idx, "rbi")),
    });
    n++;
  }
  return n;
}

async function importPitchers() {
  const { headers, rows } = readCsvFile("pitchers.csv");
  const idx = mapHeaders(headers);
  if (idx.name === undefined || idx.team === undefined) {
    throw new Error("pitchers.csv: '이름', '팀' 열을 찾을 수 없습니다.");
  }

  let n = 0;
  for (const row of rows) {
    const name = cell(row, idx, "name");
    if (!name) continue;
    const team = normalizeTeam(cell(row, idx, "team"));
    const number = toInt(cell(row, idx, "number")) || 0;
    const position = cell(row, idx, "position") || "투수";
    const ip = parseInnings(cell(row, idx, "ip"));
    if (ip <= 0) continue;

    const player = await Player.create({
      name,
      number,
      team,
      position,
      type: "투수",
    });

    await PitchingRecord.create({
      player: player._id,
      gameDate: PERIOD_END,
      opponent: OPPONENT_LABEL,
      ip,
      er: toInt(cell(row, idx, "er")),
      so: toInt(cell(row, idx, "so")),
      bb: toInt(cell(row, idx, "bb")),
      hits: toInt(cell(row, idx, "pHits")),
      win: toInt(cell(row, idx, "win")),
      loss: toInt(cell(row, idx, "loss")),
      saves: toInt(cell(row, idx, "saves")),
    });
    n++;
  }
  return n;
}

async function run() {
  const clear = process.argv.includes("--clear");

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("DB 연결 OK");

  if (clear) {
    await BattingRecord.deleteMany({});
    await PitchingRecord.deleteMany({});
    await Player.deleteMany({});
    console.log("기존 선수·기록 삭제 완료");
  }

  const batters = await importBatters();
  const pitchers = await importPitchers();
  console.log(`CSV 반영 완료: 타자 ${batters}명, 투수 ${pitchers}명`);
  console.log(`기준: ${OPPONENT_LABEL}, 날짜 2026-05-31`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
