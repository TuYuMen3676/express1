const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');//跨域处理
const router = require('./router');//路由
const { responseMiddleware } = require('./middleware/respons');
// 在 app.js 或入口文件顶部添加
console.log('JWT Secret:', process.env.JWT_SECRET || 'using default secret');
const app = express();

app.use(responseMiddleware);
app.use(express.json())//解析客户端发来的json数据
app.use(express.urlencoded())//解析客户端发来的urlencoded数据
// 静态文件服务 - 让外部可以访问上传的图片
app.use('/uploads/headimg', express.static(path.join(__dirname, 'public/uploads/headimg')));
app.use('/uploads/video', express.static(path.join(__dirname, 'public/uploads/video')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cors())//允许服务器跨域请求
app.use(morgan('dev'));//在开发下允许服务器打印请求日志
app.use('/api/v1', router)//路由前缀设置
app.use((err, req, res, next) => {
  console.error(err); // 打印堆栈方便后端调试
  res.status(err.status || 500).json({
    message: err.message || '服务器内部错误'
  });
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
