async function loadHotComments() {
  const res = await http.get(`/video/${currentVideoId}/comments/hot?page=1&pageSize=10`);
  const ul = document.getElementById('commentList');
  ul.innerHTML = res.data.list.map(c => `
    <li>
      <b>${c.username}</b> 说：${c.content}
      <button onclick="likeComment(${c.id})">👍 ${c.likes}</button>
    </li>`).join('');
}

async function likeComment(commentId) {
  await http.post(`/video/comment/${commentId}/like`);
  loadHotComments();
}