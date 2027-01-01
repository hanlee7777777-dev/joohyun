/*
 * 제이주현 외국어 페이지 자동 생성 (Vercel 배포 때 자동 실행)
 * - 저장소 전체를 dist/ 로 복사한 뒤, 한국어 html + i18n 번역 파일로
 *   /en /ja /zh /zh-tw /es /hy /vi /th 페이지를 새로 만들어 덮어씁니다.
 * - 페이지별 외국어 제목·설명: scripts/i18n-pages.json
 * - 외국어 페이지에서 빼고 싶은 부분: class 에 jhKoOnly 를 붙이면 됩니다.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n-pages.json'), 'utf8'));
const ALT = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n-alt.json'), 'utf8'));
const BASE = 'https://www.joo92.com';
const PAGES = CFG.pages;
const SLUGS = PAGES.filter(p => p !== 'index');
const KO_ONLY = ['jhKoOnly', 'jhKoBrand'];
const VOID = new Set(['img', 'input', 'br', 'meta', 'link', 'hr', 'source']);
const SKIP = new Set(['.git', 'dist', 'node_modules', 'scripts', '.vercel', '.github', 'api', 'package.json', 'package-lock.json']);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (SKIP.has(name)) continue;
    const s = path.join(src, name), d = path.join(dst, name);
    const st = fs.statSync(s);
    if (st.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function loadDict(file) {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const i = s.indexOf('=');
  return JSON.parse(s.slice(i + 1).trim().replace(/;\s*$/, ''));
}
const escText = v => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = v => escText(v).replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matchClose(s, from, tag) {
  const re = new RegExp('<(/?)' + tag + '\\b[^>]*?(/?)>', 'gi');
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(s))) {
    if (m[1]) depth--; else if (!m[2]) depth++;
    if (depth === 0) return [m.index, re.lastIndex];
  }
  return null;
}

function bake(s, attr, dic, asHtml) {
  const re = new RegExp('<([a-zA-Z0-9]+)\\b[^>]*\\s' + attr + '="([^"]+)"[^>]*>', 'g');
  const starts = [];
  let m;
  while ((m = re.exec(s))) starts.push({ start: m.index, end: re.lastIndex, tag: m[1].toLowerCase(), key: m[2] });
  for (let k = starts.length - 1; k >= 0; k--) {
    const { end, tag, key } = starts[k];
    if (VOID.has(tag)) continue;
    const v = dic[key];
    if (!v) continue;
    const c = matchClose(s, end, tag);
    if (!c) continue;
    s = s.slice(0, end) + (asHtml ? v : escText(v)) + s.slice(c[0]);
  }
  return s;
}

function bakePh(s, dic) {
  return s.replace(/<[a-zA-Z]+\b[^>]*data-i18n-ph="[^"]+"[^>]*>/g, tagtxt => {
    const key = /data-i18n-ph="([^"]+)"/.exec(tagtxt)[1];
    const v = dic[key];
    if (!v) return tagtxt;
    if (/\splaceholder="/.test(tagtxt)) return tagtxt.replace(/(\splaceholder=")[^"]*"/, (_, a) => a + escAttr(v) + '"');
    return tagtxt.replace(' data-i18n-ph=', ' placeholder="' + escAttr(v) + '" data-i18n-ph=');
  });
}

function removeKoOnly(s) { return removeClass(s, KO_ONLY.join('|')); }
function removeClass(s, cls) {
  const re = new RegExp('<([a-zA-Z0-9]+)\\b[^>]*\\sclass="[^"]*\\b(?:' + cls + ')\\b[^"]*"[^>]*>', 'g');
  const starts = [];
  let m;
  while ((m = re.exec(s))) starts.push({ start: m.index, end: re.lastIndex, tag: m[1].toLowerCase() });
  for (let k = starts.length - 1; k >= 0; k--) {
    const { start, end, tag } = starts[k];
    if (VOID.has(tag)) { s = s.slice(0, start) + s.slice(end); continue; }
    const c = matchClose(s, end, tag);
    if (c) s = s.slice(0, start) + s.slice(c[1]);
  }
  return s;
}

const koUrl = p => BASE + (p === 'index' ? '/' : '/' + p);
const lUrl = (f, p) => BASE + (p === 'index' ? '/' + f : '/' + f + '/' + p);
const altLinks = p => [['ko', koUrl(p)]].concat(CFG.langs.map(L => [L.hreflang, lUrl(L.folder, p)])).concat([['x-default', koUrl(p)]])
  .map(([h, u]) => '<link rel="alternate" hreflang="' + h + '" href="' + u + '">\n').join('');

function build() {
  if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
  copyDir(ROOT, OUT);
  let count = 0;
  for (const p of PAGES) {
    let src = fs.readFileSync(path.join(ROOT, p + '.html'), 'utf8');
    src = src.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '');
    const fm = /__jhI18nFiles = \[([^\]]*)\]/.exec(src);
    const files = fm ? (fm[1].match(/"\/(i18n\/[a-z-]+\.js)/g) || []).map(x => x.slice(2)) : ['i18n/common.js'];
    const dicts = files.map(loadDict);
    const alt = altLinks(p);
    for (const L of CFG.langs) {
      const dic = Object.assign({}, ...dicts.map(d => d[L.code] || {}));
      let s = src;
      const keep = [];
      s = s.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/g, m => { keep.push(m); return '\u0000' + (keep.length - 1) + '\u0000'; });
      s = removeKoOnly(s);
      s = ['en', 'es', 'hy'].includes(L.code) ? s.split('class="faqItem jhUsOnly" style="display:none"').join('class="faqItem jhUsOnly"') : removeClass(s, 'jhUsOnly');
      s = bake(s, 'data-i18n-html', dic, true);
      s = bake(s, 'data-i18n', dic, false);
      s = bakePh(s, dic);
      // 한국어 이미지 설명(alt)·고정 문구 → 영어
      const AA = ALT['alt_' + L.code] || ALT.alt, AT = ALT['text_' + L.code] || ALT.text;
      s = s.replace(/\salt="([^"]*)"/g, (m0, a) => (AA[a] ? ' alt="' + escAttr(AA[a]) + '"' : m0));
      s = s.replace(/>(\s*)([^<>]*?[가-힣][^<>]*?)(\s*)</g, (m0, a, t, b) => (AT[t] ? '>' + a + AT[t] + b + '<' : m0));
      s = s.replace(new RegExp('href="/(' + SLUGS.map(reEsc).join('|') + ')"', 'g'), 'href="/' + L.folder + '/$1"');
      s = s.split('href="/"').join('href="/' + L.folder + '"');
      s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
      // 매장 정보(구조화 데이터) → 영어
      s = s.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m0, a, j, b) => {
        let o; try { o = JSON.parse(j); } catch (e) { return m0; }
        const S = ALT.salon;
        if (o['@type'] === 'Service') {
          const V = (ALT.service || {})[p];
          if (V) { o.serviceType = V.serviceType; o.name = V.name; o.description = V.description; }
          o.areaServed = S.areaServed[0]; o.url = lUrl(L.folder, p);
          if (o.provider) { o.provider.name = S.name; o.provider.url = lUrl(L.folder, 'index'); }
          return a + '\n' + JSON.stringify(o, null, 2) + '\n' + b;
        }
        if (o['@type'] !== 'HairSalon') return m0;
        o.name = S.name; o.description = S.description; o.areaServed = S.areaServed; o.priceRange = S.priceRange;
        o.url = lUrl(L.folder, p);
        if (o.address) { o.address.streetAddress = S.streetAddress; o.address.addressLocality = S.addressLocality; o.address.addressRegion = S.addressRegion; }
        return a + '\n' + JSON.stringify(o, null, 2) + '\n' + b;
      });
      const home = BASE + '/' + L.folder;
      s = s.split("window.location.href='" + BASE + "/'").join("window.location.href='" + home + "'");
      s = s.split("location.href = '" + BASE + "/'").join("location.href = '" + home + "'");
      s = s.split("location.href='" + BASE + "/'").join("location.href='" + home + "'");
      s = s.replace(new RegExp("'(/(?:" + SLUGS.map(reEsc).join('|') + "))'", 'g'), "'/" + L.folder + "$1'");
      const [t, d] = CFG.meta[L.code][p];
      { const fm = s.match(/var flags=\{([\s\S]*?)\};/); if (fm) { const re = new RegExp('(?:^|[,{\\s])"?' + L.code.replace('-', '\\-') + '"?\\s*:\\s*"([^"]+)"'); const fx = fm[1].match(re); if (fx) { const bd = ['vi', 'th', 'zh', 'zh-TW', 'es', 'hy'].includes(L.code) ? 'border:0.7px solid #fff;' : ''; s = s.replace(/(<img id="langCurrentFlag" src=")[^"]*(" style=")/, (_, a, c) => a + fx[1] + c + bd); } } }
      s = s.replace(/(<img class="jhHairGuideImg" data-lang="([^"]+)"[^>]*?style="[^"]*?)display:(?:none|block)/g, (m0, a, lg) => a + 'display:' + (lg === L.code ? 'block' : 'none'));
      s = s.replace('<html lang="ko">', '<html lang="' + L.htmlLang + '" data-jhlang="' + L.code + '">');
      s = s.replace(/<title>[^<]*<\/title>/, '<title>' + escText(t) + '</title>');
      for (const [a, v] of [['name="description"', d], ['property="og:title"', t], ['property="og:description"', d], ['name="twitter:title"', t], ['name="twitter:description"', d], ['name="keywords"', CFG.keywords[L.code]]]) {
        s = s.replace(new RegExp('(<meta ' + reEsc(a) + ' content=")[^"]*"'), (_, x) => x + escAttr(v) + '"');
      }
      s = s.split('content="ko_KR"').join('content="' + L.locale + '"');
      const sn = (CFG.siteName && CFG.siteName[L.code]) || 'J.JOOHYUN';
      s = s.replace(/(<meta property="og:site_name" content=")[^"]*"/, (_, x) => x + escAttr(sn) + '"');
      s = s.replace(/("@type":\s*"WebSite",\s*"name":\s*")[^"]*(",\s*"alternateName":\s*")[^"]*(",\s*"url":\s*")[^"]*"/, (_, a, b, c) => a + sn + b + 'J.JOOHYUN' + c + lUrl(L.folder, p) + '"');
      s = s.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + lUrl(L.folder, p) + '">');
      s = s.replace(/(<meta property="og:url" content=")[^"]*"/, (_, x) => x + lUrl(L.folder, p) + '"');
      s = s.replace('<link rel="canonical"', alt + '<link rel="canonical"');
      const force = '<script id="jhEnForce">try{localStorage.setItem(\'jhLang\',\'' + L.code + '\');}catch(e){}' +
        'var __jhU=' + JSON.stringify(Object.assign({ ko: koUrl(p) }, ...CFG.langs.map(x => ({ [x.code]: lUrl(x.folder, p) }))), (k, v) => (typeof v === 'string' ? (v.replace(/^https?:\/\/[^/]+/, '') || '/') : v)) + ';' +
        'document.addEventListener(\'click\',function(e){var o=e.target.closest&&e.target.closest(\'.langOpt[data-lang]\');if(!o)return;var g=o.getAttribute(\'data-lang\');' +
        'if(g===\'' + L.code + '\'||!__jhU[g])return;e.preventDefault();e.stopImmediatePropagation();try{localStorage.setItem(\'jhLang\',g);}catch(x){}location.href=__jhU[g]+location.hash;},true);</script>\n';
      s = s.replace('</title>', '</title>\n' + force);
      fs.mkdirSync(path.join(OUT, L.folder), { recursive: true });
      fs.writeFileSync(path.join(OUT, L.folder, p + '.html'), s);
      count++;
    }
  }
  console.log('[build-i18n] 외국어 페이지 ' + count + '개 생성 완료 → dist/');
}
build();
try { require("./build-sitemap.js")(); } catch (e) { console.log("[build-sitemap] 건너뜀: " + e.message); }
try { require("./build-video-pages.js")(); } catch (e) { console.log("[video-pages] 건너뜀: " + e.message); }

/* PC 화면으로 보내는 짧은 코드를 모든 페이지 맨 위에 직접 넣음 (파일을 기다리지 않아 모바일 화면이 잠깐 보이지 않음) */
(function () {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'jh-head.js'), 'utf8'), m = js.match(/\/\*PCGO\*\/\s*\/\*[\s\S]*?\*\/\s*([\s\S]*?)\/\*PCGO-END\*\//);
  if (!m) return console.log('[pc-go] 건너뜀');
  const tag = '<script>' + m[1].trim() + '</script>'; let n = 0;
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!/^(images|videos?-src|admin-media|js|css|api|node_modules)$/.test(f.name)) walk(p); continue; }
      if (!/\.html$/.test(f.name) || f.name === 'admin.html') continue;
      const s = fs.readFileSync(p, 'utf8'); if (s.includes('__jhGo')) continue;
      const t = /<script src="\/js\/jh-head\.js/.test(s) ? s.replace('<script src="/js/jh-head.js', () => tag + '<script src="/js/jh-head.js') : p === path.join(OUT, 'class.html') ? s.replace(/<head[^>]*>/, x => x + tag) : s;
      if (t !== s) { fs.writeFileSync(p, t); n++; }
    }
  })(OUT);
  console.log('[pc-go] ' + n + '개 페이지');
})();
