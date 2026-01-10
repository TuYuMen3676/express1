async function searchVideos() {
  const key = document.getElementById('searchKey').value.trim();
  if (!key) return;                       // ★ 空关键词不搜

  const res = await http.get(`/video/search?q=${encodeURIComponent(key)}&page=1&pageSize=10`);
  const ul = document.getElementById('searchList');

  // ★ 高亮关键词
  function highlight(text, keyword) {
    return text.replace(new RegExp(`(${keyword})`, 'gi'), '<mark>$1</mark>');
  }

  ul.innerHTML = res.data.list.map(v => `
    <li onclick="playVideo(${v.id})">
      <img src="${MEDIA_BASE}${v.cover}" width="120">
      <span>${highlight(v.title, key)}</span>
    </li>`).join('');
}
