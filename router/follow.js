const express = require('express');
const router = express.Router();
const followController = require('../controller/followController');
const { verifyToken } = require('../middleware/auth');
const validator = require('../middleware/validator');
router
    // 关注/取消关注（需要登录）
    .post('/:id', validator.validate(validator.schemas.followToggle, 'body'), verifyToken(true), followController.toggleFollow)
    // 关注数（公共）
    .get('/:id/count', followController.followerCount)
    // 关注列表 & 粉丝列表（必须登录）
    .get('/following', verifyToken(true), followController.followingList)
    // 粉丝列表（必须登录）
    .get('/fans', verifyToken(true), followController.fanList)
module.exports = router;