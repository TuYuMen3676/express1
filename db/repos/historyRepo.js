const { sql, getPool } = require('../db');

// 记录/更新观看
async function recordWatch(userId, videoId, watchTime, duration) {
  const pool = await getPool();
  // 幂等：存在则更新 watchTime，不存在则插入
  const { rowsAffected } = await pool.request()
    .input('uid', sql.BigInt, userId)
    .input('vid', sql.BigInt, videoId)
    .input('time', sql.Int, watchTime)
    .input('dur', sql.Int, duration)
    .query(`
      MERGE WatchHistory AS target
      USING (VALUES (@uid, @vid, @time, @dur)) AS s(uid, vid, time, dur)
      ON target.userId = s.uid AND target.videoId = s.vid
      WHEN MATCHED THEN
        UPDATE SET watchTime = s.time, updateAt = GETDATE()
      WHEN NOT MATCHED THEN
        INSERT (userId, videoId, watchTime, duration) VALUES (s.uid, s.vid, s.time, s.dur);`);
  return rowsAffected[0];
}

// 历史列表（带断点续传标识）
async function listHistory(userId, page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize;
  const { recordset } = await pool.request()
    .input('uid', sql.BigInt, userId)
    .input('offset', sql.Int, offset)
    .input('pageSize', sql.Int, pageSize)
    .query(`
      SELECT v.id, v.title, v.cover, v.duration, w.watchTime,
             w.createAt, CASE WHEN w.watchTime >= v.duration - 5 THEN 1 ELSE 0 END AS isFinished
      FROM WatchHistory w
      JOIN Videos v ON v.id = w.videoId
      WHERE w.userId = @uid AND v.status = 1
      ORDER BY w.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
  return recordset;
}

module.exports = { recordWatch, listHistory };