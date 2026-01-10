const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// IP 级漏斗：上传、注册等高危操作
const ipUpload = rateLimit({
    windowMs: 60 * 1000,        // 1 分钟
    max: 2,                     // 同一 IP 最多 2 次上传
    message: { message: '上传过于频繁，请稍后再试' },
    standardHeaders: true,
    legacyHeaders: false,
});

// 用户级漏斗：评论、关注
const userAction = rateLimit({
    windowMs: 60 * 1000,           // 1 分钟
    max: 10,                       // 登录用户 10 次
    message: { message: '操作过于频繁，请稍后再试' },
    keyGenerator: (req) => {
        // ① 已登录 → 用 userId
        if (req.user?.userId) return `u:${req.user.userId}`;
        // ② 未登录 → 用官方 IPv4/IPv6 安全生成器
        return ipKeyGenerator(req);
    },
    skipSuccessfulRequests: false,
});

module.exports = { ipUpload, userAction };