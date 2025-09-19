require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

module.exports = {
    server: process.env.SQL_SERVER,
    port: Number(process.env.SQL_PORT) || 1433,
    database: process.env.SQL_DATABASE,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    //               默认账密登录        账密信息
    authentication: { type: 'default', options: { userName: process.env.SQL_USER, password: process.env.SQL_PASSWORD } },

    options: {
        encrypt: process.env.SQL_ENCRYPT === 'true',  //是否强制TLS加密
        trustServerCertificate: process.env.SQL_TRUST_SERVER_CERT === 'true',//是否信任自签/无效证书
        connectTimeout: Number(process.env.SQL_CONNECT_TIMEOUT) || 5000, //TCP 三次握手+登录最大毫秒数
        appName: 'myNodeApp' //连接串里给 SQL 端的“程序名”
    },
    pool: {
        min: 2, //连接池最少保持几条物理连接
        max: 10, //连接池最多保持几条物理连接
        acquireTimeoutMillis: Number(process.env.SQL_REQUEST_TIMEOUT) || 30000, //等可用连接的最大时间
        createRetryIntervalMillis: 200,  //	首次建连失败后隔多久再试
        propagateCreateError: false //	首次建连失败是否立即抛错
    }
};