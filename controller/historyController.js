// historyController.js
const historyRepo = require('../db/repos/historyRepo');

exports.listHistory = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const list = await historyRepo.listHistory(userId, page, pageSize);
        return res.json({ message: 'success', data: { list } });
    } catch (e) {
        next(e);
    }
};