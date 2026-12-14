// Иллюстрации блога: толщина линий (--k) и спирали. Общий код ленты/поста (blog.ts), превью на сайте и страницы автора.
// Толщина линий иллюстраций = 0.6px на экране при любом масштабе (--k = px на единицу viewBox 240×180)
// Спирали: растровая маска WebP (scripts/blog-raster.mjs), цвет — --ink. Грузятся видимые + один ряд ниже/выше экрана, дальше — по мере скролла.
const R = [424, 594, 894, 1212]; // = scripts/blog-raster.mjs
const dpr = () => Math.min(devicePixelRatio || 1, 2);
const need = (el: HTMLElement) => { const { width: w, height: h } = el.getBoundingClientRect(); return Math.max(w, h) * dpr(); };
// Сначала точное совпадение или ровно ×2 (экран 1x): тонкие линии остаются резкими. Иначе — ближайший больший.
const pick = (n: number) => R.find((r) => Math.abs(r - n) < 3) ?? R.find((r) => Math.abs(r - 2 * n) < 4) ?? R.find((r) => r >= n) ?? R[R.length - 1];

// Центр кадра (--p в %) → целые пиксели экрана: сдвиг на полпикселя размывает линии
function place(el: HTMLElement) {
  const { width: w, height: h } = el.getBoundingClientRect(), s = Math.max(w, h), k = dpr();
  const p = (el.dataset.p ??= getComputedStyle(el).getPropertyValue('--p').trim() || '59% 47%').split(' ').map(parseFloat);
  el.style.setProperty('--p', `${Math.round((w - s) * p[0] / 100 * k) / k}px ${Math.round((h - s) * p[1] / 100 * k) / k}px`);
}
function load(el: HTMLElement) {
  const n = need(el); if (!n) return;
  place(el);
  const w = pick(n); if (w <= +(el.dataset.w || 0)) return;
  el.dataset.w = String(w);
  el.style.setProperty('--m', `url(/blog/r/${el.dataset.k}-${w}.webp)`);
}

// Отступ подгрузки = один ряд ленты (десктоп — ряд из двух карточек, мобильный — одна карточка); вне ленты — 60% высоты.
const ahead = () => {
  const row = document.querySelector<HTMLElement>(matchMedia('(max-width:959px)').matches ? '.bl__feed .bc' : '.bl__row');
  return Math.round(row ? row.getBoundingClientRect().height + 80 : innerHeight * 0.6);
};
const ios = new Map<Element | null, IntersectionObserver>();
const watching = new Set<HTMLElement>();
const strips = new WeakSet<Element>();
function io(root: HTMLElement | null) {
  let o = ios.get(root);
  if (!o) {
    const m = root?.classList.contains('bp__strip') ? `0px ${root.clientWidth}px` : `${root ? Math.round(root.clientHeight * 0.6) : ahead()}px 0px`;
    o = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      o!.unobserve(e.target);
      if (strips.has(e.target)) e.target.querySelectorAll<HTMLElement>('.sp').forEach((el) => io(e.target as HTMLElement).observe(el));
      else { watching.delete(e.target as HTMLElement); load(e.target as HTMLElement); }
    }), { root, rootMargin: m });
    ios.set(root, o);
  }
  return o;
}
// Корень: лента/страница — экран; пост в окне — его прокрутка (#ov-sc); «Раз вы уже здесь» — горизонтальная лента, когда она близко.
function watch(el: HTMLElement) {
  const sc = el.closest<HTMLElement>('#ov-sc'), strip = el.closest<HTMLElement>('.bp__strip');
  if (strip) { if (!strips.has(strip)) { strips.add(strip); io(sc).observe(strip); } return; }
  watching.add(el); io(sc).observe(el);
}

const fit = new ResizeObserver((es) => es.forEach((e) => {
  const { width: w, height: h } = e.contentRect, el = e.target as HTMLElement, sp = el.querySelector<HTMLElement>('.sp');
  if (w) el.style.setProperty('--k', String(Math.min(w / 240, h / 180)));
  if (sp?.dataset.w) load(sp); // размер изменился (поворот, ширина окна): пересчёт кадра, при росте — файл крупнее
}));
export const fitAll = (r: ParentNode) => {
  // Окно поста перерисовано: старые наблюдатели внутри него больше не нужны
  for (const [root, o] of ios) if (root && !root.isConnected) { o.disconnect(); ios.delete(root); }
  watching.forEach((el) => { if (!el.isConnected) watching.delete(el); });
  r.querySelectorAll('.bl-ill').forEach((el) => fit.observe(el));
  r.querySelectorAll<HTMLElement>('.sp').forEach(watch);
};
// Смена мобильный/десктоп меняет высоту ряда — пересоздаём наблюдатель ленты
matchMedia('(max-width:959px)').addEventListener('change', () => {
  ios.get(null)?.disconnect(); ios.delete(null);
  watching.forEach((el) => { if (!el.closest('#ov-sc')) io(null).observe(el); });
});
fitAll(document);
