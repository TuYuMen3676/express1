const sql = require('mssql');
const { getPool } = require('../db');

// 添加好友（双向插入，幂等）
async function addFriend(userId, friendId) {
    const pool = await getPool();
    // 事务：一次性插两条（A-B 和 B-A）
    const { rowsAffected } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('fid', sql.BigInt, friendId)
        .query(`
      MERGE Friends AS target
      USING (VALUES (@uid, @fid), (@fid, @uid)) AS s(uid, fid)
      ON target.userId = s.uid AND target.friendId = s.fid
      WHEN NOT MATCHED THEN
        INSERT (userId, friendId) VALUES (s.uid, s.fid);`);
    return rowsAffected[0] > 0; // true = 新增
}

// 删除好友（双向软删）
async function delFriend(userId, friendId) {
    const pool = await getPool();
    await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('fid', sql.BigInt, friendId)
        .query(`UPDATE Friends SET status = 0 WHERE (userId = @uid AND friendId = @fid) OR (userId = @fid AND friendId = @uid)`);
    return true;
}

// 好友列表（带用户信息）
async function listFriends(userId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const { recordset: list } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT u.id, u.username, u.cover AS avatarUrl, f.createAt
      FROM Friends f
      JOIN Users u ON u.id = f.friendId
      WHERE f.userId = @uid AND f.status = 1
      ORDER BY f.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return list;
}
module.exports = { addFriend, delFriend, listFriends };