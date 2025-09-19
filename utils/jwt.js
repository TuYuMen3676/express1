// utils/jwt.js
const jwt = require('jsonwebtoken');
const secret = process.env.JWT_SECRET || 'your-secret-key';

// console.log('JWT Secret loaded:', secret); // 调试

const generateToken = (user) => {
    // console.log('Generating token for user:', user); // 调试
    const token = jwt.sign(
        {
            userId: user.id,
            username: user.username
        },
        secret,
        { expiresIn: '24h' }
    );
    // console.log('Generated token:', token); // 调试
    return token;
};

const verifyToken = (token) => {
    try {
        // console.log('Verifying token:', token); // 调试
        // console.log('Using secret:', secret);   // 调试

        const decoded = jwt.verify(token, secret);
        // console.log('Token decoded successfully:', decoded);
        return decoded;
    } catch (error) {
        console.error('JWT Verification Error Details:');
        console.error('- Error message:', error.message);
        console.error('- Token received:', token);
        console.error('- Secret used:', secret);
        throw new Error('令牌无效或已过期');
    }
};

module.exports = { generateToken, verifyToken };