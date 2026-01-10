const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');          // 解包 token
const chatRepo = require('../db/repos/chatRepo');

/* ===== 工具：验证 socket token ===== */
function verifySocketToken(token) {
    if (!token) return null;
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return null;
    }
}

/* ===== 导出：一行挂载 ===== */
module.exports = function (server) {
    const io = new Server(server, {
        cors: { origin: '*' } // 按需要改
    });

    io.on('connection', (socket) => {
        console.log('🔌  socket connected:', socket.id);

        /* 加入房间 */
        socket.on('join', async (data) => {
            const user = verifySocketToken(data.token);
            if (!user) return socket.disconnect();
            socket.userId = user.userId;
            socket.friendId = data.friendId;
            const room = [user.userId, data.friendId].sort().join('_');
            socket.join(room);
            console.log(`👥  ${user.userId} 加入房间 ${room}`);
        });

        /* 收发消息 */
        socket.on('chat', async (data) => {
            if (!socket.userId) return;
            const room = [socket.userId, socket.friendId].sort().join('_');
            const msg = {
                senderId: socket.userId,
                receiverId: socket.friendId,
                content: data.content,
                createAt: new Date()
            };
            await chatRepo.saveMessage(msg);
            io.to(room).emit('message', msg);
            console.log(`💬  房间 ${room} 广播消息`);
        });

        /* 断线清理 */
        socket.on('disconnect', () => {
            console.log('🔌  socket disconnected:', socket.id);
        });
    });

    return io; // 返回实例，方便后续 io.emit() 广播
};