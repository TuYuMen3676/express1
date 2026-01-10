const { sql, getPool } = require('../db');

// 新增评论
async function addComment({ videoId, userId, parentId = null, content }) {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('vid', sql.BigInt, videoId)
        .input('uid', sql.BigInt, userId)
        .input('pid', sql.BigInt, parentId)
        .input('content', sql.NVarChar(500), content)
        .query(`INSERT INTO Comments (videoId, userId, parentId, content)
            OUTPUT INSERTED.id, INSERTED.createAt
            VALUES (@vid, @uid, @pid, @content)`);
    return recordset[0];
}

// 评论列表（一级 + 二级，两层分页）
async function listComments(videoId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const pool = await getPool();

    // 1. 总条数
    const { recordset: totalArr } = await pool.request()
        .input('vid', sql.BigInt, videoId)
        .query(`SELECT COUNT(*) AS total FROM Comments WHERE videoId = @vid AND status = 1`);
    const total = totalArr[0].total;

    // 2. 一级评论
    const { recordset: parents } = await pool.request()
        .input('vid', sql.BigInt, videoId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT c.id, c.content, c.likes, c.createAt,
             u.id AS userId, u.username, u.cover AS avatarUrl
      FROM Comments c
      JOIN Users u ON u.id = c.userId
      WHERE c.videoId = @vid AND c.parentId IS NULL AND c.status = 1
      ORDER BY c.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);

    // 3. 每条一级评论下的 **前 3 条** 二级评论（可选）
    for (const p of parents) {
        const { recordset: children } = await pool.request()
            .input('pid', sql.BigInt, p.id)
            .query(`
        SELECT TOP 3 c.id, c.content, c.likes, c.createAt,
               u.id AS userId, u.username, u.cover AS avatarUrl
        FROM Comments c
        JOIN Users u ON u.id = c.userId
        WHERE c.parentId = @pid AND c.status = 1
        ORDER BY c.createAt ASC`);
        p.children = children;
    }

    return { total, list: parents };
}

//软删除：仅作者和管理员可删除
// 返回 1 成功  0 不存在  -1 权限不足
async function deleteComment(commentId, userId, videoOwnerId) {
    const pool = await getPool();

    /* ① 是否存在/已删 */
    const { recordset: exist } = await pool.request()
        .input('cid', sql.BigInt, commentId)
        .query(`SELECT 1 AS ok
            FROM Comments
            WHERE id = @cid AND status = 1`);
    if (!exist.length) return 0;

    /* ② 权限：评论者本人 OR 视频作者 */
    const { recordset: perm } = await pool.request()
        .input('cid', sql.BigInt, commentId)
        .input('uid', sql.BigInt, userId)          // 登录用户
        .input('void', sql.BigInt, videoOwnerId)   // 视频作者
        .query(`SELECT 1 AS ok
            FROM Comments
            WHERE id = @cid
              AND status = 1
              AND (userId = @uid OR EXISTS (
                    SELECT 1
                    FROM Videos
                    WHERE id = Comments.videoId
                      AND userId = @void
                  ))`);
    if (!perm.length) return -1;

    /* ③ 软删 */
    await pool.request()
        .input('cid', sql.BigInt, commentId)
        .query(`UPDATE Comments SET status = 0 WHERE id = @cid`);

    return 1;
}
// 发表评论后 +1
async function incVideoComment(videoId) {
    const pool = await getPool();
    await pool.request()
        .input('vid', sql.BigInt, videoId)
        .query(`UPDATE Videos SET comments = comments + 1 WHERE id = @vid`);
}

// 判断评论是否存在且有效
async function commentExists(commentId) {
    const pool = await getPool();
    const { recordset } = await pool.request()
        .input('cid', sql.BigInt, commentId)
        .query(`SELECT 1 AS ok FROM Comments WHERE id = @cid AND status = 1`);
    return recordset.length > 0;
}

// 删评论：返回 0 不存在  1 成功  -1 权限不足
async function decVideoComment(commentId, userId) {
    const exists = await commentExists(commentId);
    if (!exists) return 0;                 // ---- 评论不存在 ----
    const pool = await getPool();
    const { rowsAffected } = await pool.request()
        .input('cid', sql.BigInt, commentId)
        .input('uid', sql.BigInt, userId)
        .query(`UPDATE Comments SET status = 0 WHERE id = @cid AND userId = @uid AND status = 1`);
    return rowsAffected[0] > 0 ? 1 : -1;   // 1 成功  -1 权限不足
}


// 评论点赞切换（返回 ±1 变化量）
async function toggleCommentLike(userId, commentId) {
    const pool = await getPool();
    const req = pool.request()
        .input('uid', sql.BigInt, userId)
        .input('cid', sql.BigInt, commentId);

    // 先看有没有
    const { recordset: old } = await req.query(
        `SELECT 1 FROM CommentLikes WHERE userId = @uid AND commentId = @cid`);
    if (old.length) {
        await req.query(`DELETE FROM CommentLikes WHERE userId = @uid AND commentId = @cid`);
        return -1; // 取消
    }
    await req.query(`INSERT INTO CommentLikes (commentId, userId) VALUES (@cid, @uid)`);
    return 1; // 新增
}

// 更新评论点赞数
async function updateCommentLikeCount(commentId, delta) {
    await pool.request()
        .input('delta', sql.Int, delta)
        .input('cid', sql.BigInt, commentId)
        .query(`UPDATE Comments SET likes = likes + @delta WHERE id = @cid AND status = 1`);
}

// 热评排序（一级评论按 likes 降序，时间降序）
async function listHotComments(videoId, page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const { recordset: list } = await pool.request()
        .input('vid', sql.BigInt, videoId)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize)
        .query(`
      SELECT c.id, c.content, c.likes, c.createAt,
             u.id AS userId, u.username, u.cover AS avatarUrl
      FROM Comments c
      JOIN Users u ON u.id = c.userId
      WHERE c.videoId = @vid AND c.parentId IS NULL AND c.status = 1
      ORDER BY c.likes DESC, c.createAt DESC
      OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
    return list;
}

module.exports = {
    addComment, listComments, deleteComment, incVideoComment,
    commentExists, decVideoComment, toggleCommentLike, updateCommentLikeCount,
    listHotComments
};