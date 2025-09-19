// middleware/videoUpload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

const videoDir = path.join(__dirname, '../public/uploads/video');
fs.ensureDirSync(videoDir);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        console.log('>>> multer destination:', videoDir); // 1. 看目录
        cb(null, videoDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const fn = Date.now() + '-' + Math.round(Math.random() * 1E9) + ext;
        console.log('>>> multer filename :', fn); // 2. 看文件名
        cb(null, fn);
    }
});

const fileFilter = (req, file, cb) => {
    // 视频 MIME 白名单
    const ok = /mp4|mov|avi|mkv|webm|flv|m3u8/.test(file.mimetype) && /mp4|mov|avi|mkv|webm|flv|m3u8/i.test(file.originalname);
    cb(null, ok);
};




module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: 500 * 1024 * 1024 } // 500 MB，可调
});