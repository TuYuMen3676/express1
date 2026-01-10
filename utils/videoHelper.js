// middleware/videoGuard.js
const ffmpeg = require('fluent-ffmpeg');
const ffprobe = require('ffprobe-static');
const path = require('path');
const fs = require('fs').promises;   // 用于 unlink
const sharp = require('sharp');
ffmpeg.setFfprobePath(ffprobe.path);

const MAX_SIZE = 500 * 1024 * 1024; // 500 MB
const MAX_DURATION = 30 * 60;       // 30 分钟
const COVER_WIDTH = parseInt(process.env.COVER_WIDTH) || 320;
const COVER_HEIGHT = parseInt(process.env.COVER_HEIGHT) || 180;
const COVER_QUALITY = parseInt(process.env.COVER_QUALITY) || 80;
// 提取封面并压缩
async function extractMeta(videoPath) {
    const dir = path.dirname(videoPath);
    const name = path.parse(videoPath).name;
    const rawName = `${name}_raw.jpg`;      // ffmpeg 先截原始图
    const coverName = `${name}.jpg`;        // 最终压缩图
    const rawPath = path.join(dir, rawName);
    const coverPath = path.join(dir, coverName);

    // 1. 第 1 秒原始截图
    await new Promise((res, rej) => {
        ffmpeg(videoPath)
            .screenshots({
                timestamps: ['1'],
                folder: dir,
                filename: rawName,
                size: '?x720' // 先截 720p 原图，保证清晰度
            })
            .on('end', res)
            .on('error', rej);
    });

    // 2. sharp 压缩：固定 320x180、80% 质量、<100KB
    await sharp(rawPath)
        .resize(COVER_WIDTH, COVER_HEIGHT, { fit: 'cover' })
        .jpeg({ quality: COVER_QUALITY })
        .toFile(coverPath);

    // 3. 删除原图，只留压缩图
    await fs.unlink(rawPath);

    // 4. 读时长
    const meta = await new Promise((res, rej) => {
        ffmpeg.ffprobe(videoPath, (err, data) => (err ? rej(err) : res(data)));
    });

    return {
        duration: Math.round(meta.format.duration),
        coverPath: `/uploads/video/${coverName}` // 返回相对路径
    };
}

async function videoCheck(req, res, next) {
    if (!req.file) return next(); // 让 multer 错误先处理

    const file = req.file;
    // ① 大小检查
    if (file.size > MAX_SIZE) {
        const err = new Error('视频大小不能超过 500 MB');
        err.status = 413;
        throw err;
    }


    // ② 时长检查
    const meta = await new Promise((res, rej) => {
        ffmpeg.ffprobe(file.path, (err, data) => (err ? rej(err) : res(data)));
    });
    const duration = meta.format.duration;
    if (duration > MAX_DURATION) {
        const err = new Error('视频时长不能超过 30 分钟');
        err.status = 413;
        throw err;
    }
    next();

};

async function getVideoTime(videoPath) {
    const meta = await new Promise((res, rej) => {
        ffmpeg.ffprobe(videoPath, (err, data) => (err ? rej(err) : res(data)));
    });
    return Math.round(meta.format.duration); // 只返回时长（秒）
}


module.exports = { videoCheck, extractMeta, getVideoTime };