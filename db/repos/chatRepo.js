const { sql, getPool } = require('../db');


async function saveMessage(msg) {
    const pool = await getPool();
    await pool.request()
        .input('sid', sql.BigInt, msg.senderId)
        .input('rid', sql.BigInt, msg.receiverId)
        .input('content', sql.NVarChar, msg.content)
        .query(`INSERT INTO ChatMessages (senderId, receiverId, content) VALUES (@sid, @rid, @content)`);
}

// 历史消息（分页）
async function listHistory(userId, friendId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('fid', sql.BigInt, friendId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT id, senderId, content, createAt, status
      FROM ChatMessages
      WHERE (senderId = @uid AND receiverId = @fid) OR (senderId = @fid AND receiverId = @uid)
        AND status = 1
      ORDER BY createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return recordset;
}
module.exports = { saveMessage, listHistory };