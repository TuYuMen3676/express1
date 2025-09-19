const videoLikeRepo = require('../db/repos/videoLikeRepo');
const { score } = require('../utils/hotScore');
exports.like = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const userId = req.user.userId;
        const { action, likes, dislikes } = await videoLikeRepo.toggleLike(videoId, userId, 1);
        // 热度反向
        if (action === 'added') {
            await score(videoId, 'like', 1);
        } else if (action === 'canceled') {
            await score(videoId, 'like', -1);
        }
        return res.json({ message: 'success', data: { action, likes, dislikes } });
    } catch (e) { next(e); }
};

exports.dislike = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const userId = req.user.userId;
        const { action, likes, dislikes } = await videoLikeRepo.toggleLike(videoId, userId, 2);
        // 热度反向
        if (action === 'added') {
            await score(videoId, 'like', 1);
        } else if (action === 'canceled') {
            await score(videoId, 'like', -1);
        }
        return res.json({ message: 'success', data: { action, likes, dislikes } });
    } catch (e) { next(e); }
};