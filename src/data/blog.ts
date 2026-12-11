// Блог (R60, К13). Порядок = по дате, новые первыми; от него зависят стрелки ←/→.
// rel — «Раз вы уже здесь»: связанные посты вручную, по смыслу. ill — ключ иллюстрации из blog-ill.ts.
// body: { p } абзац (HTML), { lead } подводка, { h } подзаголовок, { ul }/{ ol } списки (HTML), { tbl } таблица (1-я строка — шапка), { fig, cap } иллюстрация с подписью.
// svc — slug услуг (/services/<slug>), на страницах которых выводится пост; cta — призывы в посте (CTA ниже); pin — показывать в подвале и на главной (B8).
// card — заголовок превью (иначе title); cover — иллюстрация внутри поста (иначе ill); seo — title/description страницы; author — подпись в мете (иначе Reconcept).
import { menteora } from './posts/menteora';
import { sevengoals } from './posts/sevengoals';
import { esdnevnik } from './posts/esdnevnik';
import { haloOglasi } from './posts/halo-oglasi';
import { aiNewsRewriter } from './posts/ai-news-rewriter';
import { aiConsultant } from './posts/ai-consultant';
import { skolkoLyudej } from './posts/skolko-lyudej';
import { kakRaskrutit } from './posts/kak-raskrutit';
import { smeta } from './posts/smeta';
export type Block = { p: string } | { lead: string } | { h: string } | { ul: string[] } | { ol: string[] } | { tbl: string[][] } | { fig: string; cap?: string };
export interface Post { slug: string; title: string; card?: string; date: string; ill: string; cover?: string; rel: string[]; body: Block[]; seo?: { t: string; d: string }; author?: string; upd?: string; svc?: string[]; cta?: Cta[]; pin?: boolean }

export const BLOG = { title: 'Блог ReConcept — разработка и веб-продвижение', description: 'Блог Reconcept: как мы разрабатываем Telegram-ботов, мобильные приложения и автоматизацию — реальные проекты, решения и ошибки.', category: 'Кодинг', tg: 'https://t.me/reconcept', tgHandle: '@reconcept' };

