const API_ROOT = 'https://YOUR_DOMAIN_OR_RAILWAY_URL/api';
const STORAGE_KEY = 'animeData';
let animeItems = [];

const topRatingElm = document.getElementById('topRating');
const popularSeriesElm = document.getElementById('popularSeries');
const animeGrid = document.getElementById('animeGrid');
const detailModal = document.getElementById('detailModal');
const detailContent = document.getElementById('detailContent');
const closeModal = document.getElementById('closeModal');
const searchInput = document.getElementById('search');
const nightModeToggle = document.getElementById('nightMode');

function getLocalAnimeData() {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (!local) return [];
    const parsed = JSON.parse(local);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Local storage invalid', err);
    return [];
  }
}

function saveLocalAnimeData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(animeItems));
}

async function loadAnimeData() {
  try {
    const res = await fetch(`${API_ROOT}/anime`);
    if (!res.ok) throw new Error('API error');
    animeItems = await res.json();
    console.log('Data anime diambil dari API server');
  } catch (err) {
    console.warn('API tidak tersedia, fallback ke localStorage');
    animeItems = getLocalAnimeData();
    if (!animeItems.length) {
      animeItems = getLocalAnimeData();
    }
  }
  renderTopRating();
  renderPopularSeries();
  setPage('home');
}

async function addAnimeToServer(item) {
  try {
    const res = await fetch(`${API_ROOT}/anime`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    if (!res.ok) throw new Error('Gagal posting');
    return await res.json();
  } catch (err) {
    console.warn('Gagal kirim ke server, disimpan hanya di local', err);
    return null;
  }
}

function renderCard(item) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <img src="${item.poster}" alt="${item.title}" loading="lazy" />
    <div class="card-body">
      <h3>${item.title}</h3>
      <small>${item.episode} • ${item.status}</small>
      <div class="badge">${item.rating} ★</div>
    </div>
  `;
  card.addEventListener('click', () => {
    window.location.href = `watch.html?id=${encodeURIComponent(item.id)}`;
  });
  return card;
}

function setDetail(item) {
  const episodes = item.episodes && item.episodes.length
    ? item.episodes
    : item.stream
      ? [{id: 1, title: 'Episode 1', stream: item.stream}]
      : [];

  const selected = episodes[0] || null;

  let playerHtml = '<p>Tidak ada episode stream tersedia.</p>';
  if (selected) {
    playerHtml = `<video id="animePlayer" controls preload="metadata" poster="${item.poster}" style="width:100%; border-radius: 8px;"><source src="${selected.stream}" type="video/mp4">Browser Anda tidak mendukung video tag.</video>`;
  }

  const episodeListHtml = episodes.length > 0
    ? `<div class="episode-grid">${episodes.map(ep => `<button class="episode-btn" data-stream="${ep.stream}">${ep.title}</button>`).join('')}</div>`
    : '<p class="no-episodes">Episode belum tersedia.</p>';

  detailContent.innerHTML = `
    <div class="modal-body">
      <h3>${item.title}</h3>
      <strong>Status:</strong> ${item.status} • <strong>Rating:</strong> ${item.rating} • <strong>Genre:</strong> ${item.genre}<br />
      <p>${item.synopsis}</p>
      <div class="player-area">${playerHtml}</div>
      <div class="episode-list-wrapper">
        <h4>Daftar Episode</h4>
        ${episodeListHtml}
      </div>
    </div>
  `;

  detailContent.querySelectorAll('.episode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-stream');
      const player = detailContent.querySelector('#animePlayer');
      if (player && url) {
        player.querySelector('source').src = url;
        player.load();
        player.play().catch(() => {});
      }
      document.querySelectorAll('.episode-btn').forEach(x => x.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  setDetailBackground(item.poster);
  detailModal.classList.add('open');
  detailModal.setAttribute('aria-hidden', 'false');
}

function setDetailBackground(imageUrl) {
  document.body.classList.add('custom-background');
  document.body.style.background = `linear-gradient(rgba(8,12,28,0.7), rgba(8,12,28,0.7)), url('${imageUrl}') center/cover fixed`;
}

function resetDetailBackground() {
  document.body.classList.remove('custom-background');
  document.body.style.background = 'linear-gradient(150deg, #0a1020 0%, #111a30 40%, #111a30 100%)';
}

function renderList(list) {
  animeGrid.innerHTML = '';
  list.forEach(item => animeGrid.appendChild(renderCard(item)));
}

function renderTopRating() {
  const best = [...animeItems].sort((a,b)=>b.rating-a.rating).slice(0,6);
  topRatingElm.innerHTML = '';
  best.forEach((itm, idx)=>{
    const li = document.createElement('li');
    li.textContent = `${idx+1}. ${itm.title}`;
    const span = document.createElement('span');
    span.textContent = `#${itm.rating}`;
    li.appendChild(span);
    topRatingElm.appendChild(li);
  });
}

