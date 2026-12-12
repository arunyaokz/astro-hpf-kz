// Only the homepage includes this entry. Allow open-in-new-tab and plain HTML navigation.
const options = document.querySelector<HTMLElement>('[data-freight-options]');
const original = document.querySelector<HTMLAnchorElement>('a.hero-primary[data-freight]');
if (options && original && typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function') {
  const lang = options.dataset.lang || 'en';
  const href = original.getAttribute('href');
  let pending = false;
  const load = () => import('./editor.js');
  const targets = [...document.querySelectorAll<HTMLElement>('a[href], [data-freight-options] button')]
    .filter(el => el.tagName === 'BUTTON' || el.getAttribute('href') === href);
  for (const el of targets) {
    el.dataset.freight ||= 'text';
    el.setAttribute('aria-haspopup', 'dialog');
    el.addEventListener('pointerdown', () => void load().catch(() => {}), {once: true});
    el.addEventListener('click', async event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (pending) return;
      pending = true;
      el.setAttribute('aria-busy', 'true');
      try {
        const {openFreight} = await load();
        openFreight(el.dataset.freight, lang, original.href);
      } catch {
        location.assign(original.href);
      } finally {
        pending = false;
        el.removeAttribute('aria-busy');
      }
    });
  }
  options.hidden = false;
}
