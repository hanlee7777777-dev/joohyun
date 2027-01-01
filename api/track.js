// 홈페이지 방문 기록(공개). 개인정보(IP 등)는 저장하지 않고 숫자 집계용 정보만 남김
const { isAuthed, db, ensureTables, popNow, packOff, sideOf } = require('./_lib');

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
  if (req.method === 'GET' && /[?&]cfg=1/.test(req.url || '')) {
    // 홈페이지 설정(공개): 홈 팝업과 온라인 강의 신청 버튼 표시 여부만 알려줌
    let pop = 'web', cls = false, disc = 0, discE = 0, oc = null; // E = 외국어 화면(영어 음성 포함 강의)
    try {
      if (!ready) { await ensureTables(); ready = true; }
      const q = await db(), one = async k => { const r = await q(`SELECT value FROM settings WHERE key=$1`, [k]); return JSON.parse(r[0] ? r[0].value : '{}') || {}; };
      const c = await one('site_cfg'); cls = c.cls === true; pop = popNow(c);
      if (cls || pop === 'class') { // 온라인 수강 카드·팝업에 쓰는 숫자: 편수·기간·할인율
        const v = await one('course'), x = packOff(v), xE = packOff(sideOf(v, true)); if (cls) { disc = x; discE = xE; }
        oc = { n: Array.isArray(v.lessons) && v.lessons.length ? v.lessons.length : 5, d: Number(v.days) || 90, x, xE };
      }
    } catch (e) {}
    let adm = false; try { adm = !!req.headers.cookie && await isAuthed(req) === true; } catch (e) {} // 지금 관리자로 로그인한 상태인지 (PC 화면의 온라인 수강 버튼)
    res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(Object.assign({ webPop: pop === 'web', pop, cls, disc, discE, oc }, adm ? { adm: true } : {})));
  }
  if (req.method !== 'POST') { res.statusCode = 204; return res.end(); }
  try {
    const ua = String(req.headers['user-agent'] || '');
    if (!ua || BOT.test(ua)) { res.statusCode = 204; return res.end(); }
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    if (!b || typeof b !== 'object') b = {};
    const idv = v => /^[a-z0-9]{6,24}$/.test(String(v || '')) ? String(v) : null;
    if (b.t === 'dur') {
      const vid = idv(b.vid), ms = Math.max(0, Math.min(3600000, parseInt(b.ms, 10) || 0));
      if (vid && ms) { if (!ready) { await ensureTables(); ready = true; } const q = await db(); await q(`UPDATE pageviews SET dur_ms = GREATEST(COALESCE(dur_ms,0), $2) WHERE vid = $1 AND ts > now() - interval '1 day'`, [vid, ms]); }
      res.statusCode = 204; return res.end();
    }
    if (b.t === 'click') {
      const KINDS = ['kakao', 'line', 'tel', 'sms', 'dm', 'insta', 'place', 'blog', 'form_kakao', 'form_line', 'form_sms'];
      const kind = KINDS.indexOf(String(b.k)) >= 0 ? String(b.k) : null;
      let cp = String(b.p || '/').split('?')[0].slice(0, 120).replace(/\.html$/, '').replace(/\/index$/, '/');
      if (kind && cp.startsWith('/') && !cp.startsWith('/admin')) { if (!ready) { await ensureTables(); ready = true; } const q = await db(); await q(`INSERT INTO page_clicks(path, kind, lang, sid) VALUES($1,$2,$3,$4)`, [cp, kind, LANGS.indexOf(String(b.l || '')) >= 0 ? String(b.l) : 'ko', idv(b.sid)]); }
      res.statusCode = 204; return res.end();
    }
    if (b.t === 'bye') { // 화면을 닫거나 다른 앱으로 감. 그새 다른 페이지로 옮겼으면(vid가 다름) 그대로 둠
      const vid = idv(b.vid); if (idv(b.sid) && vid) { if (!ready) { await ensureTables(); ready = true; } const q = await db(); await q(`UPDATE live_now SET left_at=now() WHERE sid=$1 AND vid=$2`, [idv(b.sid), vid]); }
      res.statusCode = 204; return res.end();
    }
    let path = String(b.p || '/').split('?')[0].split('#')[0].slice(0, 120) || '/';
    if (!path.startsWith('/') || path.startsWith('/admin') || path.startsWith('/api')) { res.statusCode = 204; return res.end(); }
    path = path.replace(/\.html$/, '').replace(/\/index$/, '/');
    const lang = LANGS.indexOf(String(b.l || '')) >= 0 ? String(b.l) : 'ko';
    // 기기 구분: phone / tablet / pc (아이패드·갤럭시탭은 PC처럼 접속하기도 해서 브라우저가 알려준 값(b.d)을 함께 봄)
    let device = /ipad|tablet|playbook|silk|sm-t\d|sm-x\d/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'tablet' : /mobile|android|iphone|ipod/i.test(ua) ? 'phone' : 'pc';
    if (device === 'pc' && (b.d === 'tablet' || b.d === 'phone')) device = b.d;
    const country = String(req.headers['x-vercel-ip-country'] || '').slice(0, 2).toUpperCase() || null;
    if (idv(b.sid) && idv(b.vid)) { // 현재 접속자: 화면을 보고 있는 동안 40초마다 시간을 새로 적음
      if (!ready) { await ensureTables(); ready = true; } const q = await db();
      await q(`INSERT INTO live_now(sid, vid, path, lang, country, device, rv) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (sid) DO UPDATE SET vid=EXCLUDED.vid, at=now(), left_at=NULL, path=EXCLUDED.path, lang=EXCLUDED.lang, country=EXCLUDED.country, device=EXCLUDED.device, rv=EXCLUDED.rv`, [idv(b.sid), idv(b.vid), path, lang, country, device, b.rv === 1 || b.rv === 2 ? b.rv : b.rv === 0 ? 0 : null]);
    }
    if (b.t === 'live') { res.statusCode = 204; return res.end(); }
    const host = String(req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
    // 링크에 붙인 꼬리표(?src=ig1 등)로 어느 계정·채널에서 왔는지 구분
    const SRC = { ig1: '인스타 j._.joohyun', ig2: '인스타 j.joohyun_extensions' };
    const s = String(b.s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
    const ref = s ? (SRC[s] || ('링크 ' + s)) : refGroup(String(b.r || '').slice(0, 300), host);
    let prev = null;
    if (ref === null) { try { const u = new URL(String(b.r)); prev = (u.pathname || '/').replace(/\.html$/, '').replace(/\/index$/, '/').slice(0, 120); if (prev.startsWith('/admin') || prev === path) prev = null; } catch (e) {} }
    // 지역: 인터넷 회선 위치로 추정한 시·도 코드와 도시 이름만 저장 (IP는 저장 안 함)
    const region = String(req.headers['x-vercel-ip-country-region'] || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase() || null;
    let city = String(req.headers['x-vercel-ip-city'] || ''); try { city = decodeURIComponent(city); } catch (e) {}
    city = city.replace(/[<>"&]/g, '').trim().slice(0, 60) || null;
    const mobile = device !== 'pc';
    if (!ready) { await ensureTables(); ready = true; }
    const q = await db();
    await q(`INSERT INTO pageviews(path, lang, ref, country, mobile, uniq, prev, vid, sid, device, region, city) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [path, lang, ref, country, mobile, !!b.u, prev, idv(b.vid), idv(b.sid), device, region, city]);
  } catch (e) { /* 방문 기록 실패는 무시 */ }
  res.statusCode = 204; res.end();
};
