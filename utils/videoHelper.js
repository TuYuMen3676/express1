// utils/videoHelper.js
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');

// 让 fluent-ffmpeg 找到二进制
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const ffprobePath = require('ffprobe-static').path;
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath);

/**
 * 提取视频元数据 & 生成封面
 * @param  {string} videoPath  视频绝对路径
 * @return {Promise<{duration:number, coverPath:string}>}
 */
async function extractMeta(videoPath) {
    const dir = path.dirname(videoPath);
    const name = path.parse(videoPath).name;
    const coverName = `${name}.jpg`;
    const coverPath = path.join(dir, coverName);

    // 1. 第 1 秒截图
    await new Promise((res, rej) => {
        ffmpeg(videoPath)
            .screenshots({
                timestamps: ['1'],
                folder: dir,
                filename: coverName,
                size: '320x240'
            })
            .on('end', res)
            .on('error', rej);
    });

    // 2. 读时长
    const meta = await new Promise((res, rej) => {
        ffmpeg.ffprobe(videoPath, (err, data) => (err ? rej(err) : res(data)));
    });

    return {
        duration: Math.round(meta.format.duration),
        coverPath: `/uploads/video/${coverName}`   // 相对 URL，给前端用
    };
}

module.exports = { extractMeta };