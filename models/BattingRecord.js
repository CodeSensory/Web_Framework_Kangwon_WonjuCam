const mongoose = require("mongoose");

// 타격 기록 스키마 (경기 1건 단위)
const BattingRecordSchema = new mongoose.Schema({
  // 어떤 선수의 기록인지 (Player 참조)
  player: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Player",
    required: true,
  },
  // 경기 날짜
  gameDate: {
    type: Date,
    required: true,
  },
  // 상대 팀
  opponent: {
    type: String,
    required: true,
  },
  ab: { type: Number, default: 0 }, // 타수
  hits: { type: Number, default: 0 }, // 안타
  doubles: { type: Number, default: 0 }, // 2루타
  triples: { type: Number, default: 0 }, // 3루타
  hr: { type: Number, default: 0 }, // 홈런
  bb: { type: Number, default: 0 }, // 볼넷
  hbp: { type: Number, default: 0 }, // 사구
  sf: { type: Number, default: 0 }, // 희생플라이
  rbi: { type: Number, default: 0 }, // 타점
});

module.exports = mongoose.model("BattingRecord", BattingRecordSchema);
