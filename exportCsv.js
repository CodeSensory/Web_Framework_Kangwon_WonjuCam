/**
 * heroesbaseball 공개 기록 → data/batters.csv, data/pitchers.csv 생성 (참고용)
 * 실행: npm run exportCsv
 */
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");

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

const TEAM = {
  KT: "KT 위즈",
  SSG: "SSG 랜더스",
  롯데: "롯데 자이언츠",
  NC: "NC 다이노스",
  삼성: "삼성 라이온즈",
  한화: "한화 이글스",
  LG: "LG 트윈스",
  두산: "두산 베어스",
  KIA: "KIA 타이거즈",
  키움: "키움 히어로즈",
};

function esc(v) {
  const s = String(v ?? "");
  return s.includes(",") ? `"${s.replace(/"/g, '""')}"` : s;
}

function line(arr) {
  return arr.map(esc).join(",");
}

async function main() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  const batHtml = await (await fetch("https://heroesbaseball.co.kr/stats/allBatter/list.do")).text();
  const batRows = parseTable(batHtml);

  const batHeader = [
    "이름",
    "팀",
    "등번호",
    "포지션",
    "타수",
    "안타",
    "2루타",
    "3루타",
    "홈런",
    "볼넷",
    "사구",
    "희생플라이",
    "타점",
  ];
  const batLines = [line(batHeader)];
  for (const c of batRows) {
    batLines.push(
      line([
        c[0],
        TEAM[c[1]] || c[1],
        0,
        "타자",
        c[4],
        c[7],
        c[8],
        c[9],
        c[10],
        c[15],
        c[16],
        c[14],
        c[6],
      ])
    );
  }
  fs.writeFileSync(path.join(DATA_DIR, "batters.csv"), batLines.join("\n"), "utf8");

  const pitHtml = await (await fetch("https://heroesbaseball.co.kr/stats/allPitcher/list.do")).text();
  const pitRows = parseTable(pitHtml);

  const pitHeader = ["이름", "팀", "등번호", "포지션", "이닝", "자책", "탈삼진", "볼넷", "피안타", "승", "패", "세이브"];
  const pitLines = [line(pitHeader)];
  for (const c of pitRows) {
    pitLines.push(
      line([
        c[0],
        TEAM[c[1]] || c[1],
        0,
        "투수",
        c[8],
        c[15],
        c[13],
        c[11],
        c[9],
        c[4],
        c[5],
        c[6],
      ])
    );
  }
  fs.writeFileSync(path.join(DATA_DIR, "pitchers.csv"), pitLines.join("\n"), "utf8");

  console.log(`저장: data/batters.csv (${batRows.length}행)`);
  console.log(`저장: data/pitchers.csv (${pitRows.length}행)`);
  console.log("KBO 기록실 CSV로 교체 후: npm run importCsv -- --clear");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
