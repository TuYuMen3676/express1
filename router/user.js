const express = require('express');
const userController = require('../controller/userController');
const friendCtrl = require('../controller/friendController');
const router = express.Router();
const validate = require('../middleware/userValidate');
const { verifyToken } = require('../middleware/auth');
const validator = require('../middleware/validator');
const { userAction } = require('../middleware/rateLimit');
// ★ 头像上传专用中间件（复用你已有的配置）
const upload = require('../middleware/upload');   // 指向你配好的 multer


router.use((req, res, next) => {
    console.log('>>> 进入 /user 子路由：', req.method, req.url);
    next();
});

/* ===== 用户相关 ===== */
router
    // 用户登录
    .post('/login', validator.validate(validator.schemas.userLogin, 'body'), userAction, validate.validateUser, validate.handleUserValidation, userController.login)
    // 用户注册
    .post('/register', validator.validate(validator.schemas.userRegister, 'body'), validate.validateRegister, validate.handleUserValidation, userController.register)
    // 批量用户信息
    .post('/batch', verifyToken(), userController.batchUsers)
    // 用户头像上传
    .post('/headimg', verifyToken(), upload.single('headimg'), userController.headimg) // ★ 字段名统一
    // 用户信息
    .get('/profile', verifyToken(), userController.profile)
    // 频道信息
    .get('/channel/:id', validator.validate(validator.schemas.channelInfo, 'params'), verifyToken(false), userController.getChannel)
    // 用户信息修改
    .put('/update', validator.validate(validator.schemas.userUpdate, 'body'), verifyToken(), validate.validateUpdateUser, validate.handleValidationErrors, userController.updateUser)
    // 删除用户信息
    .delete('/:id', verifyToken(), userController.delete)
    // 加好友
    .post('/friend', verifyToken(true), userAction, friendCtrl.addFriend)
    // 删好友
    .delete('/friend/:id', verifyToken(true), userAction, friendCtrl.delFriend)
    // 好友列表
    .get('/friends', verifyToken(true), friendCtrl.listFriends)

module.exports = router;