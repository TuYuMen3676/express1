const commentRepo = require('../db/repos/commentRepo');
const { filter } = require('../utils/sensitive');
const { sql, getPool } = require('../db/db');
// 发表评论
exports.addComment = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const videoId = parseInt(req.params.id);
        const { content, parentId = null } = req.body;
        content = filter(req.body.content);
        if (!content || content.trim().length < 1) {
            return res.status(400).json({ message: '评论内容不能为空' });
        }
        const row = await commentRepo.addComment({ videoId, userId, parentId, content });
        await commentRepo.incVideoComment(videoId); // +1
        return res.status(201).json({ message: '发表成功', data: row });
    } catch (e) {
        next(e);
    }
};

// 评论列表（分页，含二级评论）
exports.listComments = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;

        const data = await commentRepo.listComments(videoId, page, pageSize);
        return res.json({ message: 'success', data });
    } catch (e) {
        next(e);
    }
};

// 删除评论（本人）
exports.deleteComment = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const commentId = parseInt(req.params.commentId);

        const pool = await getPool();
        //查出视频作者
        // 先根据评论 id 把 videoId 查出来
        const { recordset: c } = await pool.request()
            .input('cid', sql.BigInt, commentId)
            .query(`
    SELECT c.videoId,
           v.userId AS videoOwnerId   -- 视频作者
    FROM Comments c
    JOIN Videos v ON v.id = c.videoId
    WHERE c.id = @cid AND c.status = 1`);
        if (!c.length) return res.status(404).json({ message: '该评论不存在或已被删除' });
        const { videoId, videoOwnerId } = c[0];

        const ok = await commentRepo.deleteComment(commentId, userId, videoOwnerId);
        if (ok === 0) {
            return res.status(404).json({ message: '该评论不存在或已被删除' });
        }
        if (ok === -1) {
            return res.status(403).json({ message: '只能删除自己的评论' });
        }
        // 正常成功
        await commentRepo.decVideoComment(videoId);
        return res.json({ message: '删除成功' });
    } catch (e) {
        next(e);
    }
};

//评论点赞
exports.toggleCommentLike = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const commentId = parseInt(req.params.commentId);
        const delta = await commentRepo.toggleCommentLike(userId, commentId);
        await commentRepo.updateCommentLikeCount(commentId, delta);
        return res.json({ message: delta > 0 ? '点赞成功' : '取消点赞', delta });
    } catch (e) {
        next(e);
    }
};

//热评列表
exports.listHotComments = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;

        const list = await commentRepo.listHotComments(videoId, page, pageSize);
        return res.json({ message: 'success', data: { list } });
    } catch (e) {
        next(e);
    }
};