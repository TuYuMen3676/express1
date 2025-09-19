const express = require('express');
const router = express.Router();
const followController = require('../controller/followController');
const { verifyToken } = require('../middleware/auth');

router
    // 关注/取消关注（需要登录）
    .post('/:id', verifyToken(true), followController.toggleFollow)
    // 关注数（公共）
    .get('/:id/count', followController.followerCount)
    // 关注列表 & 粉丝列表（必须登录）
    .get('/following', verifyToken(true), followController.followingList)
    .get('/fans', verifyToken(true), followController.fanList)
module.exports = router;