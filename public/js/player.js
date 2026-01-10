let currentVideoId = null;

let likeLocked = false;   // 简单防抖

async function likeVideo() {
    try {


        if (likeLocked || !currentVideoId) return;
        likeLocked = true;

        const res = await http.post(`${API_BASE}/video/${currentVideoId}/like`);
        const { action, likes, dislikes } = res.data;

        // 1. 提示
        alert(action === 'added' ? '点赞成功' : '已取消点赞');

        // 2. 实时更新数字
        document.getElementById('likeCount').innerText = likes;
        document.getElementById('dislikeCount').innerText = dislikes;

        // 3. 按钮样式切换
        const likeBtn = document.getElementById('likeBtn');
        const dislikeBtn = document.getElementById('dislikeBtn');
        if (action === 'added') {
            likeBtn.classList.add('liked');
            dislikeBtn.classList.remove('disliked');   // 互斥
        } else {
            likeBtn.classList.remove('liked');
        }
    } catch (e) {
        alert('操作失败：' + e.message);
    } finally {
        likeLocked = false;
    }
}

/* 踩按钮同理 */
async function dislikeVideo() {
    if (likeLocked || !currentVideoId) return;
    likeLocked = true;
    try {
        const res = await http.post(`${API_BASE}/video/${currentVideoId}/dislike`);
        const { action, likes, dislikes } = res.data;
        alert(action === 'added' ? '踩成功' : '已取消踩');
        document.getElementById('likeCount').innerText = likes;
        document.getElementById('dislikeCount').innerText = dislikes;
        const likeBtn = document.getElementById('likeBtn');
        const dislikeBtn = document.getElementById('dislikeBtn');
        if (action === 'added') {
            dislikeBtn.classList.add('disliked');
            likeBtn.classList.remove('liked');
        } else {
            dislikeBtn.classList.remove('disliked');
        }
    } catch (e) {
        alert('操作失败：' + e.message);
    } finally {
        likeLocked = false;
    }
}

async function toggleFavorite() {
    const res = await http.post(`/video/${currentVideoId}/favorite`, { action: 'toggle' });
    alert(res.message);
}

/* 打开播放器时记录历史（简单版：看 0 秒）*/
document.getElementById('player').addEventListener('loadedmetadata', () => {
    if (localStorage.getItem('token')) {
        http.post(`/video/${currentVideoId}/history`, { watchTime: 0, duration: player.duration });
    }
});

async function loadHistory() {
    const res = await http.get('/user/history?page=1&pageSize=10');
    const ul = document.getElementById('historyList');
    ul.innerHTML = res.data.list.map(h => `
    <li onclick="playVideo(${h.id})">
      <img src="${MEDIA_BASE}${h.cover}" width="120">
      <span>${h.title}</span>
      <small>${h.isFinished ? '已看完' : '未看完'}</small>
    </li>`).join('');
}