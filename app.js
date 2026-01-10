const express = require('express');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const cors = require('cors');
const http = require('http');
const morgan = require('morgan');//跨域处理
const router = require('./router');//路由
const { responseMiddleware } = require('./middleware/respons');
const createSocketServer = require('./socket');
const app = express();


const server = http.createServer(app);



app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], // 前端开发地址
  credentials: true, // 允许携带 cookie
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
// 挂载统一 API 前缀
app.use(responseMiddleware);
app.use(express.json())//解析客户端发来的json数据
app.use(express.urlencoded())//解析客户端发来的urlencoded数据
app.use('/api/v1', router);

// 静态文件服务 - 让外部可以访问上传的图片
app.use('/uploads/headimg', express.static(path.join(__dirname, 'public/uploads/headimg')));
app.use('/uploads/video', express.static(path.join(__dirname, 'public/uploads/video')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(morgan('dev'));//在开发下允许服务器打印请求日志
createSocketServer(server)//创建socket服务
ffmpeg.setFfmpegPath('F:\\ffmpeg-8.0-full_build-shared\\bin\\ffmpeg.exe');


// 统一错误处理
app.use((err, req, res, next) => {
  console.error(err); // 打印堆栈方便后端调试
  res.status(err.status || 500).json({
    message: err.message || '服务器内部错误'
  });
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
