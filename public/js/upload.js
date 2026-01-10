async function uploadVideo() {
    const file = document.getElementById('videoFile').files[0];
    const title = document.getElementById('title').value || file.name;
    try {
        const form = new FormData();
        form.append('video', file);
        form.append('title', title);

        const res = await fetch(API_BASE + '/video/upload', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: form
        });

        if (!res.ok) {
            const text = await res.text();   // ★ 非 JSON 兜底
            throw new Error(text || '上传失败');
        }

        const json = await res.json();

        // document.getElementById('uploadResult').innerText = json.message + '\n播放地址：' + json.data.playUrl;
        // document.getElementById('player').src = BASE_URL + json.data.playUrl;
        const playUrl = json.data.playUrl;       // 后端返回 "/uploads/video/xxx.mp4"
        const player = document.getElementById('playervideo');
        player.src = MEDIA_BASE + playUrl;
        player.poster = MEDIA_BASE + json.data.cover;  // ② 给 video.poster
        player.load();
        console.log('最终封面地址:', MEDIA_BASE + json.data.cover);
        console.log('最终播放地址:', MEDIA_BASE + json.data.playUrl);

        showSection('player');
    } catch (e) {
        alert('上传失败：' + e.message);   // ★ 兜底异常
        console.error(e);
    }
}
function showSection(id) {
    document.querySelectorAll('section').forEach(s => s.style.display = 'none');
    document.getElementById(id).style.display = 'block';
}