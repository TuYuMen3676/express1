const { sql, getPool } = require('../db');

// // 在 userRepos.js 文件开头添加

// console.log('SQL object type:', typeof sql);
// console.log('SQL.NVarChar type:', typeof sql.NVarChar);
// console.log('SQL.DateTime2 type:', typeof sql.DateTime2);

// // 如果上面显示 undefined，尝试这样：
// if (typeof sql.NVarChar === 'undefined') {
//     console.log('SQL data types are not available directly');
// } else {
//     console.log('SQL data types are available');
// }

module.exports = {
    /**
     * 新增用户
     */
    async createUser(userData) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sqlQuery = `
INSERT INTO Users (username, email, password, phone, createAt)
OUTPUT INSERTED.id
VALUES (@username, @email, @password, @phone, @createAt)
`;

            // 让 mssql 自动推断类型
            request.input('username', userData.username);
            request.input('email', userData.email);
            request.input('password', userData.password);
            request.input('phone', userData.phone || null);
            request.input('createAt', new Date());

            console.log('Executing user insert query');

            const result = await request.query(sqlQuery);//执行sql语句
            console.log('Insert result:', result);

            if (result.recordset && result.recordset.length > 0) {
                return result.recordset[0].id;
            }
            throw new Error('Failed to insert user');
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    },
    /**
 * 根据用户名查找用户
 */
    async findUserByUsername(username) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sqlQuery = `
            SELECT * 
            FROM Users 
            WHERE username = @username
        `;

            request.input('username', username);

            const result = await request.query(sqlQuery);
            return result.recordset[0] || null; // 返回第一个用户或null
        } catch (error) {
            console.error('Error finding user by username:', error);
            throw error;
        }
    },

    /**
     * 根据邮箱查找用户
     */
    async findUserByEmail(email) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sqlQuery = `
            SELECT *
            FROM Users 
            WHERE email = @email
        `;

            request.input('email', email);

            const result = await request.query(sqlQuery);
            return result.recordset[0] || null;
        } catch (error) {
            console.error('Error finding user by email:', error);
            throw error;
        }
    },
    // 检查用户名是否被其他用户使用
    async isUsernameTaken(username, excludeUserId = null) {
        try {
            const pool = await getPool();
            let sql = 'SELECT id FROM Users WHERE username = @username';
            const request = pool.request();
            request.input('username', username);

            if (excludeUserId) {
                sql += ' AND id != @excludeUserId';
                request.input('excludeUserId', excludeUserId);
            }

            const result = await request.query(sql);
            return result.recordset.length > 0;
        } catch (error) {
            console.error('Error checking username:', error);
            throw error;
        }
    },

    // 检查邮箱是否被其他用户使用
    async isEmailTaken(email, excludeUserId = null) {
        try {
            const pool = await getPool();
            let sql = 'SELECT id FROM Users WHERE email = @email';
            const request = pool.request();
            request.input('email', email);

            if (excludeUserId) {
                sql += ' AND id != @excludeUserId';
                request.input('excludeUserId', excludeUserId);
            }

            const result = await request.query(sql);
            return result.recordset.length > 0;
        } catch (error) {
            console.error('Error checking email:', error);
            throw error;
        }
    },

    // 检查手机号是否被其他用户使用
    async isPhoneTaken(phone, excludeUserId = null) {
        try {
            const pool = await getPool();
            let sql = 'SELECT id FROM Users WHERE phone = @phone';
            const request = pool.request();
            request.input('phone', phone);

            if (excludeUserId) {
                sql += ' AND id != @excludeUserId';
                request.input('excludeUserId', excludeUserId);
            }

            const result = await request.query(sql);
            return result.recordset.length > 0;
        } catch (error) {
            console.error('Error checking phone:', error);
            throw error;
        }
    },

    // 更新用户信息
    async updateUser(userId, updateData) {
        try {
            const pool = await getPool();
            const request = pool.request();

            let sql = 'UPDATE Users SET ';
            const updates = [];

            if (updateData.username !== undefined) {
                updates.push('username = @username');
                request.input('username', updateData.username);
            }

            if (updateData.email !== undefined) {
                updates.push('email = @email');
                request.input('email', updateData.email);
            }

            if (updateData.phone !== undefined) {
                updates.push('phone = @phone');
                request.input('phone', updateData.phone);
            }
            if (updateData.password !== undefined) {
                updates.push('password = @password');
                request.input('password', updateData.password);
            }
            if (updateData.image !== undefined) {
                updates.push('image = @image');
                request.input('image', updateData.image);
            }
            if (updateData.cover !== undefined) {
                updates.push('cover = @cover');
                request.input('cover', updateData.cover);
            }
            if (updateData.channeldes !== undefined) {
                updates.push('channeldes = @channeldes');
                request.input('channeldes', updateData.channeldes);
            }

            // 添加更新时间
            updates.push('updateAt = @updateAt');
            request.input('updateAt', new Date());

            sql += updates.join(', ') + ' WHERE id = @userId';
            request.input('userId', userId);

            const result = await request.query(sql);
            return result.rowsAffected[0] > 0;
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    },

    // 根据id获取用户当前信息
    async getUserById(userId) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sql = 'SELECT * FROM Users WHERE id = @userId';
            request.input('userId', userId);

            const result = await request.query(sql);
            return result.recordset[0] || null;
        } catch (error) {
            console.error('Error getting user:', error);
            throw error;
        }
    },

    async updateUserHeadimg(userId, imageUrl) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sql = `
            UPDATE Users 
            SET image = @imageUrl, updateAt = GETDATE()
            WHERE id = @userId
        `;

            request.input('imageUrl', imageUrl);
            request.input('userId', userId);

            const result = await request.query(sql);
            return result.rowsAffected > 0;
        } catch (error) {
            console.error('Error updating headimg:', error);
            throw error;
        }
    },

    async deleteUser(userId) {
        try {
            const pool = await getPool();
            const request = pool.request();

            const sql = 'DELETE FROM Users WHERE id = @userId';
            request.input('userId', userId);

            const result = await request.query(sql);
            return result.rowsAffected > 0;
        } catch (error) {
            console.error('Error deleting user:', error);
            throw error;
        }
    },

    // 公开频道信息 + 统计
    async getChannelPublic(channelId) {
        const pool = await getPool();
        const { recordset } = await pool.request()
            .input('cid', sql.BigInt, channelId)
            .query(`
      SELECT u.id,
             u.username,
             u.channeldes AS description,
             u.cover      AS avatarUrl,
             (SELECT COUNT(*) FROM Follows WHERE channelId = u.id)  AS followers,
             (SELECT COUNT(*) FROM Videos WHERE userId = u.id AND status = 1) AS videos,
             (SELECT SUM(views) FROM Videos WHERE userId = u.id AND status = 1) AS totalViews
      FROM Users u
      WHERE u.id = @cid`);
        return recordset[0] || null;
    }
}