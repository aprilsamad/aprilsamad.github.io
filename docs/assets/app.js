const list = document.querySelector('[data-post-list]');
if (list) {
  const filters = [...document.querySelectorAll('[data-filter]')];
  const search = document.querySelector('#search');
  const rows = [...list.querySelectorAll('[data-post]')];
  const empty = document.querySelector('#empty');
  const status = document.querySelector('#results');
  let active = 'All';
  function update() {
    const term = search.value.trim().toLocaleLowerCase();
    let count = 0;
    rows.forEach(row => {
      const categoryMatches = active === 'All' || row.dataset.categories.split(',').includes(active);
      const textMatches = row.dataset.search.includes(term);
      row.hidden = !(categoryMatches && textMatches);
      if (!row.hidden) count++;
    });
    empty.hidden = count > 0;
    status.textContent = `${count} ${count === 1 ? 'essay' : 'essays'}${active === 'All' ? '' : ` in ${active}`}${term ? ' matching your search' : ''}`;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === active)));
  }
  filters.forEach(button => button.addEventListener('click', () => { active = button.dataset.filter; update(); }));
  search.addEventListener('input', update);
  document.querySelector('#clear-filters').addEventListener('click', () => {
    active = 'All'; search.value = ''; update(); search.focus();
  });
  document.querySelector('.toolbar').hidden = false;
  status.hidden = false;
  update();
}
