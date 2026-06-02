const mongoose = require("mongoose");
const asynchandler = require("express-async-handler");
const dns = require("dns");
require("dotenv").config(); // .env 파일 사용하기 위해

// 일부 로컬 환경(윈도우 등)에서 mongodb+srv 의 DNS SRV 조회가 실패하는 문제 방지
// Render 등 배포 환경에서는 자체 DNS를 사용해야 하므로 적용하지 않음
if (!process.env.RENDER) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const connectDb = asynchandler(async () => {
  const connect = await mongoose.connect(process.env.MONGODB_URI); // .env 파일에 MONGODB_URI 변수에 DB 주소를 넣어둠
  console.log(`DB connectd: ${connect.connection.host}`); // DB 연결 성공시 콘솔에 출력
});

module.exports = connectDb;
