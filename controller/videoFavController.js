const videoFavRepo = require('../db/repos/videoFavRepo');
const { score } = require('../utils/hotScore');
/** 收藏/取消 */
exports.toggleFavorite = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const userId = req.user.userId;
        const { action, favorites } = await videoFavRepo.toggleFavorite(videoId, userId);
        // 热度反向
        if (action === 'added') {
            await score(videoId, 'favorite', 1);
        } else if (action === 'canceled') {
            await score(videoId, 'favorite', -1);
        }
        if (action === 'NOT_FOUND') {
            return res.status(404).json({ message: '视频不存在或已被删除' });
        }
        return res.json({
            message: 'success',
            data: { action, favorites }   // 前端可直接更新数字
        });
    } catch (e) { next(e); }
};

/** 我的收藏列表 */
exports.listFavorites = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const data = await videoFavRepo.listFavorites(userId, page, pageSize);
        return res.json({ message: 'success', data });
    } catch (e) { next(e); }
};