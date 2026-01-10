
const { sql, getPool } = require('../db');


async function forwardVideo(userId, videoId, message = '') {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('vid', sql.BigInt, videoId)
        .input('msg', sql.NVarChar(200), message)
        .query(`INSERT INTO Forwards (userId, videoId, message) OUTPUT INSERTED.* VALUES (@uid, @vid, @msg)`);
    return recordset[0];
}

async function listForwards(userId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT f.id, f.message, f.createAt,
             v.id AS videoId, v.title, v.cover, v.duration
      FROM Forwards f
      JOIN Videos v ON v.id = f.videoId
      WHERE f.userId = @uid AND v.status = 1
      ORDER BY f.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return recordset;
}
module.exports = { forwardVideo, listForwards };