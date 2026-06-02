const express = require("express");
const router = express.Router();
const asyncHandler = require("express-async-handler");
const adminLayout = "../views/layouts/admin";
const adminLayout2 = "../views/layouts/admin-nologout";
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

const User = require("../models/User");
const Player = require("../models/Player");
const BattingRecord = require("../models/BattingRecord");
const PitchingRecord = require("../models/PitchingRecord");
const { battingStats, pitchingStats } = require("../utils/stats");

/**
 * Check Login
 */
const checkLogin = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    res.redirect("/admin");
  } else {
    try {
      const decoded = jwt.verify(token, jwtSecret);
      req.userId = decoded.userId;
      next();
    } catch (error) {
      res.redirect("/admin");
    }
  }
};

/**
 * GET /admin
 * 관리자 로그인 페이지
 */
router.get(
  "/admin",
  asyncHandler(async (req, res) => {
    const locals = { title: "관리자 로그인" };
    res.render("admin/index", { locals, layout: adminLayout2 });
  })
);

/**
 * POST /admin
 * 로그인 처리
 */
router.post(
  "/admin",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "일치하는 사용자가 없습니다." });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: "비밀번호가 일치하지 않습니다." });
    }

    const token = jwt.sign({ userId: user._id }, jwtSecret);
    res.cookie("token", token, { httpOnly: true });

    res.redirect("/manage");
  })
);

/**
 * GET /logout
 * 로그아웃
 */
router.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/");
});

/**
 * GET /manage
 * 선수 관리 목록
 */
router.get(
  "/manage",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "선수 관리" };
    const players = await Player.find({}).sort({ team: 1, number: 1 });
    res.render("admin/players", { locals, players, layout: adminLayout });
  })
);

/**
 * GET /manage/add
 * 선수 등록 폼
 */
router.get(
  "/manage/add",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "선수 등록" };
    res.render("admin/addPlayer", { locals, layout: adminLayout });
  })
);

/**
 * POST /manage/add
 * 선수 등록
 */
router.post(
  "/manage/add",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { name, number, team, position, type } = req.body;
    await Player.create({ name, number, team, position, type });
    res.redirect("/manage");
  })
);

/**
 * GET /manage/edit/:id
 * 선수 수정 폼
 */
router.get(
  "/manage/edit/:id",
  checkLogin,
  asyncHandler(async (req, res) => {
    const locals = { title: "선수 수정" };
    const player = await Player.findById(req.params.id);
    res.render("admin/editPlayer", { locals, player, layout: adminLayout });
  })
);

/**
 * PUT /manage/edit/:id
 * 선수 수정
 */
router.put(
  "/manage/edit/:id",
  checkLogin,
  asyncHandler(async (req, res) => {
    const { name, number, team, position, type } = req.body;
    await Player.findByIdAndUpdate(req.params.id, { name, number, team, position, type });
    res.redirect("/manage");
  })
);

/**
 * DELETE /manage/delete/:id
 * 선수 삭제 (해당 선수의 기록도 함께 삭제)
 */
router.delete(
  "/manage/delete/:id",
  checkLogin,
  asyncHandler(async (req, res) => {
    await BattingRecord.deleteMany({ player: req.params.id });
    await PitchingRecord.deleteMany({ player: req.params.id });
    await Player.findByIdAndDelete(req.params.id);
    res.redirect("/manage");
  })
);

/**
 * GET /manage/:id/records
 * 선수의 경기 기록 관리 페이지
 */
router.get(
  "/manage/:id/records",
  checkLogin,
  asyncHandler(async (req, res) => {
    const player = await Player.findById(req.params.id);
    const locals = { title: `${player.name} 기록 관리` };

    const battingRecords = await BattingRecord.find({ player: player._id }).sort({ gameDate: -1 });
    const pitchingRecords = await PitchingRecord.find({ player: player._id }).sort({ gameDate: -1 });

    res.render("admin/playerRecords", {
      locals,
      player,
      battingRecords,
      pitchingRecords,
      batting: battingStats(battingRecords),
      pitching: pitchingStats(pitchingRecords),
      layout: adminLayout,
    });
  })
);

