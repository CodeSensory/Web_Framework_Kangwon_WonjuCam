const express = require("express");
const router = express.Router();
const mainLayout = "../views/layouts/main.ejs";
const asynchandler = require("express-async-handler");
const Player = require("../models/Player");
const BattingRecord = require("../models/BattingRecord");
const PitchingRecord = require("../models/PitchingRecord");
const { battingStats, pitchingStats } = require("../utils/stats");

/**
 * GET /
 * 홈 - 타자/투수 순위표
 */
router.get(
  ["/", "/home"],
  asynchandler(async (req, res) => {
    const locals = { title: "야구 기록실" };

    const batters = await Player.find({ type: "타자" });
    const pitchers = await Player.find({ type: "투수" });

    // 타자별 누적 통계 (타석이 있는 선수만)
    const battingRows = [];
    for (const p of batters) {
      const recs = await BattingRecord.find({ player: p._id });
      const stats = battingStats(recs);
      if (stats.ab > 0) battingRows.push({ player: p, stats });
    }

    // 투수별 누적 통계 (투구 이닝이 있는 선수만)
    const pitchingRows = [];
    for (const p of pitchers) {
      const recs = await PitchingRecord.find({ player: p._id });
      const stats = pitchingStats(recs);
      if (stats.innings > 0) pitchingRows.push({ player: p, stats });
    }

    const byAvg = [...battingRows].sort((a, b) => b.stats.avg - a.stats.avg).slice(0, 10);
    const byHr = [...battingRows].sort((a, b) => b.stats.hr - a.stats.hr).slice(0, 10);
    const byEra = [...pitchingRows].sort((a, b) => a.stats.era - b.stats.era).slice(0, 10);
    const byWin = [...pitchingRows].sort((a, b) => b.stats.win - a.stats.win).slice(0, 10);

    res.render("index", { locals, byAvg, byHr, byEra, byWin, layout: mainLayout });
  })
);

/**
 * GET /players
 * 선수 목록
 */
router.get(
  "/players",
  asynchandler(async (req, res) => {
    const locals = { title: "선수 목록" };
    const players = await Player.find({}).sort({ team: 1, number: 1 });
    res.render("players", { locals, players, layout: mainLayout });
  })
);

/**
 * GET /player/:id
 * 선수 상세 - 누적 통계 + 경기별 기록
 */
router.get(
  "/player/:id",
  asynchandler(async (req, res) => {
    const player = await Player.findById(req.params.id);
    const locals = { title: player.name };

    const battingRecords = await BattingRecord.find({ player: player._id }).sort({ gameDate: -1 });
    const pitchingRecords = await PitchingRecord.find({ player: player._id }).sort({ gameDate: -1 });

    const batting = battingStats(battingRecords);
    const pitching = pitchingStats(pitchingRecords);

    res.render("player", {
      locals,
      player,
      batting,
      pitching,
      battingRecords,
      pitchingRecords,
      layout: mainLayout,
    });
  })
);

/**
 * GET /about
 * 서비스 소개
 */
router.get("/about", (req, res) => {
  res.render("about", { locals: { title: "소개" }, layout: mainLayout });
});

module.exports = router;
