// Production-сервер: статика с готовым сжатием br/gzip и заголовками безопасности.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chat } from './chat.mjs';
import { kp } from './kp.mjs';
import { GONE } from './gone.mjs';

const ROOT = fileURLToPath(new URL('./dist/', import.meta.url));
const PORT = Number(process.env.PORT || 4321);
const SITE = 'https://reconcept.ru';
process.on('unhandledRejection', (e) => console.error(e)); // ошибка в одном запросе не роняет сервер
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.avif': 'image/avif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://mc.yandex.ru https://mc.yandex.com https://yastatic.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://mc.yandex.ru https://mc.yandex.com",
  "font-src 'self'",
  "connect-src 'self' https://mc.yandex.ru https://mc.yandex.com wss://mc.yandex.ru",
  "frame-src https://mc.yandex.ru https://mc.yandex.com https://kinescope.io https://*.kinescope.io",
  "frame-ancestors 'self' https://metrika.yandex.ru https://metrica.yandex.com https://*.webvisor.com https://webvisor.com",
  "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join('; ');

const SECURITY = {
  'Content-Security-Policy': CSP,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// 301 со старых адресов Tilda (K11) и склейка дублей блога (SEO2)
const REDIRECTS = new Map([
  ['/services/naming', '/services/brand-identity-design'],
  ['/blog/kak-v-2025-m-sdelat-prodayushij-lending-kotoryj-horosh-v-seo', '/blog/seo-dlya-lendinga'],
  ['/blog/cto-takoe-taksonomia-sajta', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/kak-sozdat-seo-klaster-za-10-minut', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/seo-na-osnove-temy', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/prodvizhenie-sajtov-tematicheskim-avtoritetom', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/kak-prodvinut-sajt-v-yandeks-i-google-tematicheskim-avtoritetom', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/21-dlya-kakoj-otrasli-ne-podkhodyat-lendingi', '/blog/10-mifov-o-lendingah-kotorym-ne-stoit-verit'],
  ['/blog/obshie-cherty-horoshih-internet-magazinov', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/shest-problem-onlajn-torgovli', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/31-prostaa-idea-kontenta-dla-koucej', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  // SEO3 этап 2: внешние ссылки на удалённые адреса (утверждено владельцем 11.12.2026)
  ['/blog/statisticheska-dropshippinga', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/srednyaya-stoimost-zakaza-aov-v-ecommerce', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/cto-podkast-daet-biznesu', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/chem-zamenit-voronku-prodazh', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/kak-povysit-seo-rejting-klyuchevyh-stranic', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/blog/kakie-kompanii-lidiruyut-v-oblasti-iskusstvennogo-intellekta', '/services/custom-software'],
  ['/blog/40-lucsih-primerov-stranicy-404-osibki', '/blog'],
  ['/blog/kak-ispol-zovat-pravilo-tretej-v-veb-dizajne', '/services/development'],
  ['/blog/3-sposoba-pisat-poleznye-instrukcii-i-privlec-na-sajt-mnogo-klientov', '/blog/statejnoe-prodvizenie-sajtov-voz-mem-vas-sajt-na-seo-prodvizenie'],
  ['/blog/43-5-ili-5-tysyach-posetitelej-na-vashem-sajte-v-den-reshajte', '/blog/statejnoe-prodvizenie-sajtov-voz-mem-vas-sajt-na-seo-prodvizenie'],
  ['/blog/perestante-boatsya-kritikov-tvorite', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/ne-prenebregajte-prodvizeniem-v-profil-nyh-soobsestvah', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/seo-model-rancho-optimiziruj-sajt-pod-ii-poisk', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/blog/ii-poisk-voruet-vash-trafik-no-vam-ne-o-chem-bespokoitsya', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/services/sozdayom_bystrye_internet_magaziny', '/services/e-commerce-website-development'],
  ['/services/obespechivaem_kontent_marketing', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/portfolio/dizayn-veloformy-Tur-de-Kamyshin-24', '/services/brand-identity-design'],
  ['/kp', '/kp/new'], ['/services2', '/services'], ['/sitemap-index.xml', '/sitemap.xml'], ['/sitemap-0.xml', '/sitemap.xml'],
  ...['/portfolio', '/azalia-illustrator', '/video', '/alias'].map((p) => [p, '/']),
  ...['website-development-elastur', 'website-development-sport-innovaciya', 'online-platform-development-etiming', 'website-design-development-enli', 'website-development-prinnnt', 'landing-page-development-shomburg', 'landing-page-development-qruto', 'landing-page-development-agava', 'e-commerce-website-development-artur-valiahmetov'].map((s) => [`/portfolio/${s}`, '/']),
  // SEO3 №18: молодой сайт и бюджет SEO → статья о сроках SEO (утверждено 14.12.2026)
  ...['trevoga-molodye-sajty-umirayut-v-yandekse', 'u-vas-molodoj-sajt-i-na-nem-net-posetitelej-cto-delat', 'uvelichivajte-byudzhet-na-seo'].map((s) => [`/blog/${s}`, '/blog/skolko-vremeni-zanimatsya-seo-chtoby-uvidet-rezultaty']),
  // SEO3 №17: дизайн, карточка, поиск, оплата магазина → статья о редизайне магазина (14.12.2026)
  ...['pervye-vpechatleniya-ot-vashego-internet-magazina-kriticheski-vazhny', 'kak-sdelat-fil-try-v-internet-magazine-ctoby-polucit-nizkocastotnyj-trafik-i-ne-navredit-seo', 'kak-sproektirovat-pravil-nyj-interfejs-oplaty', 'kak-sdelat-stranicu-nicego-ne-najdeno-v-internet-magazine', 'sdelajte-vyigryshnymi-stranicy-tovarov', 'kakie-elementy-stranicy-tovara-prodayut-infografika', 'utrojte-konversiyu-vashego-internet-magazina', 'pyat-sposobov-uluchshit-internet-magazin-s-pomoshyu-video', 'kak-fotografiej-peredat-razmer-tovara-internet-magazina', 'uluchshaj-opisaniya-tovarov-v-internet-magazine'].map((s) => [`/blog/${s}`, '/blog/chetyre-sposoba-prokachat-dizajn-internet-magazina']),
  // SEO3 №13: блог компании → статья о корпоративном блоге (утверждено 16.12.2026)
  ...['47-zachem-i-kak-vesti-korporativnyj-blog', 'o-chem-pisat-v-korporativnom-bloge', 'biznes-blog-plusy-bloga-dlya-biznesa-i-marketinga', '68-peretryahivayte-korporativny-blog-raz-v-mesyac', 'zachem-vashemu-biznesu-blog-strategiya', '6-idej-cto-delat-kogda-net-novyh-tem-dla-publikacij-v-blog', 'kak-napisat-uspesnyj-post-v-bloge-za-10-sagov'].map((s) => [`/blog/${s}`, '/blog/kak-pisat-korporativnyj-blog-chtoby-on-stal-populyarnym']),
  // SEO3 №9: редизайн и перенос сайта → статья о редизайне корпоративного сайта (утверждено 16.12.2026)
  ...['redizajn-sajta-instrukciya-kak-uluchshit-sajt-a-ne-polomat-ego', 'kak-ponyat-chto-sajt-pora-peredelat', 'peredelyivat-sajt-chto-opyat', 'uznajte-kak-ispolzovat-redizajn-sajta-na-sto-procentov', 'procitajte-eti-3-korotkih-soveta-esli-zadumali-obnovit-sajt', 'kak-perenesti-sajt-bez-userba-dla-seo', 'kak-napisat-brif-na-dizajn-redizajn', 'uznajte-kak-dizajn-sajta-vliyaet-na-seo'].map((s) => [`/blog/${s}`, '/blog/tri-vida-redizajna-sajta']),
  // SEO3 №19: выбор CMS → на чём делать магазин (утверждено 16.12.2026)
  ...['kak-vyibrat-dvizhok-cms-dlya-sajta', '58-kak-zakazchiki-vybirayut-cms-dlya-sajta', '8-lucsih-cms-kak-s-etim-delom-na-zapade'].map((s) => [`/blog/${s}`, '/blog/na-chyom-delat-internet-magazin']),
  // SEO3 №10: доверие, социальные доказательства → статья о доверии к сайту (утверждено 16.12.2026)
  ...['9-sposobov-dlya-novogo-internet-magazina-zavoevat-doverie-pokupatelej-poka-u-vas-eshyo-nikto-nichego-ne-kupil', 'socialnye-dokazatelstva-v-internet-magazine', 'kak-prodayut-socialnye-dokazatelstva-otkroveniya-internet-marketologa', 'podborka-luchshih-primerov-socialnyh-dokazatelstv-dlya-vashego-sajta'].map((s) => [`/blog/${s}`, '/blog/zavoevat_doverie_i_uvelichit_prodazhi_metod_kotoryj_ne_ispolzuyut_90_vashikh_konkurentov']),
  // SEO3 №11: сайты 5-го поколения, сайт для лидогенерации → статья о сайте для лидогенерации (утверждено 16.12.2026)
  ...['pochemu-sajt-5-go-pokoleniya-luchshe-korporativnogo-sajta-s-blogom', 'sajt-5-go-pokoleniya-pochemu-nuzhna-glubokaya-integracziya-bloga-v-sajt', 'test-podojdyot-li-vam-sajt-pyatogo-pokoleniya', 'kak-sdelat-sajt-dlya-lidogeneracii', 'sajtyi-5-go-pokoleniya-poluchayut-na-30-procentov-bolshe-poiskovogo-trafika-posle-zapuska-novogo-algoritma-yandeksa'].map((s) => [`/blog/${s}`, '/blog/64-sajty-5-go-pokoleniya']),
  // SEO3 №24: сайт не продаёт → статья «Почему сайт не продаёт» (утверждено 16.12.2026)
  ...['pochemu-tolko-20-sajtov-delayut-prodazhi-i-kak-popast-v-etu-statistiku', 'pochemu-vash-sajt-s-preimushhestvami-i-opisaniem-produkta-ne-prodayot'].map((s) => [`/blog/${s}`, '/blog/pochemu-moj-sajt-ne-prodayot']),
  // SEO3 №22: советы по лендингам → статья о конверсии лендинга (утверждено 16.12.2026)
  ...['10-fisek-lendinga-kotorye-povysaut-konversiu', '7-osibok-lendinga-kotorye-vredat-lidogeneracii', '5-neobhodimyh-elementov-prodausego-lendinga', '17-kluchevyh-elementov-kotorye-nuzhno-vkluchit-na-prodayuschuyu-stranicu-chtoby-uvelichit-konversiyu'].map((s) => [`/blog/${s}`, '/blog/10-sovetov-kak-uvelicit-konversiu-lendinga']),
  // SEO3 №14: принципы убеждения → статья о психологии продаж на сайте (утверждено 16.12.2026)
  ['/blog/ispol-zujte-eti-6-principov-ubezdenia-ctoby-prodavat-bol-se', '/blog/4-mosnyh-psihologiceskih-faktora-ispolzuya-kotorye-vy-budete-prodavat-v-internete-bolshe'],
  // SEO3 №25: сайт про людей → статья о корпоративном сайте (утверждено 16.12.2026)
  ['/blog/sdelajte-sajt-pro-ludej-vmesto-skucno-korporativnogo', '/blog/kakim-dolzen-byt-korporativnyj-sajt-sajt-kompanii'],
  // SEO4: остальные адреса старого блога → статья или услуга по той же теме (утверждено 11.12.2026)
  ...['20-prodvizhenie-sajta-kakie-sposoby-raskrutki-vygodny-v-perspektive', '5-pricin-fiasko-vasego-seo', '5-sovetov-po-seo-kotorye-vam-tocno-pomogut-v-2022-m', '52-pouchitelnaya-istoriya-pro-to-kak-devushka-raskrutila-sajt-ne-zaplativ-ni-kopejki', '72-razvitie-sajta-chto-ot-vashego-sajta-zhdut-yandeks-i-google', 'alternativnye-seo-metody-takie-sposoby-prodvizheniya-sajta-ty-eshchyo-ne-ispolzoval', 'bez-marketinga-vash-sajt-ne-vzletit', 'bez-reklamy-vas-effektnyj-sajt-nikto-ne-uvidit-i-on-ne-srabotaet', 'chek-list-po-seo-dlya-google', 'chto-delat-posle-zapuska-novogo-sayta', 'chto-takoe-seo-reyting-kakie-6-faktorov-opredelayut-vash-seo-reyting', 'delaem-sajt-dlya-seo', 'fundamentalnoe-seo-prodvizhenie', 'gde-vzyat-pervyh-posetitelej-i-klientov', 'kak-nanyat-seo-specialista', 'kak-poluchit-seo-trafik-ne-prodvigaya-sajt', 'kak-prodvigat-sajt-esli-poiskoviki-zabiraut-ves-trafik-sebe', 'kak-prodvigat-sajt-pod-ii-vydachu-otvechaet-google', 'kak-sdelat-tak-chtoby-klienty-nahodili-vas-sami', 'kak-sozdavat-stranicy-sajta-kotorye-citiruyut-poiskoviki-s-generativnym-ii', 'kak-uvelicit-organiceskij-rost-bolee-cem-na-400-issledovania-seo-specialista-nextiva', 'pochemu-sajtyi-uslug-tak-trudno-prodvigat-v-internete', 'poiskovaa-vydaca-google-szimaetsa-pocemu-eto-dolzno-volnovat-seo-optimizatorov', 'prisutstvie-v-poiskovikah-cto-eto-takoe-i-zacem-ono-biznesu', 'prodvizhenie-sajta', 'pyat-besplatnyh-kanalov-trafika', 'seo-kak-prodvigat-sajt-v-2018-2019', 'seo-ne-umerlo-ono-prosto-razvivaetsya', 'uznajte-pochemu-vasha-kompaniya-ne-vyzhivet-bez-seo', 'vosem-sposobov-prodvizheniya-biznesa-v-internete', 'zachem-vashemu-seo-nuzhna-cel'].map((s) => [`/blog/${s}`, '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m']),
  ...['18-lucsih-sovetov-po-seo-dla-blogov-2022', '79-blog-kompetentsii', 'blog-eto-seo-platforma', 'blog-kompetenczii-prodvigaet-sajt-v-poiskovikax', 'hotite-mnogo-poiskovogo-trafika-publikujte-dlinnye-stati', 'idealnoe-kolichestvo-slov-dlya-seo', 'kak-myi-nachali-pisat-blog-journalreconcept-i-chto-eto-dalo', 'kak-uvelicit-posesaemost-bloga-v-3-raza', 'kak-ya-prodayu-uslugi-veb-studii-s-pomoshhyu-bloga', 'kakoy-dliny-dolzhen-byt-post-v-bloge', 'nemedlennyj-rezul-tat-ot-prodvizenia-sajta-stat-ami', 'obnovlenie-publikacij-posagovaa-strategia-po-opytu-obnovlenia-50-postov', 'osnovnye-pravila-seo-kopirajtinga', 'pered-zapuskom-sajta-podumajte-kto-budet-pisat-stat-i-dla-sajta', 'pochemu-posty-dlya-bloga-nuzhno-pisat-bez-chata-gpt', 'polnoe-rukovodstvo-po-optimizacii-kontenta-v-2021-m-godu', 'prodvizenie-sajta-kak-prodvinut-sajt-stat-ami', 'prostye-sposoby-uvelichit-kolichestvo-stranic-v-bloge-v-dva-raza', 'statejnoe-prodvizhenie-uskoryaet-nabor-trafika-sajta-v-dva-raza', 'v-chyom-avtory-lyudi-luchshe-chem-iskusstvennyj-intellekt-v-chyom-huzhe', 'yavlyaetsya-li-kontent-korolyom-sovremennogo-seo'].map((s) => [`/blog/${s}`, '/blog/statejnoe-prodvizenie-sajtov-voz-mem-vas-sajt-na-seo-prodvizenie']),
  ...['20-primerov-vechnozelenogo-kontenta-dlya-bloga', '5-cudovisnyh-osibok-kontent-marketinga-kotorye-my-sejcas-s-vami-ispravim', '6-luchshih-strategij-vhodyashego-marketinga-dlya-vashego-biznesa', 'atomizaciya-kontenta-taktika-prodvizheniya', 'chto-takoe-voronka-kontent-marketinga', 'cto-takoe-brendirovannyj-kontent', 'intellektualnoe-liderstvo-v-b2b-prodayot-na-70-procentov-bolshe', 'kak-izmenilsa-b2b-kontent-marketing-k-2022-mu-godu-i-cto-budet-dal-se-issledovanie', 'kak-ne-prevratit-kontent-marketing-v-ug', 'kak-pisat-b2b-istorii-blokbastery-kotorye-prodaut', 'kak-zarabotat-na-kontent-marketinge-malomu-biznesu-i-ne-nadorvatsya', 'kak-zazhech-svoj-b2b-kontent', 'kakie-6-metrik-kontent-marketing-dejstvitel-no-nuzno-otslezivat', 'kakoj-kontent-na-vasem-sajta-budet-privlekat-neorganiceskij-trafik', 'kontent-marketing-ne-druzit-s-kommerceskimi-zaprosami', 'pochemu-kontent-marketing-eto-edinstvennyj-ostavshijsya-u-vas-marketing', 'samiy-prostoy-sposob-nahodit-idei-kontenta', 'zachem-vashej-kompanii-sozdavat-cifrovoj-kontent'].map((s) => [`/blog/${s}`, '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu']),
  ...['ispolzujte-psihologiyu-dlya-opisanij-tovarov', 'kak-obognat-konkurentov-kogda-u-vas-internet-magazin', 'kak-predzakazy-uvelichivayut-vashu-pribyl', 'kak-uderzhat-klientov-na-svoyom-internet-magazine', 'kak-ustanavlivat-ceny-v-internet-magazine', 'kak-vernut-klientov-v-internet-magazin-za-pokupkoy', 'kak-zapustit-internet-magazin-esli-u-vas-remeslennyj-biznes', 'pocemu-internet-magazin-bez-cen-eto-dno', 'programma-loyalnosti-dlya-internet-magazina-odezhdy', 'split-testirovanie-cen-internet-magazina', 'zapustite-mahovik-dlya-vashego-internet-magazina'].map((s) => [`/blog/${s}`, '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi']),
  ...['23-tsena-sajta-ili-skolko-stoit-sajt', '38-zavisit-li-tsena-sajta-ot-otrasli-biznesa-zakazchika', '41-glavnyj-strakh-klienta-pri-zakaze-sajta', '75-skolko-budet-stoit-vot-takoj-sajt', 'chestnaya-cena-za-razrabotku-sajta', 'kakie-voprosy-my-zadaem-klientu-prezde-cem-ozvucit-cenu-sajta', 'kakoj-u-vas-byudzhet', 'pochemu-deshyovye-sajty-v-itoge-samye-dorogie', 'razumno-li-sravnivat-tol-ko-ceny-pri-vybore-veb-studii', 'skolko-stoit-sajt', 'skolko-vlozit-v-sajt-esli-vy-nacinaete-novyj-biznes'].map((s) => [`/blog/${s}`, '/blog/skolko-stoit-sozdat-sajt']),
  ...['12-sozdanie-sajtov-ne-tsel-a-sredstvo', '49-chem-biznesu-pomozhet-pravilnyj-sajt', '54-kakoj-sajt-vam-nuzhno-sdelat', '83-komu-tochno-ne-nuzhen-sajt-tem-bolee-dorogoj', 'kak-uznat-stanet-li-sajt-instrumentom-dla-vasego-biznesa', 'ne-zabyivajte-zachem-sozdayut-sajtyi', 'stoit-li-nebolshim-firmam-v-sfere-uslug-sozdavat-sajt-i-blog', 'zachem-vam-sajt'].map((s) => [`/blog/${s}`, '/blog/rol-sajta-dla-kompanii-v-2021-godu']),
  ...['autsorsing-prodvizheniya-sajta-seo-stranicami', 'kachestvennye-seo-stranicy', 'kak-prodvinut-sajt-v-top-yandex-i-google-seo-stranicami', 'kak-sozdat-seo-stranicu-kommercheskogo-sajta', 'kak-uvelicit-posesaemost-sajta-v-15-raz-s-pomos-u-regional-nyh-poddomenov', 'kakie-byvaut-posadocnye-stranicy', 'speczializirujte-sajt-esli-xotite-klientov-iz-interneta', 'uvelichte-konversiyu-sajta-s-pomoshyu-dinamicheskogo-kontenta'].map((s) => [`/blog/${s}`, '/blog/zachem-vam-mnogo-lendingov']),
  ...['3-tipa-osnovnyh-stranic-i-kak-oni-pomogaut-sajtu-ranzirovat-sa', 'kak-ispol-zovat-vnutrennuu-perelinkovku-dla-ulucsenia-seo-vasego-sajta', 'kak-organizovat-kontent-na-sajte', 'pravilno-razmeshajte-vnutrennie-ssylki'].map((s) => [`/blog/${s}`, '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo']),
  ...['9-sovetov-kak-vzorvat-seo-klyuchevymi-slovami-s-dlinnym-hvostom', 'chto-takoe-intent-seo-zaprosa-i-kak-ego-ispolzovat', 'kak-pravil-no-ispol-zovat-semanticeskoe-yadro-i-ulucsit-povedenceskie-faktory', 'klucevye-zaprosy-s-dlinnym-hvostom-cto-eto-takoe-i-kak-ih-ispol-zovat', 'poiskovaya-vydacha-podskazhet-kakoj-kontent-sozdavat'].map((s) => [`/blog/${s}`, '/blog/podbor-poiskovyh-zaprosov']),
  ...['google-search-console-chto-eto-takoe-rukovodstvo', 'pochemu-google-ne-indeksiruet-sajt', 'podklyuchite-sajt-na-tilda-k-google-search-console-i-yandex-webmaster-i-zagruzite-karty-sajta', 'sprosite-seo-specialista-pochemu-google-ne-indeksiruet-moi-stranicy'].map((s) => [`/blog/${s}`, '/blog/pocemu-google-ne-indeksiruet-nekotorye-stranicy-moego-sajta']),
  ...['poiskovaya-seo-optimizaciya-kak-zanyat-pervoe-mesto-v-google', 'seo-kommercheskih-sajtov-v-yandex-and-google', 'pocemu-sajtyi-uslug-tak-trudno-prodvigat-v-internete'].map((s) => [`/blog/${s}`, '/blog/poiskovaya-optimizaciya-sajta-seo']),
  ...['absolyutnyij-rebrending', 'ispol-zujte-16-preimusestv-brendinga-i-kobrendinga', 'kak-pridumat-brendu-solidnoe-nazvanie-i-zacem-eto-nuzno', 'kak-vybrat-nazvanie-dlya-vashego-internet-magazina'].map((s) => [`/blog/${s}`, '/services/brand-identity-design']),
  ...['29-prodvizhenie-internet-magazina-kontekstnoj-reklamoj', 'dozdalis-andeks-vykatil-oplatu-za-dostizenia-celej', 'kak-nastroit-reklamnuu-kampaniu-v-andeks-direkt-cerez-master-kampanij', 'preimusestva-platnogo-trafika-o-kotorom-ne-govorat'].map((s) => [`/blog/${s}`, '/services/paid-search']),
  ...['chem-smeta-time-i-material-vyigodna-zakazchiku', 'kak-na-praktike-vyiglyadit-rabota-po-smete-time-and-material', 'kak-za-600-sekund-poluchit-smetu-na-sajt', 'smeta-time-i-material-oplata-za-vremya-potrachennoe-na-sajt'].map((s) => [`/blog/${s}`, '/blog/42-smeta-na-razrabotku-korporativnogo-sajta']),
  ...['17-sajty-prodayushchie-ssylki-budut-ponizheny-v-rezultatakh-poiska-ags-i-im-annuliruyut-tits', '56-fotosklad-ru-luchshe-tratit-dengi-na-razvitie-sajta-a-ne-na-bespoleznye-pokupnye-ssylki', 'baden-baden-protiv-seo-izvrashhenczev', 'uznajte-pochemu-vredno-prodvigat-sajt-ssylkami'].map((s) => [`/blog/${s}`, '/blog/chto-takoe-chyornoe-i-beloe-seo']),
  ...['besplatnyj-ii-lid-magnit-s-konversiej-28-procentov', 'cto-takoe-dialogovyj-lending-i-kak-ego-sozdat', 'kak-pravilno-ustanovit-na-sajt-onlajn-konsultanta'].map((s) => [`/blog/${s}`, '/blog/ai-consultant']),
  ...['avtomatizaciya-rabochih-processov-optimiziruet-vash-biznes', 'didzhitalizacziya-biznes-proczessov', 'my-razrabotali-interfejs-startapa-keyhabits-i-on-popal-v-20-pilotnyh-proektov-banka-vtb-iz-700-pretendentov'].map((s) => [`/blog/${s}`, '/services/custom-software']),
  ...['kak-proverit-novyj-domen-na-devstvennost-ili-kak-ne-kupit-domen-pod-sankciami', 'kak-vybrat-domen-dla-internet-magazina-otvecaet-google'].map((s) => [`/blog/${s}`, '/blog/pr-proval-na-reg-ru-ukrali-domeny']),
  ...['25-kak-vam-sdelayut-sajt-v-zavisimosti-ot-vozrasta-i-opyta-web-studii', 'kogda-vnutrennyaya-komanda-digital-razrabotki-vyigodnee-veb-studii-na-autsorsinge'].map((s) => [`/blog/${s}`, '/blog/65-skolko-lyudej-nuzhno-chtoby-sdelat-sajt']),
  ...['80-khosting-dlya-sajta', 'zhiznennyij-czikl-sajta'].map((s) => [`/blog/${s}`, '/blog/51-obsluzhivanie-sajta-kak-ne-poteryat-sajt']),
  ...['kak-prodvinut-lending-ili-seo-dlya-odnostranicnogo-sajta'].map((s) => [`/blog/${s}`, '/blog/seo-dlya-lendinga']),
  ...['primery-togo-kak-illustracii-delaut-sajty-zapominausimisa'].map((s) => [`/blog/${s}`, '/services/illustration']),
  ...['kak-zapustit-servis-i-pobedit'].map((s) => [`/blog/${s}`, '/blog/chto-takoe-sajt-servis']),
  ...['kak-myi-mozhem-sdelat-vam-sajt'].map((s) => [`/blog/${s}`, '/services/development']),
  ...['zapustite-seo-dlya-svoej-b2b-kompanii-v-5-shagov'].map((s) => [`/blog/${s}`, '/blog/seo-dlya-proizvodstvennoj-b2b-kompanii']),
]);
const redirectTo = (p) => REDIRECTS.get(p) ?? (p.startsWith('/tpost/') ? '/' : null);

async function file(p) {
  try { const s = await stat(p); return s.isFile() ? s : null; } catch { return null; }
}

// Отдача файла: при обрыве загрузки файл закрывается, ошибка чтения не роняет сервер
const sendFile = (p, res) => pipeline(createReadStream(p), res, () => {});

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return false; }
  if (path.includes('\0') || /^\/kp\/view(\.html)?$/i.test(path)) return false; // шаблон КП отдаёт только kp.mjs
  const rel = normalize(path).replace(/^(\.\.[/\\])+/, '');
  const cands = rel.endsWith('/') ? [join(rel, 'index.html')] : [rel, rel + '.html'];
  for (const c of cands) {
    const abs = join(ROOT, c);
    if (!abs.startsWith(ROOT)) return false;
    const st = await file(abs);
    if (!st) continue;
    const ext = extname(abs);
    const type = TYPES[ext] || 'application/octet-stream';
    const kpx = c.startsWith('/kp/') ? { 'X-Robots-Tag': 'noindex, nofollow' } : {};
    const immutable = c.startsWith('/_astro/') || c.startsWith('/fonts/');
    const headers = {
      ...SECURITY, ...kpx, 'Content-Type': type, Vary: 'Accept-Encoding',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400',
    };
    const ae = String(req.headers['accept-encoding'] || '');
    let send = abs, size = st.size;
    for (const [enc, suf] of [['br', '.br'], ['gzip', '.gz']]) {
      if (!ae.includes(enc)) continue;
      const z = await file(abs + suf);
      if (z) { send = abs + suf; size = z.size; headers['Content-Encoding'] = enc; break; }
    }
    headers['Content-Length'] = size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end(), true;
    sendFile(send, res);
    return true;
  }
  return false;
}

async function notFound(res, code = 404) {
  const p = join(ROOT, '404.html');
  res.writeHead(code, { ...SECURITY, 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store', ...(code === 410 && { 'X-Robots-Tag': 'noindex' }) });
  if (await file(p)) sendFile(p, res); else res.end('Not found');
}

http.createServer(async (req, res) => {
  try {
    // Без www и без хвостового слэша
    const url = new URL('http://x/' + req.url.replace(/^[/\\]+/, '')); // без //host и абсолютных адресов — редирект только внутри сайта
    const host = String(req.headers.host || '');
    if (host.startsWith('www.')) { res.writeHead(301, { Location: `${SITE}${url.pathname}${url.search}` }); return res.end(); }
    if (url.pathname.startsWith('/api/chat/')) return await chat(req, res, url);
    if (url.pathname.startsWith('/api/kp/') || /^\/kp\/[\w-]{32}$/.test(url.pathname)) return await kp(req, res, url, { SECURITY, ROOT, notFound });
    // Метки (utm, yclid) при всех редиректах сохраняются: + url.search
    if (url.pathname.endsWith('.html')) { res.writeHead(301, { Location: (url.pathname.replace(/(index)?\.html$/, '') || '/') + url.search }); return res.end(); }
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      res.writeHead(301, { Location: url.pathname.replace(/\/+$/, '') + url.search }); return res.end();
    }
    if (url.pathname === '/index') { res.writeHead(301, { Location: '/' + url.search }); return res.end(); }
    const to = redirectTo(url.pathname);
    if (to) { res.writeHead(301, { Location: to + url.search }); return res.end(); }
    if (url.pathname === '/kp/chat') { url.searchParams.set('chat', 'kp'); res.writeHead(302, { Location: '/' + url.search }); return res.end(); } // короткая ссылка на чат с КП (реклама)
    if (await serveStatic(req, res, url)) return;
    return notFound(res, GONE.has(url.pathname) ? 410 : 404);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500, { 'Cache-Control': 'no-store' }); res.end();
  }
}).listen(PORT, HOST, () => console.log(`reconcept.ru listening on ${HOST}:${PORT}`));
