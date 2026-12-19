import { INDEX } from '../lib/site';
export const GET = () => new Response(
  INDEX ? 'User-agent: *\nAllow: /\nClean-param: trk&yprqee&rwg_token&gsas&ahbb&chat&page&option&format\nClean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&fbclid&_openstat&from\n\nSitemap: https://reconcept.ru/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n',
);
