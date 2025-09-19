const sql = require('mssql');
const { getPool } = require('../db');

async function toggleLike(videoId, userId, likeType) {
    const pool = await getPool();                 // ① 先拿池
    const tran = new sql.Transaction(pool);
    await tran.begin();                             // ② 再开事务

    try {
        /* ③ 在事务里创建 Request 并一次把参数全声明好 */
        const req = new sql.Request(tran)
            .input('vid', sql.BigInt, videoId)
            .input('uid', sql.BigInt, userId)
            .input('type', sql.TinyInt, likeType);

        /* 下面可以反复用 req.query()，不会再出现“vid 已声明”错误 */
        const { recordset: old } = await req.query(
            `SELECT id, [like] FROM VideoLikes WHERE videoId = @vid AND userId = @uid`);

        let action;
        if (!old.length) {                                  // 新增
            await req.query(`INSERT INTO VideoLikes (videoId, userId, [like]) VALUES (@vid, @uid, @type)`);
            action = 'added';
        } else if (old[0].like === likeType) {              // 取消
            await req.query(`DELETE FROM VideoLikes WHERE id = ${old[0].id}`);
            action = 'canceled';
        } else {                                            // 切换
            await req.query(`UPDATE VideoLikes SET [like] = @type WHERE id = ${old[0].id}`);
            action = 'switched';
        }

        /* 重新统计 */
        const { recordset: cnt } = await req.query(`
          SELECT
            SUM(CASE WHEN [like] = 1 THEN 1 ELSE 0 END) AS likes,
            SUM(CASE WHEN [like] = 2 THEN 1 ELSE 0 END) AS dislikes
          FROM VideoLikes
          WHERE videoId = @vid`);

        await req
            .input('likes', sql.BigInt, cnt[0].likes || 0)
            .input('dislikes', sql.BigInt, cnt[0].dislikes || 0)
            .query(`UPDATE Videos SET likes = @likes, dislikes = @dislikes WHERE id = @vid`);

        await tran.commit();          // ④ 提交
        return { action, likes: cnt[0].likes || 0, dislikes: cnt[0].dislikes || 0 };
    } catch (e) {
        await tran.rollback();        // 出错回滚
        throw e;
    }
}

module.exports = { toggleLike };