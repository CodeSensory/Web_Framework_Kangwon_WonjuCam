// 관리자 계정을 한 번 생성하는 스크립트
// 실행: npm run createAdmin  (.env의 ADMIN_USERNAME, ADMIN_PASSWORD 사용)
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const dns = require("dns");
const User = require("./models/User");

// mongodb+srv 의 DNS SRV 조회 실패 방지 (로컬 전용, config/db.js와 동일)
if (!process.env.RENDER) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  const existing = await User.findOne({ username });
  if (existing) {
    console.log(`이미 존재하는 계정입니다: ${username}`);
  } else {
    const hashed = await bcrypt.hash(password, 10);
    await User.create({ username, password: hashed });
    console.log(`관리자 계정 생성 완료: ${username}`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
