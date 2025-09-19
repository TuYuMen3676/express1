// middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

// 正确的路径 - 确保指向 public/uploads/headimg
const uploadDir = path.join(__dirname, '../public/uploads/headimg');

// 确保目录存在
fs.ensureDirSync(uploadDir);
// console.log('文件将保存到:', uploadDir);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir); // 直接使用定义好的路径
    },
    filename: function (req, file, cb) {
        // 生成带扩展名的文件名
        const fileExt = path.extname(file.originalname);
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const finalFilename = uniqueName + fileExt;

        console.log('生成文件名:', finalFilename);
        cb(null, finalFilename);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        cb(null, true);
    } else {
        cb(new Error('只允许上传图片文件'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;