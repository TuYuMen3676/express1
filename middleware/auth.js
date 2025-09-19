// middleware/auth.js
const { verifyToken } = require('../utils/jwt');
const { error } = require('./respons');

exports.verifyToken = function (required = true) {
    return async (req, res, next) => {
        const authHeader = req.headers.authorization || req.headers.Authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            // 1. 没带令牌 & 必须认证 → 401
            if (required) {
                return res.status(401).json({
                    success: false, message: '请提供认证令牌', code: 401
                });
            }
            // 2. 没带令牌 & 可选认证 → 直接过
            return next();
        }

        const token = authHeader.substring(7).trim();
        try {
            const decoded = verifyToken(token);
            req.user = decoded;
            return next(); // ✅ 带令牌且验证成功
        } catch (err) {
            // 3. 令牌无效 → 401
            return res.status(401).json({
                success: false, message: '令牌无效', code: 401
            });
        }
    };
};