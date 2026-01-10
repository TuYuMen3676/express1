// middleware/validation.js
const { body, validationResult } = require('express-validator');

// 登录验证规则
const validateUser = [
    body('username')
        .notEmpty().withMessage('用户名不能为空')
        .isLength({ min: 3, max: 20 }).withMessage('用户名长度3-20字符')
        .trim(),

    body('password')
        .notEmpty().withMessage('密码不能为空')
        .isLength({ min: 6 }).withMessage('密码至少6位')
];

// 注册验证规则  
const validateRegister = [
    body('username')
        .notEmpty().withMessage('用户名不能为空')
        .isLength({ min: 1, max: 20 }).withMessage('用户名长度1-20字符')
        .trim(),

    body('email')
        .isEmail().withMessage('请输入有效的邮箱地址')
        .normalizeEmail(),

    body('password')
        .isLength({ min: 6 }).withMessage('密码至少6位')
        .matches(/^(?=.*[a-zA-Z])(?=.*\d)/).withMessage('密码必须包含字母和数字'),

    body('phone')
        .optional()
        .matches(/^1[3-9]\d{9}$/).withMessage('请输入有效的手机号')
];

// 验证中间件
const handleUserValidation = (req, res, next) => {
    console.log('body:', req.body)   // 看看是不是 {}
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.error(
            '输入数据验证失败',
            401,
            errors.array()
        );
    }
    next();
};
// 用户更新信息验证规则
const validateUpdateUser = [
    body('username')
        .optional()
        .isLength({ min: 1, max: 20 }).withMessage('用户名长度1-20字符')
        .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/).withMessage('用户名只能包含中文、字母、数字和下划线'),

    body('email')
        .optional()
        .isEmail().withMessage('请输入有效的邮箱地址')
        .normalizeEmail(),

    body('phone')
        .optional()
        .matches(/^1[3-9]\d{9}$/).withMessage('请输入有效的手机号')
];

const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            code: 400,
            message: '输入数据验证失败',
            errors: errors.array()
        })
    }
    next();
};


module.exports = {
    validateUser,
    handleUserValidation,
    validateUpdateUser,
    handleValidationErrors,
    validateRegister
};