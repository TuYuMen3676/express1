const rateLimit = require('express-rate-limit');

// 登录速率限制
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 5, // 最多5次登录尝试
    message: {
        success: false,
        message: '登录尝试次数过多,请15分钟后再试'
    },
    standardHeaders: true,
    legacyHeaders: false
});

module.exports = { loginLimiter };