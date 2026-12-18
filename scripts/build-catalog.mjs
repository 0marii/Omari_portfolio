import {readFileSync, writeFileSync} from 'node:fs';
const directory = new URL('../games/', import.meta.url);
const games = JSON.parse(readFileSync(new URL('catalog.json', directory), 'utf8'));
const genres = ['All', ...new Set(games.map(game => game.genre).sort())];
const buttons = genres.map(genre => `<button type="button" data-filter="${genre}" aria-pressed="${genre === 'All'}">${genre}</button>`).join('\n');
const cards = games.map(({slug,title,desc,genre}, index) => `<a href="/games/${slug}" class="g-card" data-genre="${genre}" aria-label="Play ${title}">
  <img src="/games/previews/${slug}.webp" width="640" height="400" alt="" loading="${index < 4 ? 'eager' : 'lazy'}">
  <div class="card-copy"><h2>${title}</h2><p>${desc}</p><span>Play &rarr;</span></div>
</a>`).join('\n');
const content = `<!-- library -->
<h1>M.GAMES</h1>
<p>Choose a game to play in your browser.</p>
<div class="library-filters" aria-label="Filter by genre" role="group" hidden>${buttons}</div>
<p class="library-count" role="status">${games.length} games</p>
<div class="g-grid">${cards}</div>
<!-- end library -->`;
const page = new URL('index.html', directory);
writeFileSync(page, readFileSync(page,'utf8').replace(/<!-- library -->[\s\S]*?<!-- end library -->/,content));
