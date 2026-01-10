const { sql, getPool } = require('../db');


async function createVideo({
    userId, title, description, tags, categoryId,
    cover, videoPath, size, duration,
    status, likes, views, comments
}) {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('uid', sql.BigInt, userId)
        .input('title', sql.NVarChar(200), title)
        .input('desc', sql.NVarChar(1000), description)
        .input('tags', sql.NVarChar(200), tags)
        .input('catId', sql.Int, categoryId)
        .input('cover', sql.NVarChar(500), cover)
        .input('path', sql.NVarChar(500), videoPath)
        .input('size', sql.BigInt, size)
        .input('dur', sql.Int, duration)
        .input('status', sql.TinyInt, status)
        .input('likes', sql.Int, likes)
        .input('views', sql.Int, views)
        .input('comments', sql.Int, comments)
        .query(`INSERT INTO Videos
            (userId,title,description,tags,categoryId,cover,videoPath,size,duration,[status],likes,views,comments)
            VALUES
            (@uid,@title,@desc,@tags,@catId,@cover,@path,@size,@dur,@status,@likes,@views,@comments);
            SELECT CAST(SCOPE_IDENTITY() AS INT) AS id;`);
    return recordset[0].id;
};
/**
 * 分页列表
 * @param {number} page     当前页（从 1 开始）
 * @param {number} pageSize 每页条数
 * @returns {Object} { total, totalPages, list }
 */
async function listPage(page = 1, pageSize = 10) {
    const pool = await getPool();
    page = Math.max(1, page);               // 防 0
    pageSize = Math.min(100, Math.max(1, pageSize)); // 防超大/0
    const offset = (page - 1) * pageSize;

    // 1. 先拿总条数
    const { recordset: totalArr } = await pool.request()
        .query(`SELECT COUNT(*) AS total FROM Videos WHERE status = 1`);
    const total = totalArr[0].total;

    // 2. 再拿分页数据
    const { recordset: list } = await pool.request()
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`SELECT
  v.id,
  u.username                                           AS author,
  u.image                                              AS avatar,
  CONCAT('http://localhost:5000', v.cover)            AS cover,
  CONCAT('http://localhost:5000', v.videoPath)        AS src,
  v.description,
  v.likes,
  v.comments,
  v.favorites,
  0                                                    AS shares,
  '原创'                                               AS musicTitle,
  u.image                                              AS musicCover
FROM Videos v
JOIN Users u ON u.id = v.userId
WHERE v.status = 1
ORDER BY v.createAt DESC
OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY;`);

    return {
        total,
        totalPages: Math.ceil(total / pageSize),
        list
    };
}

async function getVideoDetail(videoId, userId = null) {
    const pool = await getPool();
    const req = pool.request()
        .input('vid', sql.BigInt, videoId)
        .input('uid', sql.BigInt, userId);   // 未登录传 null

    /* 视频 + 作者信息 */
    const { recordset: [row] } = await req.query(`
        SELECT v.id,
               v.title,
               v.cover       AS coverUrl,
               v.videoPath   AS playUrl,
               v.views,
               v.likes,
               v.dislikes,
               v.createAt,
               u.id           AS authorId,
               u.username,
               u.cover        AS authorAvatar
        FROM Videos v
        JOIN Users u ON u.id = v.userId
        WHERE v.id = @vid AND v.status = 1`);

    if (!row) return null;   // 视频不存在

    /* 当前用户点赞状态 */
    let likedByMe = 0;
    if (userId) {
        const { recordset: likeRow } = await req.query(`
            SELECT [like] FROM VideoLikes
            WHERE videoId = @vid AND userId = @uid`);
        likedByMe = likeRow.length ? likeRow[0].like : 0;
    }

    /* 播放量 +1 */
    await req.query(`UPDATE Videos SET views = views + 1 WHERE id = @vid`);

    return {
        id: row.id,
        title: row.title,
        coverUrl: row.coverUrl,
        playUrl: row.playUrl,
        views: row.views + 1,      // 刚自增过
        likes: row.likes,
        dislikes: row.dislikes,
        createAt: row.createAt,
        author: {
            id: row.authorId,
            username: row.username,
            avatar: row.authorAvatar
        },
        likedByMe
    };
}

async function getByIds(ids) {
    if (!ids.length) return [];
    const pool = await getPool();

    // 表值参数，保证类型安全（BigInt）
    const tvp = new sql.Table();
    tvp.columns.add('id', sql.BigInt);
    ids.forEach(i => tvp.rows.add(i));

    const idsStr = ids.join(',');
    const { recordset } = await pool.request()
        .input('ids', sql.VarChar(sql.MAX), idsStr)
        .query(`
    SELECT v.id, v.title, v.cover AS coverUrl, v.videoPath AS playUrl,
           v.views, v.likes, v.favorites, v.createAt,
           u.username, u.cover AS authorAvatar
    FROM Videos v
    JOIN Users u ON u.id = v.userId
    WHERE v.id IN (SELECT value FROM STRING_SPLIT(@ids, ',')) AND v.status = 1
    ORDER BY CHARINDEX(',' + CAST(v.id AS VARCHAR(20)) + ',', ',' + @ids + ',')
  `);
    return recordset;
}

module.exports = { listPage, createVideo, getVideoDetail, getByIds };