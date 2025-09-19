// db.js
const sql = require('mssql');
const config = require('./dbConfig');


/* 懒加载 + 失败自动重置 */
let poolPromise = null;

function getPool() {
    if (!poolPromise) {//如果之前从未连过，或者上一次连失败了/池子被标记为 fatal，就进入初始化分支
        poolPromise = sql.connect(config)
            .then(pool => {
                console.log('[DB] connected / healthy:', pool.healthy);//连成功后打印一次健康状态
                // 池级致命错误时自愈
                pool.on('error', err => { //一旦连接失败或池子出现致命错误，下次再调用时会重新尝试连接，而不会永远死掉。
                    console.error('[DB] pool fatal -> recycle', err);
                    poolPromise = null;   // 下次重新连
                });
                return pool;
            })
            .catch(err => {
                poolPromise = null;       // 连不上可重试
                throw err;
            });
    }
    return poolPromise;
}

/* 优雅退出 */
process.once('SIGINT', async () => await closePool());//监听退出信号，SIGINT 是 CTRL+C
process.once('SIGTERM', async () => await closePool());//监听退出信号 SIGTERM 是 kill 9(系统/容器（Docker、PM2、systemd）停止进程时发送)

async function closePool() {
    try {
        const pool = await poolPromise;
        if (pool) await pool.close();  // 如果连接正常，就关闭
        console.log('[DB] pool closed gracefully');
    } catch (e) { /* ignore */ }
    process.exit(0);//退出
}

module.exports = { sql, getPool };