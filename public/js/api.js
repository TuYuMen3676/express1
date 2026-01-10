const API_BASE = 'http://localhost:3000/api/v1';   // 业务接口
const MEDIA_BASE = 'http://localhost:3000';        // 静态文件
const TOKEN_KEY = 'token';

function getHeaders() {
    const t = localStorage.getItem(TOKEN_KEY);
    return { 'Content-Type': 'application/json', 'Authorization': t ? `Bearer ${t}` : '' };
}

async function api(method, path, body = null) {
    try {
        const res = await fetch(API_BASE + path, { method, headers: getHeaders(), body: body ? JSON.stringify(body) : null });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || '接口错误');
        return json;
    } catch (error) {
        console.log(error)
    }
}
//导出常用方法 
const http = { get: (p) => api('GET', p), post: (p, b) => api('POST', p, b), delete: (p) => api('DELETE', p) };