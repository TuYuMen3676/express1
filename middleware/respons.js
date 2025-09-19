// middleware/response.js

/**
 * 统一成功响应
 */
const success = (res, data = null, message = '操作成功', statusCode = 200) => {
    const response = {
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    };

    // 移除空的data字段
    if (data === null) {
        delete response.data;
    }

    return res.status(statusCode).json(response);
};

/**
 * 统一错误响应
 */
const error = (res, message = '操作失败', statusCode = 500, errors = null) => {
    const response = {
        success: false,
        message,
        timestamp: new Date().toISOString()
    };

    if (errors) {
        response.errors = errors;
    }

    return res.status(statusCode).json(response);
};

/**
 * 响应中间件（挂载到res对象）
 */
const responseMiddleware = (req, res, next) => {
    res.success = (data, message, statusCode) => success(res, data, message, statusCode);
    res.error = (message, statusCode, errors) => error(res, message, statusCode, errors);
    next();
};

module.exports = {
    success,
    error,
    responseMiddleware
};