function renderPopularSeries() {
  const popular = animeItems.filter((_, i)=>i<6);
  popularSeriesElm.innerHTML = '';
  popular.forEach(item => {
    const div = document.createElement('div');
    div.className = 'series-small';
    div.innerHTML = `<img src="${item.poster}" alt="${item.title}" />`;
    div.addEventListener('click', ()=> setDetail(item));
    popularSeriesElm.appendChild(div);
  });
}

const pageTitle = document.getElementById('sectionTitle');
const heroSection = document.querySelector('.hero');
const mainGrid = document.getElementById('mainGrid');
const jadwalSection = document.getElementById('jadwalSection');

function setPage(page) {
  document.querySelectorAll('.menu a').forEach((el) => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  heroSection.classList.toggle('hidden', page !== 'home');
  mainGrid.classList.toggle('hidden', page === 'jadwal');
  jadwalSection.classList.toggle('hidden', page !== 'jadwal');

  switch (page) {
    case 'home':
      pageTitle.textContent = 'Episode Terbaru';
      renderList(animeItems);
      break;

    case 'list':
      pageTitle.textContent = 'Anime List';
      renderList(animeItems);
      break;

    case 'ongoing':
      pageTitle.textContent = 'Ongoing Anime';
      renderList(animeItems.filter((i) => i.status.toLowerCase() === 'ongoing'));
      break;

    case 'popular':
      pageTitle.textContent = 'Populer Anime';
      renderList(
        [...animeItems]
          .sort((a, b) => b.rating - a.rating)
          .slice(0, 12)
      );
      break;

    case 'jadwal':
      // jadwal section tampil, data sudah ada statis di HTML
      break;

    default:
      pageTitle.textContent = 'Episode Terbaru';
      renderList(animeItems);
  }
}

document.querySelectorAll('.menu a').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    setPage(el.dataset.page);
  });
});

// Form tambah anime dihilangkan dari UI. Tambah data di backend lewat API: POST /api/anime

searchInput.addEventListener('input', (e)=>{
  const value = e.target.value.trim().toLowerCase();
  const filtered = value ? animeItems.filter(i => i.title.toLowerCase().includes(value)) : animeItems;
  renderList(filtered);
});

closeModal.addEventListener('click', () => {
  detailModal.classList.remove('open');
  detailModal.setAttribute('aria-hidden', 'true');
  resetDetailBackground();
});

detailModal.addEventListener('click', e => {
  if (e.target === detailModal) {
    detailModal.classList.remove('open');
    detailModal.setAttribute('aria-hidden', 'true');
    resetDetailBackground();
  }
});

nightModeToggle.addEventListener('change', (e)=>{
  document.body.classList.toggle('dark-mode', e.target.checked);
  if(e.target.checked){
    document.body.style.setProperty('--bg', '#080c1a');
    document.body.style.setProperty('--bg-2', '#0a132a');
    document.body.style.setProperty('--bg-3', '#0b1530');
    document.body.style.setProperty('--text', '#ecf2ff');
  } else {
    document.body.style.setProperty('--bg', '#0f172a');
    document.body.style.setProperty('--bg-2', '#15223d');
    document.body.style.setProperty('--bg-3', '#1c2b45');
    document.body.style.setProperty('--text', '#e9efff');
  }
});

// Init
loadAnimeData();
