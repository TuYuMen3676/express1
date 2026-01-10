const { sql, getPool } = require('../db');

// async function follow(userId, channelId) {
//     const pool = await getPool();
//     const { recordset } = await pool.request()
//         .input('uid', sql.BigInt, userId)
//         .input('cid', sql.BigInt, channelId)
//         .query(`
//       MERGE Follows AS target
//       USING (VALUES (@uid, @cid)) AS source (userId, channelId)
//       ON target.userId = source.userId AND target.channelId = source.channelId
//       WHEN NOT MATCHED THEN
//         INSERT (userId, channelId) VALUES (source.userId, source.channelId)
//       OUTPUT $action; -- 返回 'INSERT' 或 'UPDATE'（已存在时为 UPDATE）
//     `);
//     // SQL Server MERGE 返回：INSERT = 新增，UPDATE = 已存在
//     const action = recordset[0][''];
//     return action === 'INSERT'; // true = 新增，false = 已存在
// }


async function follow(userId, channelId) {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('cid', sql.BigInt, channelId)
        .query(`
      MERGE Follows AS target
      USING (VALUES (@uid, @cid)) AS source (userId, channelId)
      ON target.userId = source.userId AND target.channelId = source.channelId
      WHEN NOT MATCHED THEN
        INSERT (userId, channelId) VALUES (source.userId, source.channelId)
      OUTPUT $action; -- 返回 'INSERT' 或 'UPDATE'（已存在时为 UPDATE）
    `);
    // SQL Server MERGE 返回：INSERT = 新增，UPDATE = 已存在
    const action = recordset[0][''];
    return action === 'INSERT'; // true = 新增，false = 已存在
}
// 关注（未关注时插入，已关注时忽略）
async function follow(userId, channelId) {
    const pool = await getPool();
    try {
        await pool.request()
            .input('uid', sql.BigInt, userId)
            .input('cid', sql.BigInt, channelId)
            .query(`INSERT INTO Follows (userId, channelId) VALUES (@uid, @cid)`);
        return true; // 新增
    } catch (err) {
        if (err.number === 2627) return false; // 唯一索引冲突 → 已关注
        throw err;
    }
}

// 取消关注
async function unfollow(userId, channelId) {
    const pool = await getPool();
    const { rowsAffected } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('cid', sql.BigInt, channelId)
        .query(`DELETE FROM Follows WHERE userId = @uid AND channelId = @cid`);
    return rowsAffected[0] > 0; // 返回是否真删了
}

// 频道被关注数
async function countFollowers(channelId) {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('cid', sql.BigInt, channelId)
        .query(`SELECT COUNT(*) AS total FROM Follows WHERE channelId = @cid`);
    return recordset[0].total;
}

// 当前用户是否已关注（可选，列表用）
async function isFollowed(userId, channelId) {
    if (!userId) return false;
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('cid', sql.BigInt, channelId)
        .query(`SELECT 1 AS followed FROM Follows WHERE userId = @uid AND channelId = @cid`);
    return recordset.length > 0;
}
// 我关注的用户（我作为 follower）
async function myFollowings(userId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const pool = await getPool();
    // 总条数
    const { recordset: totalArr } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .query(`SELECT COUNT(*) AS total FROM Follows WHERE userId = @uid`);
    const total = totalArr[0].total;

    // 分页列表
    const { recordset: list } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT u.id, u.username, u.cover AS avatarUrl, f.createdAt
      FROM Follows f
      JOIN Users u ON u.id = f.channelId
      WHERE f.userId = @uid
      ORDER BY f.createdAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return { total, list };
}

// 我的粉丝（我作为 channel）
async function myFans(userId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const pool = await getPool();
    const { recordset: totalArr } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .query(`SELECT COUNT(*) AS total FROM Follows WHERE channelId = @uid`);
    const total = totalArr[0].total;

    const { recordset: list } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT u.id, u.username, u.cover AS avatarUrl, f.createdAt
      FROM Follows f
      JOIN Users u ON u.id = f.userId
      WHERE f.channelId = @uid
      ORDER BY f.createdAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return { total, list };
}

module.exports = { follow, unfollow, countFollowers, isFollowed, myFollowings, myFans };