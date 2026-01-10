const express = require('express');
const router = express.Router();
const commentController = require('../controller/commentController');
const { verifyToken } = require('../middleware/auth');
const validator = require('../middleware/validator');
const { userAction } = require('../middleware/rateLimit')

// 评论相关（挂在 /video 下，路径更语义）
router
    // 发表评论(登录用户)
    .post('/:id/comment', verifyToken(true), commentController.addComment)
    // 获取评论列表(无需登录)
    .get('/:id/comments', commentController.listComments)
    // 删除评论(登录用户,或作者)
    .delete('/:commentId/commentdelete', validator.validate(validator.schemas.commentAdd, 'body'), verifyToken(true), commentController.deleteComment)
    // 热评列表
    .get('/:id/comments/hot', commentController.listHotComments)
    // 评论点赞
    .post('/comment/:commentId/like', verifyToken(true), userAction, commentController.toggleCommentLike)
module.exports = router;