export const POSTS: Post[] = [
  { slug: 'ai-consultant', svc: ['development'], cta: [{ k: 'ai', at: 33, t: 'Проверьте сами: спросите консультанта, сколько стоит сайт, — он посчитает за минуту. Контакты не просим.', b: 'Проверить консультанта' }, { k: 'msg', at: -1, t: 'Нужен такой консультант на ваш сайт? Опишите, как сейчас считаете цену, — Сергей Веснин предложит решение. Контакты не собираем, рассылок нет.' }], pin: true, title: 'ИИ-консультант для сайта, который сам считает цену и выставляет КП', card: 'ИИ-консультант, который выставляет КП', date: '2026-11-23', ill: 'ai-consultant', rel: ['ai-news-rewriter', 'menteora'], body: aiConsultant, author: 'Сергей Веснин',
    seo: { t: 'ИИ-консультант для сайта: считает цену и выставляет КП', d: 'Чат-бот на ИИ отвечает клиентам, когда менеджер занят, считает стоимость по вашей формуле и присылает готовое КП. Разработка ИИ-консультантов на заказ.' } },
  { slug: 'menteora', svc: ['development'], cta: [{ k: 'ai', at: 56, t: 'Сколько стоит Telegram-бот под вашу задачу? Онлайн-консультант ответит сразу. Контакты не просим.' }, { k: 'msg', at: -1, t: 'Нужен бот, который решает одну задачу, а не десять? Опишите идею — Сергей Веснин скажет, что из неё стоит делать. Контакты не собираем, рассылок нет.' }], pin: true, title: 'Разработка бота Menteora — учёт стресса в тренировках спортсменов', card: 'Телеграм-бот Menteora', date: '2026-10-08', ill: 'menteora', cover: 'menteora-cam', rel: ['ai-consultant', 'sevengoals'], body: menteora, author: 'Сергей Веснин',
    seo: { t: 'Telegram-бот для спортсменов: кейс Menteora — Reconcept', d: 'Как мы сделали Telegram-бота для спортсменов: интеграция с Garmin, оплата картой и СБП, ML-модели и отказ от них. Разработка ботов на заказ — Reconcept.' } },
  { slug: 'sevengoals', svc: ['development'], cta: [{ k: 'ai', at: 47, t: 'Сколько стоит мобильное приложение под вашу задачу? Онлайн-консультант ответит сразу. Контакты не просим.' }, { k: 'msg', at: -1, t: 'Хотите своё приложение в App Store и Google Play — без моих ошибок? Опишите идею — Сергей Веснин предложит, с чего начать. Контакты не собираем, рассылок нет.' }], pin: true, title: 'Я разработал приложение, которое помогает найти главную цель в жизни, и оно лежит в App Store. Вот где я ошибся', card: 'Приложение SevenGoals', date: '2026-06-17', ill: 'sevengoals', cover: 'sevengoals-in', rel: ['menteora', 'ai-news-rewriter'], body: sevengoals, author: 'Сергей Веснин',
    seo: { t: 'Приложение SevenGoals на React Native: кейс — Reconcept', d: 'Как мы сделали iOS и Android-приложение на React Native и Firebase: отказ Apple, тесты в Google Play, ошибки полуночи и летнего времени.' } },
  { slug: 'esdnevnik', svc: ['development'], cta: [{ k: 'ai', at: 48, t: 'Хотите принимать оплату в своём боте? Онлайн-консультант посчитает, во сколько это обойдётся. Контакты не просим.' }, { k: 'msg', at: -1, t: 'Нужен бот, который сам следит за сервисом и присылает изменения? Опишите задачу — Сергей Веснин предложит решение. Контакты не собираем, рассылок нет.' }], pin: true, title: 'Бот для сербского школьного дневника: от идеи до полного контроля над оценками', card: 'Телеграм-бот для esDnevnik', date: '2026-03-04', ill: 'esdnevnik', cover: 'esdnevnik-in', rel: ['menteora', 'sevengoals'], body: esdnevnik, author: 'Сергей Веснин',
    seo: { t: 'Telegram-бот для электронного дневника esDnevnik — Reconcept', d: 'Как мы сделали Telegram-бота для электронного дневника: обход блокировки через WireGuard, оплата в Telegram Stars, 3 языка. Разработка ботов на заказ.' } },
  { slug: 'halo-oglasi-bot', svc: ['development'], cta: [{ k: 'msg', at: -1, t: 'Нужен бот, который следит за объявлениями, ценами или конкурентами? Напишите, за каким сайтом следить, — Сергей Веснин предложит решение. Контакты не собираем, рассылок нет.' }], pin: true, title: 'Поднял сервер на старом телефоне Samsung и сделал там бота для сообщений о новых квартирах в Белграде', card: 'Телеграм-бот для Halo Oglasi', date: '2025-12-11', ill: 'halo-oglasi', cover: 'halo-oglasi-in', rel: ['esdnevnik', 'menteora'], body: haloOglasi, author: 'Сергей Веснин',
    seo: { t: 'Бот-парсер квартир в Белграде: кейс Halo Oglasi — Reconcept', d: 'Бот парсит сайт недвижимости и за 3–5 минут шлёт новые квартиры в Telegram: Cloudflare, сервер на Android-телефоне. Разработка ботов на заказ.' } },
  { slug: 'ai-news-rewriter', svc: ['development'], cta: [{ k: 'msg', at: -1, t: 'Хотите, чтобы ИИ готовил черновики для вашего блога или канала? Опишите задачу — Сергей Веснин предложит решение. Контакты не собираем, рассылок нет.' }], title: 'Я написал ИИ-парсер, который рерайтит новости и публикует их в моём блоге', card: 'ИИ-парсер новостей для vesnins.ru', date: '2025-10-21', ill: 'ai-news-rewriter', cover: 'ai-news-rewriter-in', rel: ['ai-consultant', 'halo-oglasi-bot'], body: aiNewsRewriter, author: 'Сергей Веснин',
    seo: { t: 'ИИ-парсер и рерайтер новостей для WordPress — Reconcept', d: 'ИИ-робот находит новости в RSS, пишет заметки в стиле автора и кладёт черновики в WordPress. Gemini из России, cron, Telegram. Разработка на заказ.' } },
  { slug: 'kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m', svc: ['business-website-development'], cta: [{ k: 'ai', at: 15, t: 'Не знаете, какие страницы нужны вашему сайту? Онлайн-консультант ответит сразу. Контакты не просим.' }, { k: 'msg', at: 28, t: 'Сайт не растёт в поиске? Пришлите адрес — Сергей Веснин посмотрит и предложит, с чего начать. Мы не собираем контакты, у нас нет рассылок.' }, { k: 'kp', at: -1, t: 'Узнайте цену сайта, в котором SEO заложено с первого дня, за 2 минуты. Контакты не просим, это анонимно.' }], title: 'Как раскрутить сайт в 2027-м', card: 'Как раскрутить сайт в 2027-м', date: '2022-07-11', upd: '2026-12-11', ill: 'promo', rel: ['65-skolko-lyudej-nuzhno-chtoby-sdelat-sajt', 'ai-consultant'], body: kakRaskrutit, author: 'Сергей Веснин',
    seo: { t: 'Как раскрутить сайт в 2027 году в Яндексе и Google', d: 'Пошаговый план продвижения нового сайта в 2027 году: техника, страницы под запросы, контент, реклама, упоминания бренда и ответы нейросетей. Сроки и цены.' } },
  { slug: '65-skolko-lyudej-nuzhno-chtoby-sdelat-sajt', svc: ['business-website-development'], cta: [{ k: 'ai', at: 14 }, { k: 'msg', at: 21 }, { k: 'kp', at: -1 }], title: 'Сколько людей нужно, чтобы сделать сайт в 2027 году', card: 'Сколько людей делают сайт', date: '2016-07-14', upd: '2026-12-11', ill: 'team', rel: ['ai-consultant', 'menteora'], body: skolkoLyudej, author: 'Сергей Веснин',
    seo: { t: 'Сколько людей нужно, чтобы сделать сайт в 2027 году', d: 'Кто делает сайт: маркетолог, SEO, дизайнер, разработчики. Сколько человек нужно для лендинга, корпоративного сайта и магазина, сроки и цены.' } },
  { slug: '42-smeta-na-razrabotku-korporativnogo-sajta', svc: ['business-website-development'], cta: [{ k: 'ai', at: 18, t: 'Не уверены, какие функции нужны вашему сайту? Онлайн-консультант посчитает, сколько стоит каждая. Контакты не просим.' }, { k: 'msg', at: 23, t: 'Получили смету от другой студии и не понимаете, за что платите? Пришлите её — Сергей Веснин разберёт по строкам. Контакты не собираем, рассылок нет.' }, { k: 'kp', at: -1, t: 'Получите смету на свой сайт по строкам, как в этой статье, за 2 минуты. Контакты не просим, это анонимно.' }], title: 'Смета на корпоративный сайт в 2027 году', card: 'Смета на корпоративный сайт', date: '2015-11-27', upd: '2026-12-11', ill: 'smeta', rel: ['65-skolko-lyudej-nuzhno-chtoby-sdelat-sajt', 'kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'], body: smeta, author: 'Сергей Веснин',
    seo: { t: 'Смета на разработку корпоративного сайта в 2027 году: пример', d: 'Реальная смета корпоративного сайта по строкам: этапы, часы, цены на Tilda и своём коде. Что можно вычеркнуть, чего нет в смете и как её проверить.' } },
];

