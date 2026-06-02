const mongoose = require("mongoose");

// 투수 기록 스키마 (경기 1건 단위)
const PitchingRecordSchema = new mongoose.Schema({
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
  // 투구 이닝 (야구식 표기: 5.1 = 5와 1/3, 5.2 = 5와 2/3)
  ip: { type: Number, default: 0 },
  er: { type: Number, default: 0 }, // 자책점
  so: { type: Number, default: 0 }, // 탈삼진
  bb: { type: Number, default: 0 }, // 볼넷
  hits: { type: Number, default: 0 }, // 피안타
  win: { type: Number, default: 0 }, // 승 (해당 경기 1, 아니면 0)
  loss: { type: Number, default: 0 }, // 패
  saves: { type: Number, default: 0 }, // 세이브
});

module.exports = mongoose.model("PitchingRecord", PitchingRecordSchema);
