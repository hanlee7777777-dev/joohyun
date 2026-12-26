// 온라인 강의 수강생 페이지 API: 로그인 · 내 강의 · 로그아웃
const L = require('./_lib');
module.exports = async (req, res) => {
  L.noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  try {
    if (b.action === 'login') { const e = await L.studentLogin(req, res, String(b.phone || '').slice(0, 40), String(b.code || '').slice(0, 20)); return e ? res.status(e === 'locked' ? 429 : 401).json({ error: e }) : res.json({ ok: true }); }
    const s = await L.studentOf(req);
    if (b.action === 'logout') { if (s) { const q = await L.db(); await q(`DELETE FROM student_devices WHERE id=$1`, [s.device]); } L.classCookie(res, null); return res.json({ ok: true }); }
    if (b.action !== 'me') return res.status(400).json({ error: 'err' });
    if (!s) return res.status(401).json({ error: 'login' });
    if (!s.live || !s.begun) return res.status(401).json({ error: s.live ? 'early' : 'ended' });
    const q = await L.db(); await q(`UPDATE student_devices SET last_at=now() WHERE id=$1`, [s.device]);
    const v = {}; for (const r of await q(`SELECT key, value FROM settings WHERE key IN ('course','course_tr')`)) v[r.key] = JSON.parse(r.value);
    const c = v.course && { title: v.course.title, lessons: v.course.lessons };
    return res.json({ id: s.id, name: s.name, tail: L.phoneKey(s.phone).slice(-4), end: s.end_day, course: c || null, tr: v.course_tr || {} });
  } catch (e) { return res.status(500).json({ error: 'err' }); }
};