// CTA в посте (SEO2): одна фраза + кнопка. k: kp — КП за 2 минуты, msg — мессенджеры, ai — онлайн-консультант.
// at — индекс блока body, после которого стоит CTA; -1 — в конце поста. t/b — замена текста и кнопки по умолчанию.
export type CtaK = 'kp' | 'msg' | 'ai';
export interface Cta { k: CtaK; at: number; t?: string; b?: string }
export const CTA: Record<CtaK, { t: string; b: string }> = {
  kp: { t: 'Узнайте цену вашего сайта за 2 минуты. Контакты не просим, это анонимно.', b: 'Посчитать мой сайт' },
  msg: { t: 'Опишите задачу парой фраз — Сергей Веснин сам предложит решение. Мы не собираем контакты, у нас нет рассылок.', b: '' },
  ai: { t: 'Есть вопросы? Онлайн-консультант ответит сразу. Контакты не просим.', b: 'Спросить консультанта' },
};

// Автор (страница /blog/author/sergei-vesnin, Schema.org Person). links — профили (sameAs).
export const AUTHOR = { slug: 'sergei-vesnin', name: 'Сергей Веснин', en: 'Sergei Vesnin', role: 'Основатель веб-студии Reconcept, разработчик', photo: '/blog/sergei-vesnin.jpg', ill: 'author',
  bio: ['С 2010 года делаю сайты, мобильные приложения, Telegram-ботов и рекламу для бизнеса. Работаю с клиентами по всему миру, среди них Эластур, E-Timing и KPMI. С двумя клиентами по Яндекс Директу работаю уже 5 лет.',
    'С 2010 года написал в блоге Reconcept больше 600 статей о разработке, веб-дизайне, маркетинге и UX. Сейчас пишу только о том, что сделал сам: от идеи и архитектуры до публикации в App Store, с ошибками и цифрами.'],
  links: [['LinkedIn', 'https://www.linkedin.com/in/vesninsergey/'], ['GitHub', 'https://github.com/vesnins'], ['Telegram', 'https://t.me/vesnin']] as [string, string][] };
export const authorUrl = `/blog/author/${AUTHOR.slug}`;

export const bySlug = Object.fromEntries(POSTS.map((p) => [p.slug, p]));
export const ruDate = (d: string) => d.split('-').reverse().join('.');
export const forSvc = (s: string, n = 3) => POSTS.filter((p) => p.svc?.includes(s)).slice(0, n);
export const pinned = (n = 4) => POSTS.filter((p) => p.pin).slice(0, n);
