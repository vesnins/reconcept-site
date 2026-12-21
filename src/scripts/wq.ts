// Тест в посте (components/Wq.astro): один вопрос на экране, итог по ответам. Делегирование кликов — пост подменяется без перезагрузки.
type A = Record<string, string>;
const S = new WeakMap<HTMLElement, A>();
const sum = (a: A) => Object.values(a).reduce((s, v) => s + +v, 0);
// Итог по ключу теста: zachem, lend, stat, kont, klas, lmif, mag, mnl, zap, ind, opt, srok, prom, plat, redz, redk, korp, dov, lid, exp, tz, sell, conv, mot, firm, aic — по правилам, seo и dom — сумма баллов (9 в seo — нарушение в Вебмастере).
const P: Record<string, (a: A) => string> = {
  zachem: (a) => a.act === 'cab' ? 'svc'
    : a.act === 'pay' || a.prod === 'many' ? 'shop'
    : a.team === 's1' && a.chk === 'no' && !['ads', 'b2b'].includes(a.src) && a.prod !== 'cplx' ? 'none'
    : a.prod === 'one' && a.chk === 'no' && a.src !== 'b2b' ? 'landing' : 'corp',
  lend: (a) => a.top === 'art' ? 'blog'
    : a.prod === 'many' || a.kw === 'k3' || (a.top === 'big' && a.geo === 'ru') ? 'site'
    : a.prod === 'few' || a.geo === 'cities' || a.kw === 'k2' || a.top === 'big' ? 'grow' : 'one',
  stat: (a) => a.cyc === 'fast' || a.ask === 'no' || a.wait === 'now' ? 'ads'
    : a.site !== 'ok' ? 'base' : a.ask === 'many' && a.who === 'me' && a.wait === 'y' ? 'fit' : 'part',
  kont: (a) => a.buy === 'fast' || a.goal === 'now' ? 'ads' : a.site !== 'ok' ? 'base'
    : a.who === 'no' ? 'part' : a.buy === 'b2b' || a.goal === 'trust' ? 'expert' : 'seo',
  klas: (a) => a.wait === 'now' ? 'ads' : a.svc !== 'ok' ? 'base' : a.blog === 'many' ? 'fix'
    : a.who === 'no' ? 'part' : a.ask === 'few' ? 'niche' : 'full',
  lmif: (a) => a.prod === 'many' ? 'shop' : a.page === 'low' ? 'fix' : a.chk === 'yes' || a.traf === 'seo' ? 'site' : a.prod === 'few' ? 'grow' : 'one',
  mag: (a) => a.bud === 'no' ? 'plan' : a.fn !== 'std' || a.sku === 's3' ? 'code' : a.sku === 's2' ? 'grow' : 'tilda',
  mnl: (a) => a.now === 'low' ? 'fix' : a.svc === 'many' ? 'big' : a.svc === 'few' ? 'set' : a.aud === 'two' || a.geo === 'diff' ? 'var' : 'one',
  ind: (a) => a.gsc === 'no' ? 'setup' : a.chg === 'yes' && a.traf === 'drop' ? 'move' : a.svc !== 'all' && a.txt === 'tpl' ? 'qual' : a.svc !== 'all' ? 'tech' : 'ok',
  opt: (a) => a.wait === 'now' ? 'ads' : a.site !== 'ok' ? 'base' : a.acc === 'no' || a.seo === 'ctr' ? 'audit' : a.seo === 'none' ? 'plan' : 'grow',
  prom: (a) => a.wait === 'now' ? 'ads' : a.site === 'none' ? 'base' : a.srch === 'dk' ? 'count' : a.site === 'pdf' ? 'spec' : a.srch === 'brand' ? 'plan' : a.obj === 'no' ? 'proof' : a.srch === 'lead' ? 'grow' : 'plan',
  srok: (a) => a.wait === 'now' ? 'ads' : a.site !== 'ok' ? 'base' : a.seo === 'ctr' ? 'audit' : a.seo === 'self' ? 'grow' : a.age === 'new' ? 'new' : 'plan',
  redz: (a) => a.plat === 'foreign' ? 'move' : a.prob === 'traf' ? 'ads' : a.age === 'old' || a.mob === 'hard' ? 'full' : a.prob === 'grow' || a.mob === 'dk' ? 'audit' : 'fix',
  redk: (a) => a.plat === 'foreign' ? 'move' : a.age === 'old' ? (a.traf === 'seo' ? 'safe' : 'full') : a.traf === 'low' ? 'struct' : a.lead === 'ok' ? 'audit' : 'part',
  korp: (a) => a.cyc === 'fast' ? 'ads' : a.site !== 'ok' ? 'base' : a.blog === 'traf' ? 'leak' : a.blog === 'dead' ? 'wake' : a.who === 'no' ? 'part' : a.who === 'self' ? 'plan' : 'full',
  dov: (a) => a.traf === 'low' ? 'ads' : a.site === 'old' ? 'base' : a.price === 'no' ? 'price' : a.proof !== 'case' ? 'proof' : a.ext !== 'ok' ? 'rep' : 'audit',
  lid: (a) => a.wait === 'now' ? 'ads' : a.site !== 'ok' ? 'base' : a.page !== 'all' ? 'struct' : a.ans === 'slow' ? 'lost' : a.art === 'loose' ? 'link' : a.art === 'no' ? 'full' : 'audit',
  exp: (a) => a.wait === 'now' ? 'ads' : a.site !== 'ok' ? (a.svc === 'one' ? 'one' : 'many') : a.proof === 'no' ? 'proof' : a.step === 'no' ? 'step' : 'grow',
  tz: (a) => a.goal !== 'yes' ? 'goal' : a.type === 'svc' ? 'svc' : a.doc === 'long' ? 'cut' : a.text === 'no' ? 'text' : a.type,
  sell: (a) => a.traf === 'dk' ? 'count' : a.traf === 'low' ? 'ads' : a.ans === 'slow' ? 'lost' : a.look === 'bad' ? 'base' : a.page === 'list' ? 'struct' : a.page === 'thin' ? 'page' : a.price === 'no' ? 'price' : a.act === 'no' ? 'act' : 'audit',
  conv: (a) => a.num === 'dk' ? 'count' : a.mob === 'bad' ? 'fresh' : a.mob === 'slow' ? 'speed' : a.ad === 'no' ? 'match' : a.deal === 'no' ? 'qual' : a.proof === 'no' ? 'proof' : a.form === 'long' ? 'form' : a.num === 'ok' ? 'grow' : 'audit',
  mot: (a) => a.site === 'no' ? 'base' : a.traf === 'low' ? 'ads' : a.ctrl === 'no' ? 'ctrl' : a.safe === 'no' ? 'safe' : a.know === 'no' ? 'know' : a.imp === 'we' ? 'imp' : 'audit',
  firm: (a) => a.site === 'no' ? 'base' : a.first === 'no' ? 'first' : a.svc === 'list' ? 'svc' : a.svc === 'noprice' ? 'price' : a.work !== 'yes' ? 'work' : a.face === 'stock' ? 'face' : a.act === 'no' ? 'act' : 'audit',
  plat: (a) => a.geo === 'world' ? 'world' : a.geo === 'both' ? 'both' : a.fn !== 'std' || a.sku === 's3' ? 'code' : a.sku === 's2' ? 'grow' : 'tilda',
  zap: (a) => a.wait === 'now' ? 'ads' : a.svc !== 'ok' ? 'base' : a.traf === 'many' && a.lead !== 'yes' ? 'leak' : a.list !== 'me' || a.lead === 'no' ? 'plan' : 'grow',
  aic: (a) => a.vol === 'low' ? 'early' : a.calc === 'rule' && a.kp === 'long' ? 'kp' : a.same === 'yes' || a.off === 'many' ? (a.calc === 'hand' ? 'brief' : 'base') : 'audit',
  seo: (a) => { const n = sum(a); return n >= 9 ? 'high' : n >= 5 ? 'mid' : 'low'; },
  dom: (a) => { const n = sum(a); return n >= 7 ? 'high' : n >= 3 ? 'mid' : 'low'; },
};

