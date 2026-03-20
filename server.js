const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const DATA_PATH = path.join(__dirname, 'data', 'anime.json');

app.use(cors());
app.use(bodyParser.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname)));

function readAnimeData() {
  try {
    const raw = fs.readFileSync(DATA_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Gagal baca data anime:', err);
    return [];
  }
}

function writeAnimeData(data) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Gagal tulis data anime:', err);
    return false;
  }
}

app.get('/api/anime', (req, res) => {
  const animations = readAnimeData();
  res.json(animations);
});

app.post('/api/anime', (req, res) => {
  const input = req.body;
  if (!input.title || !input.poster || !input.stream) {
    return res.status(400).json({ error: 'title, poster, dan stream wajib diisi' });
  }

  const list = readAnimeData();
  const nextId = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1;

  const newItem = {
    id: nextId,
    title: input.title,
    episode: input.episode || '1',
    status: input.status || 'Ongoing',
    rating: Number(input.rating || 0),
    poster: input.poster,
    genre: input.genre || 'Unknown',
    synopsis: input.synopsis || '',
    stream: input.stream
  };

  list.unshift(newItem);
  if (!writeAnimeData(list)) {
    return res.status(500).json({ error: 'gagal menyimpan data' });
  }

  res.status(201).json(newItem);
});

app.put('/api/anime/:id', (req, res) => {
  const id = Number(req.params.id);
  const input = req.body;
  const list = readAnimeData();
  const itemIndex = list.findIndex(x => x.id === id);

  if (itemIndex === -1) {
    return res.status(404).json({ error: 'anime tidak ditemukan' });
  }

  const existing = list[itemIndex];
  const updated = {
    ...existing,
    title: input.title ?? existing.title,
    episode: input.episode ?? existing.episode,
    status: input.status ?? existing.status,
    rating: input.rating !== undefined ? Number(input.rating) : existing.rating,
    poster: input.poster ?? existing.poster,
    genre: input.genre ?? existing.genre,
    synopsis: input.synopsis ?? existing.synopsis,
    stream: input.stream ?? existing.stream,
    episodes: input.episodes ?? existing.episodes
  };

  list[itemIndex] = updated;
  if (!writeAnimeData(list)) {
    return res.status(500).json({ error: 'gagal menyimpan data' });
  }

  res.json(updated);
});

app.delete('/api/anime/:id', (req, res) => {
  const id = Number(req.params.id);
  const list = readAnimeData();
  const newList = list.filter(x => x.id !== id);
  if (newList.length === list.length) {
    return res.status(404).json({ error: 'anime tidak ditemukan' });
  }

  if (!writeAnimeData(newList)) {
    return res.status(500).json({ error: 'gagal menghapus data' });
  }

  res.json({ success: true });
});

const port = process.env.PORT || 5252;
app.listen(port, () => {
  console.log(`Server anime berjalan http://localhost:${port}`);
});
