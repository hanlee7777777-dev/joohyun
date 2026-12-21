/**
 * 빌드 후 영상 전용 페이지(dist/video/<slug>.html)와 목록(dist/video/index.html) 만들기
 * - 대상 영상: scripts/video-pages.json (slug, file, page, title, desc)
 * - 영상 제목·설명·썸네일·날짜는 원래 페이지(dist/<page>.html)의 영상 정보에서 가져옴
 * - dist/sitemap.xml 에 영상 페이지 주소와 영상 정보를 추가
 * 구글은 "영상이 페이지의 주인공"인 곳을 영상 검색에 잘 보여주기 때문에 영상 하나만 크게 보이는 페이지를 따로 둠
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const BASE = 'https://www.joo92.com';
const KAKAO = 'https://pf.kakao.com/_DQYZT';
const DM = 'https://ig.me/m/j._.joohyun';

const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const iso = sec => { const s = Math.max(1, Math.round(sec)); const m = Math.floor(s / 60); return 'PT' + (m ? m + 'M' : '') + (s % 60) + 'S'; };

function ldOf(page) {
  const f = path.join(OUT, (page === 'index' ? 'index' : page) + '.html');
  if (!fs.existsSync(f)) return [];
  const h = fs.readFileSync(f, 'utf8'); const out = [];
  const re = /<script type="application\/ld\+json">(\{[^<]*?"VideoObject"[^<]*?\})<\/script>/g; let m;
  while ((m = re.exec(h))) { try { out.push(JSON.parse(m[1])); } catch (e) {} }
  return out;
}
const PAGE_NAME = { index: '홈', price: '가격 안내', 'slim-braid': '1mm 슬림 땋기 붙임머리', suggestion: '원장의 제안', course: '수강 교육', gallery: '시술 사진 모음집', 'color-point': '컬러 포인트 붙임머리', retouch: '리터치·제거 안내', 'black-color-cut': '블랙빼기·탈색·염색·커트', care: '관리 방법', review: '고객 후기', restoration: '붙임머리 복구 솔루션' };

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;background:linear-gradient(180deg,#fdf2f7,#fce4ef);color:#2a1520;-webkit-font-smoothing:antialiased}
a{color:inherit}.top{background:#d9529a;color:#fff;padding:14px 18px}.top a{text-decoration:none;display:block}.top small{display:block;font-size:13px;font-weight:700;opacity:.95}.top b{font-size:21px;font-weight:900;letter-spacing:-.5px}.top b em{font-style:normal;color:#ffd1e6}
.wrap{max-width:480px;margin:0 auto;padding:18px 16px 110px}h1{font-size:21px;line-height:1.35;margin:4px 0 14px;color:#c2185b;letter-spacing:-.5px;word-break:keep-all}
video{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border-radius:16px;border:.7px solid #f48fb1;box-shadow:0 8px 20px rgba(194,24,91,.18);background:#f6e3ea}
.desc{margin:14px 0 0;padding:14px 16px;border-radius:14px;background:#fff;border:1px solid #f8bbd0;font-size:15px;line-height:1.65;color:#4a4a55;word-break:keep-all}.desc p{margin:0}
.more{display:block;margin:14px 0 0;text-align:center;padding:13px;border-radius:999px;background:#fff;border:1.5px solid #f48fb1;color:#c2185b;font-weight:800;text-decoration:none}
h2{font-size:17px;margin:28px 0 10px;color:#2a1520}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.grid a{text-decoration:none;font-size:13px;font-weight:700;line-height:1.35;color:#4a2a3a}.grid img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border-radius:12px;border:.7px solid #f48fb1;margin-bottom:5px;background:#f6e3ea}
.foot{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px 12px max(10px,env(safe-area-inset-bottom));background:rgba(252,228,239,.96);border-top:1px solid #f48fb1}.foot a{display:flex;align-items:center;justify-content:center;height:52px;border-radius:14px;font-weight:900;font-size:18px;text-decoration:none}.k{background:#fee500;color:#191919}.d{background:linear-gradient(135deg,#f58529,#dd2a7b,#8134af);color:#fff}`;

function head(title, desc, canon, poster, ld) {
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${xe(title)}</title><meta name="description" content="${xe(desc)}"><link rel="canonical" href="${canon}">
<meta property="og:type" content="video.other"><meta property="og:title" content="${xe(title)}"><meta property="og:description" content="${xe(desc)}"><meta property="og:url" content="${canon}">${poster ? `<meta property="og:image" content="${BASE + poster}">` : ''}
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>${CSS}</style>${ld || ''}</head><body>
<header class="top"><a href="/"><small>티 나지 않는 자연스러움,</small><b>제이주현 <em>제이바비</em> 붙임머리</b></a></header>`;
}
const FOOT = `<nav class="foot"><a class="k" href="${KAKAO}" target="_blank" rel="noopener">카카오톡 상담</a><a class="d" href="${DM}" target="_blank" rel="noopener">인스타 DM</a></nav>
<script>document.querySelectorAll("video").forEach(function(v){v.muted=true;v.addEventListener("pause",function(){if(!document.hidden)v.play().catch(function(){});});v.addEventListener("click",function(e){e.preventDefault();});var p=v.play();if(p)p.catch(function(){});});document.addEventListener("visibilitychange",function(){if(!document.hidden)document.querySelectorAll("video").forEach(function(v){v.play().catch(function(){});});});</script>
<script src="/js/jh-head.js" defer></script></body></html>`;

function run() {
  const cfgF = path.join(__dirname, 'video-pages.json');
  if (!fs.existsSync(cfgF)) return;
  const cfg = JSON.parse(fs.readFileSync(cfgF, 'utf8'));
  const durF = path.join(__dirname, 'video-durations.json');
  const DUR = fs.existsSync(durF) ? JSON.parse(fs.readFileSync(durF, 'utf8')) : {};
  const items = [];
  for (const c of cfg) {
    const ld = ldOf(c.page).find(o => String(o.contentUrl || '').split('?')[0].endsWith('/' + c.file));
    if (!ld) { console.log('[video-pages] 영상 정보 없음: ' + c.file); continue; }
    const poster = String((ld.thumbnailUrl || [])[0] || '').replace(BASE, '');
    items.push({ ...c, name: ld.name, body: ld.description, poster, date: ld.uploadDate, src: '/images/site/' + c.file, dur: DUR[c.file] });
  }
  if (!items.length) return;
  fs.mkdirSync(path.join(OUT, 'video'), { recursive: true });
  const card = it => `<a href="/video/${it.slug}"><img src="${it.poster}" alt="${xe(it.name)}" loading="lazy" width="540" height="960">${xe(it.name)}</a>`;
  for (const it of items) {
    const canon = BASE + '/video/' + it.slug;
    const obj = { '@context': 'https://schema.org', '@type': 'VideoObject', name: it.name, description: it.body || it.desc, thumbnailUrl: [BASE + it.poster], contentUrl: BASE + it.src, uploadDate: it.date, embedUrl: canon };
    if (it.dur) obj.duration = iso(it.dur);
    const ldTag = '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
    const others = items.filter(o => o.slug !== it.slug).slice(0, 6);
    const html = head(it.title, it.desc, canon, it.poster, ldTag) + `
<main class="wrap"><h1>${xe(it.name)}</h1>
<video src="${it.src}" poster="${it.poster}" width="540" height="960" autoplay muted loop playsinline preload="auto" disablepictureinpicture disableremoteplayback oncontextmenu="return false"></video>
<div class="desc"><p>${xe(it.body || it.desc)}</p></div>
<a class="more" href="/${it.page === 'index' ? '' : it.page}">${xe(PAGE_NAME[it.page] || '제이주현 붙임머리')} 더 보기 ›</a>
<h2>다른 시술 영상</h2><div class="grid">${others.map(card).join('')}</div>
<a class="more" href="/video">시술 영상 전체 보기 ›</a></main>` + FOOT;
    fs.writeFileSync(path.join(OUT, 'video', it.slug + '.html'), html);
  }
  const list = head('붙임머리 시술 영상 모음 | 제이주현', '강남 제이주현 붙임머리 실제 시술 영상 모음. 단발·웨이브·복구·컬러 포인트까지.', BASE + '/video', items[0].poster) + `
<main class="wrap"><h1>붙임머리 시술 영상 모음</h1><div class="grid">${items.map(card).join('')}</div></main>` + FOOT;
  fs.writeFileSync(path.join(OUT, 'video', 'index.html'), list);
  // 사이트맵에 추가
  const smF = path.join(OUT, 'sitemap.xml');
  if (fs.existsSync(smF)) {
    let xml = fs.readFileSync(smF, 'utf8');
    if (!/xmlns:video=/.test(xml)) xml = xml.replace('<urlset ', '<urlset xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" ');
    let add = `  <url>\n    <loc>${BASE}/video</loc>\n  </url>\n`;
    for (const it of items) {
      add += `  <url>\n    <loc>${BASE}/video/${it.slug}</loc>\n    <video:video>\n      <video:thumbnail_loc>${xe(BASE + it.poster)}</video:thumbnail_loc>\n      <video:title>${xe(it.name.slice(0, 100))}</video:title>\n      <video:description>${xe((it.body || it.desc).slice(0, 2000))}</video:description>\n      <video:content_loc>${xe(BASE + it.src)}</video:content_loc>\n` +
        (it.dur ? `      <video:duration>${Math.max(1, Math.round(it.dur))}</video:duration>\n` : '') +
        `      <video:publication_date>${it.date}</video:publication_date>\n      <video:family_friendly>yes</video:family_friendly>\n    </video:video>\n  </url>\n`;
    }
    xml = xml.replace('</urlset>', add + '</urlset>');
    fs.writeFileSync(smF, xml);
  }
  console.log('[video-pages] 영상 전용 페이지 ' + items.length + '개 생성');
}
module.exports = run;
if (require.main === module) run();
