export async function loadPosts() {
  const el = document.getElementById('page-posts');
  el.innerHTML = '<div class="card"><div class="card-header"><span class="card-title">posts</span></div><div class="table-wrap"><div class="table-empty">Page loading...</div></div></div>';
}
