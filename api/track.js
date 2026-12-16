// 홈페이지 방문 기록(공개). 개인정보(IP 등)는 저장하지 않고 숫자 집계용 정보만 남김
const { db, ensureTables } = require('./_lib');

let ready = false;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;
const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-TW', 'vi', 'th', 'es', 'hy'];

function refGroup(r, self) {
  if (!r) return '직접 방문';
  let h = '';
  try { h = new URL(r).hostname.toLowerCase(); } catch (e) { return '기타'; }
  if (!h || h.endsWith(self) || h.endsWith('joo92.com')) return null;
  if (/instagram|ig\.me/.test(h)) return '인스타그램';
  if (/naver/.test(h)) return '네이버';
  if (/google/.test(h)) return '구글';
  if (/daum|kakao/.test(h)) return '카카오/다음';
  if (/facebook|fb\.|messenger/.test(h)) return '페이스북';
  if (/youtube|youtu\.be/.test(h)) return '유튜브';
  if (/tiktok/.test(h)) return '틱톡';
  if (/bing/.test(h)) return '빙';
  if (/line\.me|line\.naver/.test(h)) return '라인';
  if (/threads/.test(h)) return '스레드';
  if (/x\.com|twitter|t\.co/.test(h)) return 'X(트위터)';
  return h.replace(/^www\./, '').slice(0, 60);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 204; return res.end(); }
  try {
    const ua = String(req.headers['user-agent'] || '');
    if (!ua || BOT.test(ua)) { res.statusCode = 204; return res.end(); }
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    if (!b || typeof b !== 'object') b = {};
    let path = String(b.p || '/').split('?')[0].split('#')[0].slice(0, 120) || '/';
    if (!path.startsWith('/') || path.startsWith('/admin') || path.startsWith('/api')) { res.statusCode = 204; return res.end(); }
    path = path.replace(/\.html$/, '').replace(/\/index$/, '/');
    const lang = LANGS.indexOf(String(b.l || '')) >= 0 ? String(b.l) : 'ko';
    const host = String(req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
    const ref = refGroup(String(b.r || '').slice(0, 300), host);
    let prev = null;
    if (ref === null) { try { const u = new URL(String(b.r)); prev = (u.pathname || '/').replace(/\.html$/, '').replace(/\/index$/, '/').slice(0, 120); if (prev.startsWith('/admin') || prev === path) prev = null; } catch (e) {} }
    const country = String(req.headers['x-vercel-ip-country'] || '').slice(0, 2).toUpperCase() || null;
    const mobile = /mobile|android|iphone|ipad/i.test(ua);
    if (!ready) { await ensureTables(); ready = true; }
    const q = await db();
    await q(`INSERT INTO pageviews(path, lang, ref, country, mobile, uniq, prev) VALUES($1,$2,$3,$4,$5,$6,$7)`, [path, lang, ref, country, mobile, !!b.u, prev]);
  } catch (e) { /* 방문 기록 실패는 무시 */ }
  res.statusCode = 204; res.end();
};
