const multer = require('multer');

module.exports = function (err, req, res, next) {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: '文件不能超过 500 MB' });
        }
        return res.status(400).json({ message: err.message });
    }
    // 非 multer 错误直接往后扔
    next(err);
};