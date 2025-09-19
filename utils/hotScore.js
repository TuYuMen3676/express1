// utils/hotScore.js
const client = require('../db/redis');

const WEIGHT = { view: 1, like: 5, favorite: 8 };

/**
 * 给热门榜加分/减分
 * @param {number} videoId
 * @param {'view'|'like'|'favorite'} action
 * @param {number} direction  1 加分，-1 减分，默认 1
 */
async function score(videoId, action, direction = 1) {
    const w = WEIGHT[action] * direction;
    if (!w) return;
    if (!client.isOpen) throw new Error('Redis 未连接');
    await client.zIncrBy('hot:video', w, String(videoId));
    console.log(`[hot] video=${videoId} ${action}*${direction}  score=${w}`);
}

module.exports = { score };