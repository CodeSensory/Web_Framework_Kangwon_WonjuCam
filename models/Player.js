const mongoose = require("mongoose");

// 선수 스키마 정의
const PlayerSchema = new mongoose.Schema({
  // 선수 이름
  name: {
    type: String,
    required: true,
  },
  // 등번호
  number: {
    type: Number,
    required: true,
  },
  // 소속 팀
  team: {
    type: String,
    required: true,
  },
  // 포지션 (예: 투수, 포수, 1루수 ...)
  position: {
    type: String,
    required: true,
  },
  // 선수 유형 : 타자 또는 투수
  type: {
    type: String,
    enum: ["타자", "투수"],
    required: true,
  },
  // 등록일
  createdAt: {
    type: Date,
    default: Date.now(),
  },
});

module.exports = mongoose.model("Player", PlayerSchema);
