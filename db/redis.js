// redis.js
const { createClient } = require('redis');
const { exec } = require("child_process");

// 启动 Redis 服务器
const redisProcess = exec("redis-server", (error, stdout, stderr) => {
    if (error) {
        console.error(`启动 Redis 出错: ${error.message}`);
        return;
    }
    if (stderr) {
        console.error(`Redis 错误输出: ${stderr}`);
        return;
    }
    console.log(`Redis 输出: ${stdout}`);
});

const client = createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
});

client.on('error', (err) => {
    console.error('[Redis] 连接错误:', err.message);
});

(async () => {
    try {
        // 启动超时保护
        const timeout = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Redis 连接超时')), 5000)
        );
        await Promise.race([client.connect(), timeout]);
        console.log('[Redis] 已连接');
    } catch (e) {
        console.error('[Redis] 无法连接，请确认 redis-server 已启动');
        console.error(e.message);
        process.exit(1);
    }
})();

// 优雅退出
let shuttingDown = false;
['SIGINT', 'SIGTERM'].forEach((sig) =>
    process.on(sig, async () => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`[Redis] 收到 ${sig}，正在关闭...`);
        try {
            await client.disconnect();
        } catch (e) {
            console.error('[Redis] 关闭失败:', e.message);
        }
        process.exit(0);
    })
);

module.exports = client;