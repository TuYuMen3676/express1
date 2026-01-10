const searchRepo = require('../db/repos/searchRepo');




exports.searchVideos = async (req, res, next) => {
    console.log('>>> 进入 video search 控制器：', req.query);

    try {
        const keyword = req.query.q?.trim();
        if (!keyword) return res.status(400).json({ message: '关键词不能为空' });
        const kw = `${keyword}%`;   // ★ 前缀无 %，走索引
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const data = await searchRepo.searchVideos(kw, page, pageSize);
        return res.json({ message: 'success', data });
    } catch (e) {
        next(e);
    }
};