/**
 * POST /manage/:id/batting
 * 타격 기록 추가
 */
router.post(
  "/manage/:id/batting",
  checkLogin,
  asyncHandler(async (req, res) => {
    const b = req.body;
    await BattingRecord.create({
      player: req.params.id,
      gameDate: b.gameDate,
      opponent: b.opponent,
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
    res.redirect(`/manage/${req.params.id}/records`);
  })
);

/**
 * GET /manage/batting/:recordId/edit
 * 타격 기록 수정 폼
 */
router.get(
  "/manage/batting/:recordId/edit",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await BattingRecord.findById(req.params.recordId);
    const player = await Player.findById(record.player);
    const locals = { title: "타격 기록 수정" };
    res.render("admin/editBatting", { locals, record, player, layout: adminLayout });
  })
);

/**
 * PUT /manage/batting/:recordId/edit
 * 타격 기록 수정
 */
router.put(
  "/manage/batting/:recordId/edit",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await BattingRecord.findById(req.params.recordId);
    const b = req.body;
    await BattingRecord.findByIdAndUpdate(req.params.recordId, {
      gameDate: b.gameDate,
      opponent: b.opponent,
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
    res.redirect(`/manage/${record.player}/records`);
  })
);

/**
 * DELETE /manage/batting/:recordId
 * 타격 기록 삭제
 */
router.delete(
  "/manage/batting/:recordId",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await BattingRecord.findById(req.params.recordId);
    const playerId = record.player;
    await BattingRecord.findByIdAndDelete(req.params.recordId);
    res.redirect(`/manage/${playerId}/records`);
  })
);

/**
 * POST /manage/:id/pitching
 * 투수 기록 추가
 */
router.post(
  "/manage/:id/pitching",
  checkLogin,
  asyncHandler(async (req, res) => {
    const p = req.body;
    await PitchingRecord.create({
      player: req.params.id,
      gameDate: p.gameDate,
      opponent: p.opponent,
      ip: p.ip,
      er: p.er,
      so: p.so,
      bb: p.bb,
      hits: p.hits,
      win: p.win,
      loss: p.loss,
      saves: p.saves,
    });
    res.redirect(`/manage/${req.params.id}/records`);
  })
);

/**
 * GET /manage/pitching/:recordId/edit
 * 투수 기록 수정 폼
 */
router.get(
  "/manage/pitching/:recordId/edit",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await PitchingRecord.findById(req.params.recordId);
    const player = await Player.findById(record.player);
    const locals = { title: "투수 기록 수정" };
    res.render("admin/editPitching", { locals, record, player, layout: adminLayout });
  })
);

/**
 * PUT /manage/pitching/:recordId/edit
 * 투수 기록 수정
 */
router.put(
  "/manage/pitching/:recordId/edit",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await PitchingRecord.findById(req.params.recordId);
    const p = req.body;
    await PitchingRecord.findByIdAndUpdate(req.params.recordId, {
      gameDate: p.gameDate,
      opponent: p.opponent,
      ip: p.ip,
      er: p.er,
      so: p.so,
      bb: p.bb,
      hits: p.hits,
      win: p.win,
      loss: p.loss,
      saves: p.saves,
    });
    res.redirect(`/manage/${record.player}/records`);
  })
);

/**
 * DELETE /manage/pitching/:recordId
 * 투수 기록 삭제
 */
router.delete(
  "/manage/pitching/:recordId",
  checkLogin,
  asyncHandler(async (req, res) => {
    const record = await PitchingRecord.findById(req.params.recordId);
    const playerId = record.player;
    await PitchingRecord.findByIdAndDelete(req.params.recordId);
    res.redirect(`/manage/${playerId}/records`);
  })
);

module.exports = router;
