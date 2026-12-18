(() => {
  const controls = document.querySelector('.certificate-controls');
  const search = document.querySelector('#certificate-search');
  const category = document.querySelector('#certificate-category');
  function filter() {
    let count = 0;
    const term = search.value.trim().toLowerCase();
    for (const group of document.querySelectorAll('.archive-group')) {
      let matches = 0;
      for (const award of group.querySelectorAll('.award')) {
        const text = award.querySelector('h3').textContent + ' ' + award.querySelector('.award__issuer').textContent;
        award.hidden = (category.value && category.value !== group.getAttribute('aria-labelledby')) || !text.toLowerCase().includes(term);
        if (!award.hidden) matches++;
      }
      group.hidden = !matches;
      count += matches;
    }
    document.querySelector('#certificate-count').textContent = count === 1 ? '1 certificate' : count + ' certificates';
  }
  function reset() { search.value = category.value = ''; filter(); }
  function revealTarget() {
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.closest('[hidden]')) { reset(); target.scrollIntoView(); }
  }
  search.oninput = category.onchange = filter;
  document.querySelector('#certificate-reset').onclick = () => { reset(); search.focus(); };
  window.addEventListener('hashchange', revealTarget);
  controls.hidden = false;
  filter();
  revealTarget();
})();
