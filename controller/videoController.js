const { extractMeta } = require('../utils/videoHelper');
const videoRepo = require('../db/repos/videoRepo');
const fs = require('fs').promises;
const path = require('path');
const { score } = require('../utils/hotScore');


exports.uploadVideo = async (req, res, next) => {
    try {
        if (!req.file) return res.status(400).json({ message: '未选择视频' });

        const userId = req.user.userId;
        const { title, description, tags, categoryId } = req.body; // ★ 新增字段
        const file = req.file;
        const videoPath = `/uploads/video/${file.filename}`;
        const absPath = path.resolve(file.path);

        // console.log('>>> 入库 videoPath :', videoPath); // 3. 看相对路径
        // console.log('>>> 绝对路径 absPath :', absPath); // 4. 看绝对路径
        // 1. 提取时长 & 封面
        const { duration, coverPath } = await extractMeta(absPath);

        // 2. 入库（把新字段一并带过去）
        const videoId = await videoRepo.createVideo({
            userId,
            title: title || file.originalname,
            description: description || null,
            tags: tags || null,
            categoryId: categoryId || null,
            cover: coverPath,
            videoPath,
            size: file.size,
            duration,
            status: 1, // 默认正常
            likes: 0,
            views: 0,
            comments: 0
        });

        // 3. 返回
        res.status(201).json({
            message: '上传成功',
            data: {
                videoId,
                title: title || file.originalname,
                description,
                tags,
                categoryId,
                cover: coverPath,
                playUrl: videoPath,
                duration
            }
        });
    } catch (e) {
        if (req.file) await fs.unlink(req.file.path);
        next(e);
    }
};

exports.listVideos = async (req, res, next) => {
    try {
        // 页码参数（Postman 里传 ?page=2&pageSize=5）
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 10;
        const data = await videoRepo.listPage(page, pageSize); // ★ 先声明
        // console.log('>>> 准备发响应，headersSent?', res.headersSent);
        if (res.headersSent) return;
        return res.json({ message: 'success', data });        // ★ 再使用
    } catch (e) {
        next(e);
    }
};

exports.getVideo = async (req, res, next) => {
    try {
        const videoId = parseInt(req.params.id);
        const userId = req.user?.userId || null;   // 未登录传 null
        const detail = await videoRepo.getVideoDetail(videoId, userId);
        await score(videoId, 'view');
        if (!detail) return res.status(404).json({ message: '视频不存在' });
        return res.json({ message: 'success', data: detail });
    } catch (e) {
        next(e);
    }
};