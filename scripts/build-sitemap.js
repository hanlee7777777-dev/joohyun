/**
 * 빌드 후 dist/sitemap.xml 자동 생성
 * - 저장소의 sitemap.xml(주소 목록·기존 이미지)을 기본으로 사용
 * - 각 페이지 html에서 새로 추가된 사진을 찾아 자동으로 넣음
 * - <video class="jhVid"> 영상을 찾아 영상 정보(사이트맵 + 구조화 데이터)를 자동으로 넣음
 *   영상 날짜는 video 태그의 data-date="YYYY-MM-DD"
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const BASE = 'https://www.joo92.com';
const LANGS = ['en', 'ja', 'zh', 'zh-tw', 'vi', 'th', 'es', 'hy'];

const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const txt = h => dec(h.replace(/<br\s*\/?>/gi, ' ').replace(/<\/p>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function fileOf(loc) {
  const segs = loc.replace(BASE, '').split('/').filter(Boolean);
  if (segs.length && LANGS.includes(segs[0])) return path.join(OUT, segs[0], (segs[1] || 'index') + '.html');
  return path.join(OUT, (segs[0] || 'index') + '.html');
}
function segments(html) {
  const pos = [];
  const re = /<[a-z]+\b[^>]*\sid="subPage\d+"/g; let m;
  while ((m = re.exec(html))) pos.push(m.index);
  if (!pos.length) return [html];
  const out = [html.slice(0, pos[0])];
  for (let i = 0; i < pos.length; i++) out.push(html.slice(pos[i], i + 1 < pos.length ? pos[i + 1] : html.length));
  return out;
}
function imgsIn(seg) {
  const out = [];
  seg.replace(/<img\b[^>]*>/g, t => {
    const src = (t.match(/\ssrc="([^"]+)"/) || [])[1] || '';
    if (!/^\/images\//.test(src) || /\/flags?\/|flag-|\/og\//.test(src)) return;
    if (/aria-hidden="true"/.test(t) || /display:\s*none/.test(t) || /jhCapClean|jhOgClean/.test(t)) return;
    if (/id="langCurrentFlag"|langOpt|class="flag/.test(t) || /(?:^|[;"\s])(?:width|height):\s*\d{1,2}px/.test(t)) return;
    const u = src.split('?')[0];
    if (!out.includes(u)) out.push(u);
  });
  return out;
}
function videosIn(seg) {
  const out = [];
  const re = /<video\b[^>]*class="jhVid"[^>]*>/g; let m;
  while ((m = re.exec(seg))) {
    const t = m[0];
    const src = (t.match(/data-src="([^"]+)"/) || t.match(/\ssrc="([^"]+)"/) || [])[1];
    const poster = (t.match(/poster="([^"]+)"/) || [])[1];
    if (!src || !poster) continue;
    const date = (t.match(/data-date="([^"]+)"/) || [])[1] || '2026-12-13';
    const before = seg.slice(Math.max(0, m.index - 1500), m.index);
    const li = before.lastIndexOf('class="jhPhTtl"');
    const tm = li >= 0 ? before.slice(li).match(/class="jhPhTtl"[^>]*>([\s\S]*?)<\/div>/) : null;
    const label = (t.match(/aria-label="([^"]*)"/) || [])[1] || '';
    const title = tm ? txt(tm[1]) : dec(label);
    const after = seg.slice(re.lastIndex, re.lastIndex + 6000);
    const dm = after.match(/^\s*<\/video>[\s\S]{0,600}?<div class="jhPromoTr"[^>]*>([\s\S]*?)<\/div>/);
    let desc = dm ? txt(dm[1].replace(/<strong class="jhPtT">[\s\S]*?<\/strong>/, '')) : title;
    if (desc.length > 2000) desc = desc.slice(0, 1997) + '...';
    out.push({ src, poster, date, title: title.slice(0, 100), desc });
  }
  return out;
}

const DURF = path.join(__dirname, 'video-durations.json');
const DUR = fs.existsSync(DURF) ? JSON.parse(fs.readFileSync(DURF, 'utf8')) : {};
const durOf = src => DUR[String(src).split('?')[0].split('/').pop()];
const iso = sec => { const t = Math.max(1, Math.round(sec)); const m = Math.floor(t / 60); return 'PT' + (m ? m + 'M' : '') + (t % 60) + 'S'; };

function run() {
  const srcMap = path.join(ROOT, 'sitemap.xml');
  if (!fs.existsSync(srcMap)) return;
  let xml = fs.readFileSync(srcMap, 'utf8');
  if (!/xmlns:video=/.test(xml)) xml = xml.replace('<urlset ', '<urlset xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" ');
  let addImg = 0, addVid = 0;
  const ldDone = new Set();
  xml = xml.replace(/<url>([\s\S]*?)<\/url>/g, (all, body) => {
    const loc = (body.match(/<loc>([^<]+)<\/loc>/) || [])[1];
    if (!loc) return all;
    const f = fileOf(loc);
    if (!fs.existsSync(f)) return all;
    let html = fs.readFileSync(f, 'utf8').replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/g, '');
    const have = [...body.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(x => x[1].replace(BASE, ''));
    const segs = segments(html);
    let best = 0, bestN = -1;
    segs.forEach((s, i) => { const im = imgsIn(s); const n = im.filter(u => have.includes(u)).length; if (n > bestN) { bestN = n; best = i; } });
    // 이 주소에서 실제로 보이는(열려 있는) 페이지가 있으면 그 부분을 사용
    const vis = segs.findIndex(s => /^<[a-z]+\b[^>]*\sid="subPage\d+"[^>]*aria-hidden="false"/.test(s));
    if (vis > 0) { best = vis; bestN = Math.max(bestN, 1); }
    if (segs.length > 1 && bestN <= 0) return all;
    const seg = segs[best];
    let extra = '';
    for (const u of imgsIn(seg)) if (!have.includes(u)) { extra += '    <image:image><image:loc>' + xe(BASE + u) + '</image:loc></image:image>\n'; addImg++; }
    const vids = videosIn(seg);
    for (const v of vids) {
      extra += '    <video:video>\n' +
        '      <video:thumbnail_loc>' + xe(BASE + v.poster) + '</video:thumbnail_loc>\n' +
        '      <video:title>' + xe(v.title) + '</video:title>\n' +
        '      <video:description>' + xe(v.desc) + '</video:description>\n' +
        '      <video:content_loc>' + xe(BASE + v.src) + '</video:content_loc>\n' +
        (durOf(v.src) ? '      <video:duration>' + Math.max(1, Math.round(durOf(v.src))) + '</video:duration>\n' : '') +
        '      <video:publication_date>' + v.date + 'T00:00:00+09:00</video:publication_date>\n' +
        '      <video:family_friendly>yes</video:family_friendly>\n' +
        '    </video:video>\n';
      addVid++;
    }
    // 구조화 데이터(VideoObject)를 페이지에 넣기
    if (vids.length && !ldDone.has(f)) {
      ldDone.add(f);
      let page = fs.readFileSync(f, 'utf8');
      if (!/"@type":\s*"VideoObject"/.test(page)) {
        const ld = vids.map(v => '<script type="application/ld+json">' + JSON.stringify({
          '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.desc,
          thumbnailUrl: [BASE + v.poster], contentUrl: BASE + v.src, uploadDate: v.date + 'T00:00:00+09:00',
          ...(durOf(v.src) ? { duration: iso(durOf(v.src)) } : {}),
        }).replace(/</g, '\\u003c') + '</script>\n').join('');
        page = page.replace('</head>', ld + '</head>');
        fs.writeFileSync(f, page);
      }
    }
    if (!extra) return all;
    return all.replace(/\s*<\/url>$/, '\n' + extra + '  </url>');
  });
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), xml);
  console.log('[build-sitemap] 새 사진 ' + addImg + '개, 영상 ' + addVid + '개 자동 추가 → dist/sitemap.xml');
}
module.exports = run;
if (require.main === module) run();
