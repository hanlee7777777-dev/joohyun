/**
 * 빌드 후 영상 전용 페이지 만들기 (다른 페이지와 같은 모양 + 9개 언어)
 * - 모양: 같은 언어의 dist/<언어>/web-design.html 을 틀로 복사해서 본문만 영상으로 바꿈
 *   (상단 로고·언어 선택·질문 버튼 목록·하단 카톡/DM 버튼이 다른 페이지와 똑같이 나옴)
 * - 대상 영상: scripts/video-pages.json (slug, file, page, title, desc)
 * - 영상 제목·설명·썸네일은 같은 언어의 원래 페이지 영상 정보(VideoObject)에서 가져옴
 * - 주소: /video, /video/<slug>, /en/video/<slug> …  사이트맵에도 추가
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const BASE = 'https://www.joo92.com';
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n-pages.json'), 'utf8'));
const LANGS = [{ code: 'ko', folder: '' }].concat(CFG.langs.map(l => ({ code: l.code, folder: l.folder })));
const UI = {
  ko: { nav: '시술 영상 모음', more: '관련 페이지 더 보기', others: '다른 시술 영상', all: '시술 영상 전체 보기', listDesc: '강남 제이주현 붙임머리 실제 시술 영상 모음. 단발·웨이브·복구·컬러 포인트까지.' },
  en: { nav: 'Service Videos', more: 'See related page', others: 'More service videos', all: 'See all service videos', listDesc: 'Real hair extension service videos from J.JOOHYUN in Gangnam, Seoul.' },
  ja: { nav: '施術動画まとめ', more: '関連ページを見る', others: '他の施術動画', all: '施術動画をすべて見る', listDesc: 'ソウル江南J.JOOHYUNのエクステ実際の施術動画まとめ。' },
  zh: { nav: '服务视频合集', more: '查看相关页面', others: '更多服务视频', all: '查看全部服务视频', listDesc: '首尔江南J.JOOHYUN接发真实服务视频合集。' },
  'zh-TW': { nav: '服務影片合集', more: '查看相關頁面', others: '更多服務影片', all: '查看全部服務影片', listDesc: '首爾江南J.JOOHYUN接髮真實服務影片合集。' },
  vi: { nav: 'Video dịch vụ', more: 'Xem trang liên quan', others: 'Video dịch vụ khác', all: 'Xem tất cả video', listDesc: 'Tổng hợp video nối tóc thực tế tại J.JOOHYUN, Gangnam, Seoul.' },
  th: { nav: 'รวมวิดีโอการทำผม', more: 'ดูหน้าที่เกี่ยวข้อง', others: 'วิดีโออื่น ๆ', all: 'ดูวิดีโอทั้งหมด', listDesc: 'รวมวิดีโอการต่อผมจริงจาก J.JOOHYUN ย่านกังนัม โซล' },
  es: { nav: 'Videos de servicios', more: 'Ver página relacionada', others: 'Más videos', all: 'Ver todos los videos', listDesc: 'Videos reales de extensiones de cabello de J.JOOHYUN en Gangnam, Seúl.' },
  hy: { nav: 'Ծառայությունների տեսանյութեր', more: 'Դիտել առնչվող էջը', others: 'Այլ տեսանյութեր', all: 'Դիտել բոլոր տեսանյութերը', listDesc: 'J.JOOHYUN-ի մազերի երկարացման իրական տեսանյութեր, Գանգնամ, Սեուլ։' },
};
const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const iso = sec => { const s = Math.max(1, Math.round(sec)); const m = Math.floor(s / 60); return 'PT' + (m ? m + 'M' : '') + (s % 60) + 'S'; };
const cut = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1) + '…'; };
const pre = f => (f ? '/' + f : '');
const distFile = (f, name) => path.join(OUT, f || '', name + '.html');

function ldOf(folder, page) {
  const f = distFile(folder, page);
  if (!fs.existsSync(f)) return [];
  const h = fs.readFileSync(f, 'utf8'); const out = [];
  const re = /<script type="application\/ld\+json">(\{[^<]*?"VideoObject"[^<]*?\})<\/script>/g; let m;
  while ((m = re.exec(h))) { try { out.push(JSON.parse(m[1])); } catch (e) {} }
  return out;
}
const strip = s => String(s).replace(/<br\s*\/?>/g, ' ').replace(/<\/p>\s*<p>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const DICT = {};
function dictOf(name) { if (DICT[name]) return DICT[name]; const f = path.join(ROOT, 'i18n', name + '.js'); let o = {};
  try { const vm = require('vm'); const c = { window: {} }; vm.runInNewContext(fs.readFileSync(f, 'utf8'), c); o = c.window[Object.keys(c.window)[0]] || {}; } catch (e) {}
  return (DICT[name] = o); }
function block(h, startStr) { // startStr 로 시작하는 div 전체 [시작, 끝)
  const s = h.indexOf(startStr); if (s < 0) return null;
  const re = /<(\/?)div\b/g; re.lastIndex = s; let d = 0, m;
  while ((m = re.exec(h))) { d += m[1] ? -1 : 1; if (d === 0) return [s, h.indexOf('>', m.index) + 1]; }
  return null;
}
const VCSS = '<style>.jhWD .vdV,#vdFs .vdV{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border-radius:16px;border:.7px solid #f48fb1;box-shadow:0 8px 20px rgba(194,24,91,.18);background:#f6e3ea;cursor:zoom-in}#vdFs{position:fixed;inset:0;z-index:99999;background:#000;display:flex;align-items:center;justify-content:center}#vdFs[hidden]{display:none}#vdFs{overflow:hidden;touch-action:none;overscroll-behavior:none}#vdNx{display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}.jhWD .vdW{position:relative}.jhWD .vdTap{position:absolute;left:.7px;right:.7px;bottom:.7px;z-index:1;padding:36px 8px 16px;border-radius:0 0 15px 15px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.34));text-align:center;font-size:12.5px;font-weight:500;line-height:1.35;color:rgba(255,255,255,.92);text-shadow:0 0 3px rgba(0,0,0,.45),0 1px 6px rgba(0,0,0,.55);pointer-events:none}#vdHint{position:absolute;left:50%;bottom:calc(118px + env(safe-area-inset-bottom));margin-left:-15px;opacity:0;pointer-events:none;filter:drop-shadow(0 1px 4px rgba(0,0,0,.6))}#vdHint.on{animation:vdHi 1.1s ease-in-out 3}@keyframes vdHi{0%{opacity:0;transform:translateY(14px)}45%{opacity:.95}100%{opacity:0;transform:translateY(-16px)}}#vdFs .vdV{width:100%;height:100%;max-width:none;aspect-ratio:auto;object-fit:contain;border:0;border-radius:0;box-shadow:none;background:#000;cursor:default}' +
  '#vdX{position:absolute;bottom:calc(30px + env(safe-area-inset-bottom));width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#ec4899;box-shadow:0 4px 14px rgba(194,24,91,.18);font-weight:800;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;font-family:-apple-system,BlinkMacSystemFont,sans-serif;right:14px;font-size:22px}#vdPau{position:absolute;bottom:calc(30px + env(safe-area-inset-bottom));width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#ec4899;box-shadow:0 4px 14px rgba(194,24,91,.18);font-weight:800;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;font-family:-apple-system,BlinkMacSystemFont,sans-serif;left:14px}#vdPau.on{background:#ec4899;color:#fff;border-color:#ec4899}#vdSpd{position:absolute;bottom:calc(30px + env(safe-area-inset-bottom));width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#ec4899;box-shadow:0 4px 14px rgba(194,24,91,.18);font-weight:800;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;font-family:-apple-system,BlinkMacSystemFont,sans-serif;right:72px;font-size:15px;font-weight:900}#vdSpd.on{background:#ec4899;color:#fff;border-color:#ec4899}' +
  '.jhWD .vdMore{display:block;margin:14px 0 0;text-align:center;padding:13px;border-radius:999px;background:#fff;border:1.5px solid #f48fb1;color:#c2185b;font-weight:800;text-decoration:none}' +
  '.jhWD .vdH2{font-size:17px;font-weight:900;margin:28px 2px 10px;color:#2a1520}.jhWD .vdGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
  '.jhWD .vdGrid a{text-decoration:none;font-size:13px;font-weight:700;line-height:1.35;color:#4a2a3a;word-break:keep-all}.jhWD .vdGrid img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border-radius:12px;border:.7px solid #f48fb1;margin-bottom:5px;background:#f6e3ea}</style>';
// 전체 화면 보기: 위로 밀면 다음 영상, 아래로 밀면 이전 영상 (끝까지 가면 처음으로)
function playFn(L) {
  var $ = function (i) { return document.getElementById(i); }, fs = $('vdFs'), x = $('vdX'), sp = $('vdSpd'), nx = $('vdNx'), hint = $('vdHint'), cur = null, ph = null, fast = false, at = 0, busy = false, pa = $('vdPau'), held = false;
  function pic() { pa.innerHTML = held ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7.5 4.5v15l12.5-7.5z"/></svg>' : '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1"/><rect x="13.8" y="5" width="4.2" height="14" rx="1"/></svg>'; pa.setAttribute('aria-label', held ? 'play' : 'pause'); pa.classList.toggle('on', held); }
  function run(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function keep(v) { v.muted = true; v.addEventListener('pause', function () { if (!document.hidden && !held) run(v); }); run(v); }
  function open(v) {
    if (cur) return; cur = v; at = 0; held = false; pic(); ph = document.createElement('div'); ph.style.height = v.offsetHeight + 'px'; v.parentNode.insertBefore(ph, v); fs.insertBefore(v, sp); fs.hidden = false;
    document.documentElement.style.overflow = 'hidden'; try { history.pushState({ vdFs: 1 }, ''); } catch (e) {} run(v);
    if (L.length > 1) { hint.className = ''; void hint.offsetWidth; hint.className = 'on'; }
  }
  function close(back) {
    if (!cur) return; var v = cur, to = at ? L[at].u : ''; cur = null; held = false; fast = false; sp.classList.remove('on'); v.defaultPlaybackRate = 1; try { v.playbackRate = 1; } catch (e) {}
    rest(v); ph.parentNode.insertBefore(v, ph); ph.remove(); fs.hidden = true; document.documentElement.style.overflow = '';
    if (back && history.state && history.state.vdFs) history.back();
    if (to) setTimeout(function () { location.replace(to); }, back ? 120 : 0); else run(v);
  }
  function pos(y, ani) { var t = ani ? 'transform .26s ease-out' : 'none', H = fs.clientHeight; cur.style.transition = nx.style.transition = t; cur.style.transform = 'translateY(' + y + 'px)'; nx.style.transform = 'translateY(' + (y + (nx.d > 0 ? H : -H)) + 'px)'; }
  function side(d) { if (nx.d === d && nx.style.display === 'block') return; nx.d = d; nx.src = L[(at + d + L.length) % L.length].p; nx.style.display = 'block'; }
  function rest(v) { nx.style.display = 'none'; v.style.transition = 'none'; v.style.transform = ''; busy = false; }
  function move(d) {
    if (busy || !cur || L.length < 2) return; busy = true; hint.className = ''; side(d); if (!cur.style.transform) pos(0); void fs.offsetHeight; pos(d > 0 ? -fs.clientHeight : fs.clientHeight, true);
    setTimeout(function () { if (!cur) return; at = (at + d + L.length) % L.length; held = false; pic(); cur.poster = L[at].p; cur.src = L[at].s; cur.defaultPlaybackRate = fast ? 2 : 1; cur.playbackRate = fast ? 2 : 1; run(cur); rest(cur); }, 270);
  }
  var ty = null, tx = 0, t0 = 0, drag = false;
  fs.addEventListener('touchstart', function (e) { if (busy || e.touches.length > 1 || e.target.closest('button')) { ty = null; return; } ty = e.touches[0].clientY; tx = e.touches[0].clientX; t0 = Date.now(); drag = false; }, { passive: true });
  fs.addEventListener('touchmove', function (e) {
    if (e.cancelable) e.preventDefault(); if (ty === null || !cur || L.length < 2) return; var y = e.touches[0].clientY - ty;
    if (!drag) { if (Math.abs(y) < 10 || Math.abs(y) < Math.abs(e.touches[0].clientX - tx)) return; drag = true; } side(y < 0 ? 1 : -1); pos(y);
  }, { passive: false });
  function up(e) {
    if (ty === null) return; var y = (e.changedTouches[0] || { clientY: ty }).clientY - ty, q = Date.now() - t0; ty = null; if (!drag || !cur) return;
    if (e.type === 'touchend' && (Math.abs(y) > fs.clientHeight * .18 || (Math.abs(y) > 40 && q < 300))) move(y < 0 ? 1 : -1); else { busy = true; pos(0, true); setTimeout(function () { if (cur) rest(cur); busy = false; }, 270); }
  }
  fs.addEventListener('touchend', up); fs.addEventListener('touchcancel', up);
  var wt = 0; fs.addEventListener('wheel', function (e) { e.preventDefault(); if (Math.abs(e.deltaY) < 12 || Date.now() - wt < 700) return; wt = Date.now(); move(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  document.querySelectorAll('video.vdV').forEach(function (v) { keep(v); v.addEventListener('click', function (e) { e.preventDefault(); if (!cur) open(v); }); });
  x.addEventListener('click', function (e) { e.stopPropagation(); close(true); });
  pa.addEventListener('click', function (e) { e.stopPropagation(); if (!cur) return; held = !held; pic(); if (held) cur.pause(); else run(cur); });
  sp.addEventListener('click', function (e) { e.stopPropagation(); if (!cur) return; fast = !fast; sp.classList.toggle('on', fast); cur.defaultPlaybackRate = fast ? 2 : 1; try { cur.playbackRate = fast ? 2 : 1; } catch (_) {} });
  fs.addEventListener('click', function (e) { if (e.target === fs) close(true); });
  window.addEventListener('popstate', function () { close(false); });
  document.addEventListener('keydown', function (e) { if (!cur) return; if (e.key === 'Escape') close(true); else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !held) document.querySelectorAll('video.vdV').forEach(run); });
}
const TAPV = {"ko": "영상을 누르면 크게 볼 수 있어요", "en": "Tap the video to enlarge", "vi": "Chạm vào video để xem lớn hơn", "ja": "動画をタップすると大きく見られます", "th": "แตะวิดีโอเพื่อดูภาพใหญ่", "zh": "点击视频即可放大观看", "zh-TW": "點擊影片即可放大觀看", "es": "Toca el vídeo para ampliarlo", "hy": "Հպեք տեսանյութին՝ մեծացնելու համար"};
const PLAY = list => '<div id="vdFs" hidden><img id="vdNx" alt=""><button type="button" id="vdPau"></button><button type="button" id="vdSpd" aria-label="2x">2X</button><button type="button" id="vdX" aria-label="닫기">✕</button><div id="vdHint" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14l7-7 7 7M5 20l7-7 7 7"/></svg></div></div><script>(' + playFn.toString() + ')(' + JSON.stringify(list).replace(/</g, '\\u003c') + ');</script>';

function makePage(L, tpl, foot, rel, title, desc, h1, mainHtml, ldTag, ogImg, playList) {
  const hi = tpl.indexOf('</head>');
  let head = tpl.slice(0, hi), body = tpl.slice(hi);
  // 머리: 주소(web-design → 영상 주소), 제목·설명
  head = head.replace(/(https:\/\/www\.joo92\.com)?(\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?)web-design(?=["'\\])/g, (m, b, p) => (b || '') + p + rel);
  head = head.replace(/<title>[^<]*<\/title>/, '<title>' + xe(title) + '</title>');
  for (const a of ['name="description"', 'property="og:description"', 'name="twitter:description"']) head = head.replace(new RegExp('(<meta ' + a + ' content=")[^"]*"'), (_, x) => x + xe(desc) + '"');
  for (const a of ['property="og:title"', 'name="twitter:title"']) head = head.replace(new RegExp('(<meta ' + a + ' content=")[^"]*"'), (_, x) => x + xe(title) + '"');
  if (ogImg) head = head.replace(/(<meta property="og:image" content=")[^"]*"/, (_, x) => x + BASE + ogImg + '"').replace(/(<meta name="twitter:image" content=")[^"]*"/, (_, x) => x + BASE + ogImg + '"');
  head = head.replace(/<meta name="keywords" content="[^"]*">/, '');
  head += VCSS + (ldTag || '');
  // 본문
  body = body.replace(/<span class="navTitle"[^>]*>[^<]*<\/span>/, '<span class="navTitle">' + xe(UI[L.code].nav) + '</span>');
  body = body.replace(/<h1 class="visuallyHidden"[^>]*>[^<]*<\/h1>/, '<h1 class="visuallyHidden">' + xe(h1) + '</h1>');
  const mb = body.indexOf('<main class="wrap jhWD">'), me = body.indexOf('</main>', mb);
  body = body.slice(0, mb) + '<main class="wrap jhWD">' + mainHtml + '</main>' + body.slice(me + 7);
  const fb = block(body, '<div class="foot subFoot3 wdFoot">');
  if (fb && foot) body = body.slice(0, fb[0]) + foot + body.slice(fb[1]);
  body = body.replace('</body>', () => PLAY(playList || []) + '</body>');
  return head + body;
}

function run() {
  const cfgF = path.join(__dirname, 'video-pages.json');
  if (!fs.existsSync(cfgF)) return;
  const cfg = JSON.parse(fs.readFileSync(cfgF, 'utf8'));
  const durF = path.join(__dirname, 'video-durations.json');
  const DUR = fs.existsSync(durF) ? JSON.parse(fs.readFileSync(durF, 'utf8')) : {};
  let made = 0; const sm = [];
  for (const L of LANGS) {
    const tplF = distFile(L.folder, 'web-design'), rsF = distFile(L.folder, 'restoration');
    if (!fs.existsSync(tplF)) continue;
    const tpl = fs.readFileSync(tplF, 'utf8');
    const rs = fs.existsSync(rsF) ? fs.readFileSync(rsF, 'utf8') : '';
    const rb = block(rs, '<div class="foot subFoot3">'); const foot = rb ? rs.slice(rb[0], rb[1]) : '';
    const P = pre(L.folder), U = UI[L.code] || UI.en;
    // 다른 페이지 맨 아래에 있는 바로가기 버튼 묶음을 영상 페이지에도 넣음
    const qb = block(tpl, '<div class="wdQ">'); const quick = qb ? tpl.slice(qb[0], qb[1]).replace(/href="\/video"/g, 'href="' + P + '/video"') : '';
    const quickList = quick.replace(/\s*<a class="qBtn[^"]*jhVidBtn"[\s\S]*?<\/a>/, '');
    const items = [];
    for (const c of cfg) {
      const ld = ldOf(L.folder, c.page).find(o => String(o.contentUrl || '').split('?')[0].endsWith('/' + c.file));
      if (!ld) continue;
      let nm = ld.name, bd = ld.description;
      if (L.code === 'ko' && c.koName) { nm = c.koName; bd = c.koBody || bd; }
      else if (c.i18n) { const d = dictOf(c.i18n.file)[L.code]; const v = d && d[c.i18n.key];
        if (v) { const m = /<strong[^>]*>([\s\S]*?)<\/strong>/.exec(v); if (m) nm = strip(m[1]); bd = strip(v.replace(/<strong[^>]*>[\s\S]*?<\/strong>/, '')); } }
      items.push({ ...c, name: nm, body: bd, poster: String((ld.thumbnailUrl || [])[0] || '').replace(BASE, ''), date: ld.uploadDate, src: '/images/site/' + c.file, dur: DUR[c.file] });
    }
    if (!items.length) continue;
    fs.mkdirSync(path.join(OUT, L.folder || '', 'video'), { recursive: true });
    const card = it => `<a href="${P}/video/${it.slug}"><img src="${it.poster}" alt="${xe(it.name)}" loading="lazy" width="540" height="960">${xe(it.name)}</a>`;
    for (const it of items) {
      const canon = BASE + P + '/video/' + it.slug;
      const obj = { '@context': 'https://schema.org', '@type': 'VideoObject', name: it.name, description: it.body || it.name, thumbnailUrl: [BASE + it.poster], contentUrl: BASE + it.src, uploadDate: it.date, embedUrl: canon, inLanguage: L.code };
      if (it.dur) obj.duration = iso(it.dur);
      const ldTag = '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
      const title = L.code === 'ko' ? it.title : cut(it.name.replace(/[^\p{L}\p{N}\s.,·&+\-–—!?'’()/:]/gu, '').trim(), 28) + ' | J.JOOHYUN';
      const desc = L.code === 'ko' ? it.desc : cut(it.body || it.name, 80);
      const others = items.filter(o => o.slug !== it.slug).slice(0, 6);
      const main = `<div class="jhPhTtl" style="margin:6px 0 10px">${xe(it.name)}</div>` +
        `<div class="vdW"><video class="vdV" src="${it.src}" poster="${it.poster}" width="540" height="960" autoplay muted loop playsinline preload="auto" disablepictureinpicture disableremoteplayback oncontextmenu="return false" aria-label="${xe(it.name)}"></video><div class="vdTap">${xe(TAPV[L.code] || TAPV.en)}</div></div>` +
        `<div class="jhPromoTr" style="margin:12px 0 0"><p>${xe(it.body || '')}</p></div>` +
        `<a class="vdMore" href="${P}/${it.page === 'index' ? '' : it.page}?v=${encodeURIComponent(it.file.replace(/\.mp4$/,''))}">${xe(U.more)} ›</a>` +
        `<div class="vdH2">${xe(U.others)}</div><div class="vdGrid">${others.map(card).join('')}</div>` +
        `<a class="vdMore" href="${P}/video">${xe(U.all)} ›</a>` + quick;
      fs.writeFileSync(path.join(OUT, L.folder || '', 'video', it.slug + '.html'), makePage(L, tpl, foot, 'video/' + it.slug, title, desc, it.name, main, ldTag, it.poster, [...items.slice(items.indexOf(it)), ...items.slice(0, items.indexOf(it))].map(o => ({ u: P + '/video/' + o.slug, s: o.src, p: o.poster }))));
      made++;
      sm.push({ loc: canon, it });
    }
    const listMain = `<div class="jhPhTtl" style="margin:6px 0 12px">${xe(U.nav)}</div><div class="vdGrid">${items.map(card).join('')}</div>` + quickList;
    fs.writeFileSync(path.join(OUT, L.folder || '', 'video', 'index.html'), makePage(L, tpl, foot, 'video', U.nav + ' | J.JOOHYUN', U.listDesc, U.nav, listMain, '', items[0].poster));
    sm.push({ loc: BASE + P + '/video' });
    // 같은 언어 페이지들의 영상 링크를 그 언어 주소로
    if (L.folder) {
      for (const n of fs.readdirSync(path.join(OUT, L.folder))) {
        if (!n.endsWith('.html')) continue;
        const f = path.join(OUT, L.folder, n); const s = fs.readFileSync(f, 'utf8');
        const t = s.replace(/href="\/video(?=["\/])/g, 'href="/' + L.folder + '/video');
        if (t !== s) fs.writeFileSync(f, t);
      }
    }
  }
  // 사이트맵
  const smF = path.join(OUT, 'sitemap.xml');
  if (fs.existsSync(smF) && sm.length) {
    let xml = fs.readFileSync(smF, 'utf8');
    if (!/xmlns:video=/.test(xml)) xml = xml.replace('<urlset ', '<urlset xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" ');
    let add = '';
    for (const { loc, it } of sm) {
      add += `  <url>\n    <loc>${loc}</loc>\n`;
      if (it) add += `    <video:video>\n      <video:thumbnail_loc>${xe(BASE + it.poster)}</video:thumbnail_loc>\n      <video:title>${xe(it.name.slice(0, 100))}</video:title>\n      <video:description>${xe(String(it.body || it.name).slice(0, 2000))}</video:description>\n      <video:content_loc>${xe(BASE + it.src)}</video:content_loc>\n` +
        (it.dur ? `      <video:duration>${Math.max(1, Math.round(it.dur))}</video:duration>\n` : '') +
        `      <video:publication_date>${it.date}</video:publication_date>\n      <video:family_friendly>yes</video:family_friendly>\n    </video:video>\n`;
      add += '  </url>\n';
    }
    xml = xml.replace('</urlset>', add + '</urlset>');
    fs.writeFileSync(smF, xml);
  }
  console.log('[video-pages] 영상 페이지 ' + made + '개 생성 (9개 언어)');
}
module.exports = run;
if (require.main === module) run();
