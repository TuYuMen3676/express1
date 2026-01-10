const friendRepo = require('../db/repos/friendRepo');

exports.addFriend = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const friendId = parseInt(req.body.friendId);
        if (userId === friendId) return res.status(400).json({ message: '不能加自己为好友' });
        const added = await friendRepo.addFriend(userId, friendId);
        return res.json({ message: added ? '添加成功' : '已是好友' });
    } catch (e) {
        next(e);
    }
};

exports.delFriend = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const friendId = parseInt(req.params.friendId);
        await friendRepo.delFriend(userId, friendId);
        return res.json({ message: '已删除好友' });
    } catch (e) {
        next(e);
    }
};

exports.listFriends = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const list = await friendRepo.listFriends(userId, page, pageSize);
        return res.json({ message: 'success', data: { list } });
    } catch (e) {
        next(e);
    }
};