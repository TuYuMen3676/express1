const { sql, getPool } = require('../db');

async function searchVideos(keyword, page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize;
  const kw = `%${keyword}%`;

  const pool = await getPool();
  const { recordset } = await pool.request()
    .input('kw', sql.NVarChar, kw)
    .input('offset', sql.Int, offset)
    .input('pageSize', sql.Int, pageSize)
    .query(`
      SELECT * FROM (
        SELECT v.id, v.title, v.cover, v.duration, v.views, v.createAt,
               ROW_NUMBER() OVER (ORDER BY v.createAt DESC) AS rn,
               COUNT(*) OVER() AS total
        FROM Videos v
        WHERE v.status = 1
          AND (v.title LIKE @kw OR v.description LIKE @kw OR v.tags LIKE @kw)
      ) AS t
      WHERE t.rn BETWEEN @offset + 1 AND @offset + @pageSize;`);
  return { total: recordset[0]?.total || 0, list: recordset };
}
module.exports = { searchVideos };