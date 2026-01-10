const forwardRepo = require('../db/repos/forwardRepo');

exports.forwardVideo = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const videoId = parseInt(req.body.videoId);
        const message = (req.body.message || '').trim().slice(0, 200);
        const row = await forwardRepo.forwardVideo(userId, videoId, message);
        return res.status(201).json({ message: '转发成功', data: row });
    } catch (e) {
        next(e);
    }
};

exports.listForwards = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const list = await forwardRepo.listForwards(userId, page, pageSize);
        return res.json({ message: 'success', data: { list } });
    } catch (e) {
        next(e);
    }
};