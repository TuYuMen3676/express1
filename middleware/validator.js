const Joi = require('joi');

/**
 * 统一校验中间件
 * @param {Joi.Schema} schema - Joi 校验规则
 * @param {string}   segment - 待验字段所在位置 'body'|'query'|'params'
 */
function validate(schema, segment = 'body') {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[segment], { abortEarly: false });
        if (error) {
            const details = error.details.map(d => d.message).join('; ');
            return res.status(400).json({ message: `参数错误: ${details}` });
        }
        // 把洗净的值覆盖原字段，后续可直接用
        req[segment] = value;
        next();
    };
}

// 常用规则集合
const schemas = {
    videoList: Joi.object({
        page: Joi.number().integer().min(1).default(1),
        pageSize: Joi.number().integer().min(1).max(100).default(20)
    }),
    followToggle: Joi.object({
        action: Joi.string().valid('follow', 'unfollow').required()
    }),
    commentAdd: Joi.object({
        content: Joi.string().min(1).max(500).required(),
        parentId: Joi.number().integer().min(1).optional()
    }),
    channelInfo: Joi.object({
        id: Joi.number().integer().min(1).required()
    }),
    userRegister: Joi.object({
        username: Joi.string().min(2).max(30).required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).max(30).required(),
        phone: Joi.string().pattern(/^1[3-9]\d{9}$/).optional()
    }),
    userLogin: Joi.object({
        username: Joi.string().min(1).required(),
        password: Joi.string().min(1).required(),
    }),
    userUpdate: Joi.object({
        username: Joi.string().min(2).max(30).optional(),
        phone: Joi.string().pattern(/^1[3-9]\d{9}$/).optional(),
        description: Joi.string().max(500).optional()
    })
};

module.exports = { validate, schemas };