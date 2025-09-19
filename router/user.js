const express = require('express');
const userController = require('../controller/userController');
const router = express.Router();
const validate = require('../middleware/userValidate');
const { verifyToken } = require('../middleware/auth');

// ★ 头像上传专用中间件（复用你已有的配置）
const upload = require('../middleware/upload');   // 指向你配好的 multer

/* ===== 用户相关 ===== */
router
    .post('/logins', validate.validateUser, validate.handleUserValidation, userController.login)
    .post('/registers', validate.validateRegister, validate.handleUserValidation, userController.register)
    .post('/batch', verifyToken(), userController.batchUsers)
    .post('/headimg', verifyToken(), upload.single('headimg'), userController.headimg) // ★ 字段名统一
    .delete('/:id', verifyToken(), userController.delete)
    .get('/profile', verifyToken(), userController.profile)
    .get('/channel/:id', verifyToken(false), userController.getChannel)
    .put('/update', verifyToken(), validate.validateUpdateUser, validate.handleValidationErrors, userController.updateUser);

module.exports = router;