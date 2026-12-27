// 영상 보관함 재생 (로그인한 관리자, 그리고 수강 중인 수강생은 강의 영상만). 영상은 비공개 저장소에 조각으로 나눠 저장돼 있고, 필요한 부분만 이어서 보냄
const L = require('./_lib');
const meta = new Map(), parts = new Map(); // 잠깐 기억해 두는 값
async function getMeta(id) {
  const m = meta.get(id); if (m && Date.now() - m.at < 60000) return m.v;
  const q = await L.db(); const v = (await q(`SELECT mime, size, parts FROM clips WHERE id=$1 AND ready`, [id]))[0] || null;
  if (v) { v.size = Number(v.size); if (typeof v.parts === 'string') v.parts = JSON.parse(v.parts); meta.set(id, { at: Date.now(), v }); }
  return v;
}
async function getPart(path) {
  if (parts.has(path)) return parts.get(path);
  const { get } = await import('@vercel/blob');
  const r = await get(path, { access: 'private' }); if (!r || !r.stream) throw new Error('no part');
  const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
  parts.set(path, buf); while (parts.size > 6) parts.delete(parts.keys().next().value);
  return buf;
}
// 수강생은 수강 기간 안에, 강의에 연결된 영상만 볼 수 있음
async function isTeaser(id) { // 신청 페이지의 맛보기 영상은 누구나
  if (!id) return false; const r = (await (await L.db())(`SELECT value FROM settings WHERE key='course'`))[0]; return !!r && String(JSON.parse(r.value).teaser || '') === String(id);
}
async function studentCan(req, id) {
  const s = id ? await L.studentOf(req) : null; if (!s || !s.live || !s.begun || !s.agreed) return false;
  const q = await L.db(), r = (await q(`SELECT value FROM settings WHERE key='course'`))[0];
  const own = L.ownedOf(s);
  return !!r && JSON.parse(r.value).lessons.some((l, i) => (String(l.clip) === String(id) || (!l.clip && String(l.pre) === String(id)) || (l.parts || []).some(p => String(p.c) === String(id))) && (!own || (own[L.lessonId(l, i)] || {}).on));
}
module.exports = async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
  const id = parseInt(new URL(req.url, 'http://x').searchParams.get('id'), 10);
  try { if (!(await L.isAuthed(req)) && !(await isTeaser(id)) && !(await studentCan(req, id))) { res.statusCode = 401; return res.end('login'); } } catch (e) { res.statusCode = 500; return res.end(); }
  try {
    const m = id ? await getMeta(id) : null;
    if (!m) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', m.mime); res.setHeader('Accept-Ranges', 'bytes');
    const g = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (!g || (!g[1] && !g[2])) { // 전체
      res.setHeader('Content-Length', m.size); if (req.method === 'HEAD') return res.end();
      for (const p of m.parts) { const b = await getPart(p.p); if (!res.write(b)) await new Promise(r => { res.once('drain', r); res.once('close', r); }); if (res.destroyed) return; }
      return res.end();
    }
    let s = g[1] ? Number(g[1]) : Math.max(0, m.size - Number(g[2])), e = g[1] && g[2] ? Math.min(Number(g[2]), m.size - 1) : m.size - 1;
    if (s >= m.size || s > e) { res.statusCode = 416; res.setHeader('Content-Range', 'bytes */' + m.size); return res.end(); }
    let off = 0, k = 0; while (off + m.parts[k].n <= s) off += m.parts[k++].n;
    const b = await getPart(m.parts[k].p); e = Math.min(e, off + b.length - 1); // 한 번에 한 조각까지만
    res.statusCode = 206; res.setHeader('Content-Range', `bytes ${s}-${e}/${m.size}`); res.setHeader('Content-Length', e - s + 1);
    res.end(req.method === 'HEAD' ? undefined : b.subarray(s - off, e - off + 1));
  } catch (x) { if (!res.headersSent) res.statusCode = 500; res.end(); }
};
