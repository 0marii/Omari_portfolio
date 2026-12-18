const filters = document.querySelector('.library-filters');
filters.hidden = false;
filters.addEventListener('click', event => {
  const selected = event.target.closest('button');
  if (!selected) return;
  let count = 0;
  for (const card of document.querySelectorAll('.g-card')) {
    card.hidden = selected.dataset.filter !== 'All' && selected.dataset.filter !== card.dataset.genre;
    if (!card.hidden) count++;
  }
  for (const button of filters.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button === selected));
  document.querySelector('.library-count').textContent = count + (count === 1 ? ' game' : ' games');
});
