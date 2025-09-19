const express = require('express');
const router = express.Router();
const commentController = require('../controller/commentController');
const { verifyToken } = require('../middleware/auth');

// 评论相关（挂在 /video 下，路径更语义）
router
    .post('/:id/comment', verifyToken(true), commentController.addComment)
    .get('/:id/comments', commentController.listComments)         // 公开
    .delete('/:commentId/commentdelete', verifyToken(true), commentController.deleteComment)

module.exports = router;