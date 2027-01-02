// 고객 사진 보기 (로그인한 관리자만). ?m= 은 1:1 대화 사진, ?f= 는 피드백 사진 (관리자와 본인만)
const L = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const mid = parseInt(req.query.m, 10), fid = parseInt(req.query.f, 10);
  if (!mid && !fid && !(await L.isAuthed(req))) return res.status(401).end('login');
  try {
    const id = parseInt(req.query.id, 10);
    if (!id && !mid && !fid) return res.status(400).end();
    const q = await L.db(), pic = fid ? await L.fbPicOf(req, fid, parseInt(req.query.i, 10) || 0, req.query.r === '1') : mid && (await L.askPicOf(req, mid));
    const p = mid || fid ? pic && { path: pic } : (await q(`SELECT path FROM photos WHERE id=$1`, [id]))[0];
    if (!p) return res.status(404).end();
    const { get } = await import('@vercel/blob');
    const r = await get(p.path, { access: 'private' });
    if (!r || !r.stream) return res.status(404).end();
    res.setHeader('Content-Type', (r.blob && r.blob.contentType) || 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    const { Readable } = require('stream');
    Readable.fromWeb(r.stream).pipe(res);
  } catch (e) {
    res.status(500).end('error');
  }
};
