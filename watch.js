const API_ROOT = 'http://localhost:5252/api';

const params = new URLSearchParams(window.location.search);
const animeId = Number(params.get('id'));
const watchContainer = document.getElementById('watchContainer');

async function loadAnimeData() {
  try {
    const res = await fetch(`${API_ROOT}/anime`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('Gagal ambil data anime', err);
    return [];
  }
}

function renderWatchPage(item) {
  if (!item) {
    watchContainer.innerHTML = '<p style="color:#fff;">Anime tidak ditemukan. Coba kembali ke <a href="index.html">home</a>.</p>';
    return;
  }

  const episodes = Array.isArray(item.episodes) && item.episodes.length ? item.episodes : [{id:1,title:'Episode 1',stream:item.stream}];
  const initial = episodes[0];

  const episodeList = episodes.map(ep => `<button class="episode-btn" data-stream="${ep.stream}">${ep.title}</button>`).join('');

  watchContainer.innerHTML = `
    <div class="watch-box" style="background:rgba(15,23,42,.8);border:1px solid rgba(148,163,184,.28);border-radius:12px;padding:14px;">
      <h2 style="margin-top:0;color:#f8fafc;">${item.title}</h2>
      <p style="color:#cbd5e1;">${item.genre} • ${item.status} • Rating ${item.rating}</p>
      <p style="color:#e2e8f0;">${item.synopsis}</p>
      <div class="player-area" style="margin-top:14px;">
        <video id="animePlayer" controls preload="metadata" poster="${item.poster}" style="width:100%;border-radius:12px; background:#000;">
          <source src="${initial.stream}" type="video/mp4">
          Browser tidak mendukung pemutar video.
        </video>
      </div>
      <div class="episode-list-wrapper" style="margin-top:12px;">
        <h4 style="color:#e2e8f0;margin-bottom:8px;">Daftar Episode</h4>
        <div class="episode-grid">${episodeList}</div>
      </div>
    </div>
  `;

  const btns = watchContainer.querySelectorAll('.episode-btn');
  btns.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      const streamUrl = btn.dataset.stream;
      const player = document.getElementById('animePlayer');
      if (!player || !streamUrl) return;
      player.querySelector('source').src = streamUrl;
      player.load();
      player.play().catch(() => {});
      btns.forEach(x=>x.classList.remove('active'));
      btn.classList.add('active');
    });
    if (index === 0) btn.classList.add('active');
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  const data = await loadAnimeData();
  const item = data.find(item=>item.id===animeId);
  renderWatchPage(item);
});