function show(w: HTMLElement, i: number) {
  const qs = [...w.querySelectorAll<HTMLElement>('.wq__q')], n = w.querySelector<HTMLElement>('.wq__n')!;
  w.querySelectorAll<HTMLElement>('.wq__r').forEach((r) => (r.hidden = true));
  qs.forEach((q, j) => (q.hidden = j !== i));
  n.hidden = i >= qs.length;
  if (i < qs.length) { n.querySelector('b')!.textContent = String(i + 1); qs[i].querySelector<HTMLElement>('.wq__opt')?.focus({ preventScroll: true }); return; }
  const r = w.querySelector<HTMLElement>(`[data-r="${P[w.dataset.wq!](S.get(w)!)}"]`)!;
  r.hidden = false;
  window.goal?.('blog_quiz_done');
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, w = t.closest<HTMLElement>('[data-wq]');
  if (!w) return;
  const qs = [...w.querySelectorAll<HTMLElement>('.wq__q')];
  const opt = t.closest<HTMLElement>('.wq__opt');
  if (opt) {
    const q = opt.closest<HTMLElement>('.wq__q')!, a = S.get(w) ?? {};
    if (!S.has(w)) { S.set(w, a); window.goal?.('blog_quiz_start'); }
    a[q.dataset.q!] = opt.dataset.v!;
    q.querySelectorAll('.wq__opt').forEach((b) => b.classList.toggle('is-on', b === opt));
    show(w, qs.indexOf(q) + 1);
  } else if (t.closest('.wq__re')) { S.set(w, {}); w.querySelectorAll('.is-on').forEach((b) => b.classList.remove('is-on')); show(w, 0); }
  else if (t.closest('.wq__back')) show(w, Math.max(0, qs.findIndex((q) => !q.hidden) - 1));
});
