// 야구 기록(경기별 raw 데이터)을 받아 누적 통계를 계산하는 유틸

// 타율/출루율 등은 소수 3자리, 앞의 0을 떼서 표기 (예: 0.333 -> ".333")
function avgStr(n) {
  const s = n.toFixed(3);
  return s.startsWith("0") ? s.slice(1) : s;
}

// 야구식 이닝 표기(5.1=5와1/3, 5.2=5와2/3)를 실제 이닝 수로 변환
function ipToInnings(ip) {
  const whole = Math.floor(ip);
  const outs = Math.round((ip - whole) * 10); // 0, 1, 2
  return whole + outs / 3;
}

// 실제 이닝 수를 다시 야구식 표기 문자열로 변환 (예: 12.333 -> "12.1")
function inningsToStr(innings) {
  const whole = Math.floor(innings);
  const outs = Math.round((innings - whole) * 3); // 0, 1, 2
  if (outs === 3) return `${whole + 1}.0`;
  return `${whole}.${outs}`;
}

// 타자 누적 통계 계산
function battingStats(records) {
  const t = { ab: 0, hits: 0, doubles: 0, triples: 0, hr: 0, bb: 0, hbp: 0, sf: 0, rbi: 0 };
  records.forEach((r) => {
    t.ab += r.ab;
    t.hits += r.hits;
    t.doubles += r.doubles;
    t.triples += r.triples;
    t.hr += r.hr;
    t.bb += r.bb;
    t.hbp += r.hbp;
    t.sf += r.sf;
    t.rbi += r.rbi;
  });

  const singles = t.hits - t.doubles - t.triples - t.hr;
  const tb = singles + 2 * t.doubles + 3 * t.triples + 4 * t.hr; // 루타
  const avg = t.ab ? t.hits / t.ab : 0; // 타율
  const obpDen = t.ab + t.bb + t.hbp + t.sf;
  const obp = obpDen ? (t.hits + t.bb + t.hbp) / obpDen : 0; // 출루율
  const slg = t.ab ? tb / t.ab : 0; // 장타율
  const ops = obp + slg; // OPS

  return {
    games: records.length,
    ...t,
    tb,
    avg,
    obp,
    slg,
    ops,
    avgStr: avgStr(avg),
    obpStr: avgStr(obp),
    slgStr: avgStr(slg),
    opsStr: ops.toFixed(3),
  };
}

// 투수 누적 통계 계산
function pitchingStats(records) {
  let innings = 0;
  const t = { er: 0, so: 0, bb: 0, hits: 0, win: 0, loss: 0, saves: 0 };
  records.forEach((r) => {
    innings += ipToInnings(r.ip);
    t.er += r.er;
    t.so += r.so;
    t.bb += r.bb;
    t.hits += r.hits;
    t.win += r.win;
    t.loss += r.loss;
    t.saves += r.saves;
  });

  const era = innings ? (t.er * 9) / innings : 0; // 평균자책점
  const whip = innings ? (t.bb + t.hits) / innings : 0; // WHIP

  return {
    games: records.length,
    innings,
    ...t,
    era,
    whip,
    ipStr: inningsToStr(innings),
    eraStr: era.toFixed(2),
    whipStr: whip.toFixed(2),
  };
}

module.exports = { battingStats, pitchingStats, avgStr, inningsToStr };
