const fs = require('fs');
const path = require('path');

let words = [];

function loadWords() {
    const file = path.join(__dirname, '../config/sensitiveWords.txt');
    try {
        const content = fs.readFileSync(file, 'utf8');
        words = content.split('\n').filter(Boolean);
    } catch (err) {
        if (err.code === 'ENOENT') {
            console.warn('⚠️  sensitiveWords.txt 不存在，敏感词过滤暂不可用');
            words = [];
        } else {
            throw err;
        }
    }
}

loadWords(); // 启动时加载

function filter(text) {
    if (!text) return text;
    let result = text;
    for (const w of words) {
        const reg = new RegExp(w, 'gi');
        result = result.replace(reg, '***');
    }
    return result;
}

module.exports = { filter, loadWords };