const followRepo = require('../db/repos/followRepo');
const { sql, getPool } = require('../db/db');

// 关注 / 取消关注
exports.toggleFollow = async (req, res, next) => {
    try {
        const userId = req.user.userId;               // 登录用户
        const channelId = parseInt(req.params.id);    // 被关注频道
        // 确认被关注的用户存在
        const pool = await getPool();
        const { recordset } = await pool.request()
            .input('cid', sql.BigInt, channelId)
            .query(`SELECT id FROM Users WHERE id = @cid`);
        if (!recordset.length) {
            return res.status(404).json({ message: '频道不存在' });
        }
        if (userId === channelId) return res.status(400).json({ message: '不能关注自己' });

        const action = req.body.action; // "follow" | "unfollow"
        if (action === 'follow') {
            const added = await followRepo.follow(userId, channelId);
            return res.json({ message: added ? '关注成功' : '已关注' });
        }
        if (action === 'unfollow') {
            const removed = await followRepo.unfollow(userId, channelId);
            return res.json({ message: removed ? '取消关注成功' : '未关注' });
        }
        return res.status(400).json({ message: 'action 只能为 follow 或 unfollow' });
    } catch (e) {
        next(e);
    }
};

// 频道关注数（公共）
exports.followerCount = async (req, res, next) => {
    try {
        const channelId = parseInt(req.params.id);
        const total = await followRepo.countFollowers(channelId);
        return res.json({ data: { total } });
    } catch (e) {
        next(e);
    }
};


// 关注列表（我关注的人）
exports.followingList = async (req, res, next) => {
    try {
        const userId = req.user.userId; // 必须登录
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const data = await followRepo.myFollowings(userId, page, pageSize);
        return res.json({ message: 'success', data });
    } catch (e) {
        next(e);
    }
};

// 粉丝列表（关注我的人）
exports.fanList = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const data = await followRepo.myFans(userId, page, pageSize);
        return res.json({ message: 'success', data });
    } catch (e) {
        next(e);
    }
};