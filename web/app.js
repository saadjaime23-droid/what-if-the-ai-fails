const $ = (id) => document.getElementById(id), data = JSON.parse($('data').textContent), panels = [...document.querySelectorAll('.days li')], form = document.querySelector('.card form');
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let turn = 0;

function show(first = false) {
  const library = data.libraries[form.elements.library.value], way = form.elements.way.value, mine = ++turn, bad = library.asis.filter(({ good }) => good === 0).length; let moved = 0;
  $('status').textContent = data.status[way === 'cured' ? 1 : 0].replace('%', bad).replace('#', library.name);
  panels.forEach((panel, i) => {
    const { good, text } = library[way][i], paint = () => { if (mine !== turn) return; panel.dataset.good = good; panel.querySelector('p').textContent = text; };
    if (String(good) === panel.dataset.good || first || calm.matches) return paint();
    // The marks that change turn over one after another.
    setTimeout(() => { if (mine !== turn) return; panel.classList.add('turning'); setTimeout(() => { paint(); panel.classList.remove('turning'); }, 140); }, moved++ * 45);
  });
  $('cure').textContent = library.code; $('cure-name').textContent = library.name; $('cure-link').href = data.repo + library.file;
}
form.addEventListener('change', () => show()); form.addEventListener('submit', (event) => event.preventDefault());
// The browser remembers what was chosen before.
show(true);
for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click', async () => {
  const code = $(button.dataset.copy);
  try { await navigator.clipboard.writeText(code.textContent); button.textContent = data.copied; } catch { getSelection().selectAllChildren(code); }
  setTimeout(() => { button.textContent = data.copy; }, 1600);
});
