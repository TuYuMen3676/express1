const path = require('path');
const bcrypt = require('bcrypt');
const userRepos = require('../db/repos/userRepos');
const followRepo = require('../db/repos/followRepo');
const SALT_ROUNDS = 10; // 密码加密的次数（盐值）
const { generateToken } = require('../utils/jwt');
const fs = require('fs').promises; // 用 promisify 版本，await 更干净


// 注册
exports.register = async (req, res, next) => {
    try {
        if (!req.body.username || !req.body.email || !req.body.password) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const hash = bcrypt.hashSync(req.body.password, SALT_ROUNDS);

        // 使用简化版本
        const newId = await userRepos.createUser({
            username: req.body.username,
            email: req.body.email,
            phone: req.body.phone,
            password: hash
        });

        if (newId) {
            res.status(201).json({
                id: newId,
                message: '用户注册成功'
            });
        } else {
            res.status(500).json({ message: '用户注册失败' });
        }
    } catch (e) {
        console.error('Register error:', e);
        if (e.number === 2601 || e.number === 2627) { //
            return res.status(409).json({ message: '用户名或邮箱已存在' });
        }
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};

// 修改
exports.updateUser = async (req, res, next) => {
    try {
        const userId = req.user.userId; // 从认证中间件获取
        const updateData = req.body;

        // 检查是否提供了要更新的字段
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: '请提供要更新的字段'
            });
        }

        // 检查重复数据
        if (updateData.username) {
            const isUsernameTaken = await userRepos.isUsernameTaken(updateData.username, userId);
            if (isUsernameTaken) {
                return res.status(409).json({
                    success: false,
                    message: '用户名已被使用'
                });
            }
        }

        if (updateData.email) {
            const isEmailTaken = await userRepos.isEmailTaken(updateData.email, userId);
            if (isEmailTaken) {
                return res.status(409).json({
                    success: false,
                    message: '邮箱已被使用'
                });
            }
        }

        if (updateData.phone) {
            const isPhoneTaken = await userRepos.isPhoneTaken(updateData.phone, userId);
            if (isPhoneTaken) {
                return res.status(409).json({
                    success: false,
                    message: '手机号已被使用'
                });
            }
        }

        if (updateData.password) {
            const hash = bcrypt.hashSync(updateData.password, SALT_ROUNDS);
            updateData.password = hash;
        } else {
            // 如果不更新密码，就从updateData中移除password字段
            delete updateData.password;
        }

        // 更新用户信息

        const isUpdated = await userRepos.updateUser(userId, updateData);

        if (!isUpdated) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        // 获取更新后的用户信息
        const updatedUser = await userRepos.getUserById(userId);

        res.status(200).json({
            success: true,
            message: '用户信息更新成功',
            data: updatedUser
        });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误'
        });
    }
};


exports.headimg = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: '未选择文件' });
        }

        const userId = req.user.userId;
        const fileName = req.file.filename;
        // 绝对路径，防止中文/空格异常
        const fullPath = path.resolve(req.file.path);
        // 前端可直接访问的 URL（前面不带域名，用相对根路径）
        const imageUrl = `/uploads/headimg/${fileName}`;

        // 落库
        const updated = await userRepos.updateUserHeadimg(userId, imageUrl);
        if (!updated) {
            // 库更新失败 → 删文件
            await fs.unlink(fullPath);
            return res.status(500).json({ success: false, message: '头像信息更新失败' });
        }

        // 成功：把完整 URL 返回，前端直接 <img src=""> 即可
        res.json({
            success: true,
            message: '头像上传成功',
            data: { imageUrl }   // 例：/uploads/headimg/162xxx.png
        });
    } catch (err) {
        console.error('头像上传错误:', err);
        // 任何异常都清理文件
        if (req.file?.path) await fs.unlink(req.file.path).catch(() => { });
        res.status(500).json({ success: false, message: '头像上传失败' });
    }
};

exports.delete = async (req, res) => {
    try {
        const userId = req.user.userId;

        const isDeleted = await userRepos.deleteUser(userId);

        if (isDeleted) {
            res.status(200).json({
                success: true,
                message: '用户删除成功'
            });
        } else {
            res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: '删除用户失败'
        });
    }
}

exports.batchUsers = async (req, res, next) => {
    res.status(501).json({ message: '批量导入待实现' });
};

exports.profile = async (req, res) => {
    try {
        // 从认证中间件设置的 req.user 中获取用户ID
        const userName = req.user.username;
        // 从数据库获取用户信息（排除密码）
        const user = await userRepos.findUserByUsername(userName);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                phone: user.phone
            }
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误'
        });
    }
}


exports.login = async (req, res, next) => {
    try {
        // console.log('Login request:', req);
        const { username, email, password } = req.body;


        // 1. 找用户（支持用户名/邮箱）
        let user = await userRepos.findUserByUsername(username) ||
            await userRepos.findUserByEmail(email);
        if (!user) {
            return res.status(401).json({ success: false, message: '用户名或密码错误' });
        }

        // 2. 校验密码
        const isPasswordValid = bcrypt.compareSync(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: '用户名或密码错误' });
        }

        // 3. 生成 token
        const token = generateToken(user);

        // 4. 一次性返回（包含 token）
        const resDate = {
            success: true,
            message: '登录成功',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                phone: user.phone
            },
            token,           // ← 这里给 Postman
            expiresIn: '24h'
        }
        // console.log('Login success:', resDate);
        return res.status(200).json(resDate);

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ success: false, message: '服务器内部错误' });
    }
};

exports.getChannel = async (req, res, next) => {
    try {
        const channelId = parseInt(req.params.id);
        if (!channelId) return res.status(400).json({ message: '频道ID必须是数字' });

        const channel = await userRepos.getChannelPublic(channelId);
        if (!channel) return res.status(404).json({ message: '频道不存在' });

        // 如果当前用户已登录，顺带返回是否已关注
        const userId = req.user ? req.user.userId : null;
        const isFollowed = await followRepo.isFollowed(userId, channelId);

        return res.json({
            message: 'success',
            data: {
                ...channel,
                isFollowed
            }
        });
    } catch (e) {
        next(e);
    }
};