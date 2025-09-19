const sql = require('mssql');
const { getPool } = require('../db');

/** 收藏/取消收藏，返回 { action:'added'|'canceled' } */
async function toggleFavorite(videoId, userId) {
    const pool = await getPool();
    const tran = new sql.Transaction(pool);
    await tran.begin();

    try {
        const req = new sql.Request(tran)
            .input('vid', sql.BigInt, videoId)
            .input('uid', sql.BigInt, userId);

        /* 1. 视频是否存在 */
        const { recordset: [v] } = await req.query(
            `SELECT 1 AS ok FROM Videos WHERE id = @vid AND status = 1`);
        if (!v) return { action: 'NOT_FOUND' };   // 控制器会 404

        /* 2. 当前收藏状态 */
        const { recordset: [ex] } = await req.query(
            `SELECT id FROM VideoFavorites WHERE videoId = @vid AND userId = @uid`);

        let action;
        if (!ex) {      // → 新增收藏
            await req.query(
                `INSERT INTO VideoFavorites (videoId, userId) VALUES (@vid, @uid)`);
            await req.query(
                `UPDATE Videos SET favorites = favorites + 1 WHERE id = @vid`);
            action = 'added';
        } else {        // → 取消收藏
            await req.query(
                `DELETE FROM VideoFavorites WHERE videoId = @vid AND userId = @uid`);
            await req.query(
                `UPDATE Videos SET favorites = favorites - 1 WHERE id = @vid AND favorites > 0`);
            action = 'canceled';
        }

        /* 3. 拿到最新计数返回 */
        const { recordset: [cnt] } = await req.query(
            `SELECT favorites FROM Videos WHERE id = @vid`);
        await tran.commit();
        return { action, favorites: cnt.favorites };
    } catch (e) {
        await tran.rollback();
        throw e;
    }
}

/** 用户收藏列表（分页，含视频基本信息） */
async function listFavorites(userId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const pool = await getPool();
    const { recordset, recordset: [total] } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT COUNT(*) OVER() AS total,
             v.id,
             v.title,
             v.cover,
             v.videoPath AS playUrl,
             v.views,
             v.likes,
             v.favorites,
             v.createAt,
             u.username,
             u.cover AS authorAvatar,
             v.status      -- 0 下架  1 正常
      FROM VideoFavorites f
      JOIN Videos v ON v.id = f.videoId        -- 不再加 v.status=1
      JOIN Users u ON u.id = v.userId
      WHERE f.userId = @uid
      ORDER BY f.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);

    // 把下架视频过滤掉（或保留并标记）
    const list = recordset
        .filter(r => r.status === 1)   // 只保留上架
        .map(r => ({ ...r, createAt: r.createAt.toISOString() }));
    console.log('total=', recordset.length ? recordset[0].total : 0,
        'afterFilter=', list.length);
    return { total: recordset.length ? recordset[0].total : 0, list };
}

module.exports = { toggleFavorite, listFavorites };