const client = require('../db/redis');
const videoRepo = require('../db/repos/videoRepo');

exports.getHot = async (req, res, next) => {
    try {
        // 1. 取 Top20（带分数）
        const tops = await client.zRangeWithScores('hot:video', 0, 19, { rev: true });
        if (!tops.length) return res.json({ message: 'success', data: [] });

        // 2. 把字符串 id 转数字（顺序保留）
        const idNums = tops.map(i => parseInt(i.value, 10));

        // 3. 回表拿详情（按 idNums 顺序）
        const details = await videoRepo.getByIds(idNums);

        // 4. 把分数拼回去（前端可直接显示热度）
        const result = details.map(v => ({
            ...v,
            hotScore: tops.find(t => t.value === String(v.id))?.score || 0
        }));

        return res.json({ message: 'success', data: result });
    } catch (e) {
        next(e);
    }
};