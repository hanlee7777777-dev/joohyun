// 온라인 강의 수강생 페이지 API: 로그인 · 내 강의 · 로그아웃
const L = require('./_lib');
module.exports = async (req, res) => {
  L.noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  try {
    if (b.action === 'login') { const e = await L.studentLogin(req, res, String(b.phone || '').slice(0, 90), String(b.code || '').slice(0, 20)); return e ? res.status(e === 'locked' ? 429 : 401).json({ error: e }) : res.json({ ok: true }); }
    if (b.action === 'info') { await L.ensureTables(); const q = await L.db(), w = await L.whoOf(q, req); return res.json({ ...(await L.classInfo(q)), me: w && w.st ? 1 : 0, who: w ? { n: w.name, m: w.con.includes('@') ? 1 : 0 } : null }); }
    if (b.action === 'apply') { const e = await L.applyNew(req, b, res); return e ? res.status(e === 'many' ? 429 : e === 'login' ? 401 : 400).json({ error: e }) : res.json({ ok: true }); }
    if (b.action === 'ask.mine') return res.json(await L.askMine(req, !!b.st));
    if (b.action === 'ask.find') { const e = await L.askFind(req, res, b); return e ? res.status(e === 'locked' ? 429 : 400).json({ error: e }) : res.json({ ok: true }); }
    if (b.action === 'ask.out') { L.askCookie(res, ''); return res.json({ ok: true }); }
    if (b.action === 'ask.send') { const e = await L.askNew(req, res, b, require('./admin').translate); return e ? res.status(e === 'many' ? 429 : 400).json({ error: e }) : res.json({ ok: true }); }
    if (b.action === 'ask.photo') { const e = await L.askPhoto(req, b); return e ? res.status(e === 'many' ? 429 : e === 'login' ? 401 : 400).json({ error: e }) : res.json({ ok: true }); }
    const s = await L.studentOf(req);
    if (b.action === 'logout') { if (s) { const q = await L.db(); await q(`DELETE FROM student_devices WHERE id=$1`, [s.device]); } L.classCookie(res, null); return res.json({ ok: true }); }
    if (!['me', 'watch', 'agree', 'fb.send', 'fb.buy'].includes(b.action)) return res.status(400).json({ error: 'err' });
    if (!s) return res.status(401).json({ error: 'login' });
    if (!s.live || !s.begun) return res.status(401).json({ error: s.live ? 'early' : 'ended' });
    if (b.action === 'agree') { // 약관 동의: 날짜·시간과 약관 날짜를 남김
      if (b.ver !== L.TERMS) return res.status(400).json({ error: 'err' });
      const q = await L.db(); await q(`UPDATE students SET terms_ver=$2, terms_at=now() WHERE id=$1 AND terms_ver IS DISTINCT FROM $2`, [s.id, L.TERMS]); return res.json({ ok: true });
    }
    if (!s.agreed) return res.status(403).json({ error: 'terms' });
    if (b.action === 'fb.buy') { const e = await L.fbOrder(await L.db(), s, b); return e ? res.status(e === 'many' ? 429 : 400).json({ error: e }) : res.json({ ok: true }); }
    if (b.action === 'fb.send') { const e = await L.fbNew(await L.db(), s, b, require('./admin').translate); return e ? res.status(e === 'many' ? 429 : 400).json({ error: e }) : res.json({ ok: true }); }
    const q = await L.db(); await q(`UPDATE student_devices SET last_at=now() WHERE id=$1`, [s.device]);
    if (b.action === 'watch') { // 시청 기록: seen = 10초 칸마다 봤으면 1
      const t = String(b.t || '').trim().slice(0, 170), p = Number(b.p), d = Number(b.d), seen = String(b.b || '');
      if (!t || !(d > 0 && d < 36000) || !(p >= 0 && p <= d + 1) || !/^[01]+$/.test(seen) || seen.length !== Math.ceil(d / 10)) return res.status(400).json({ error: 'err' });
      const o = (await q(`SELECT seen FROM student_watch WHERE student_id=$1 AND title=$2`, [s.id, t]))[0];
      if (!o && (await q(`SELECT count(*)::int AS n FROM student_watch WHERE student_id=$1`, [s.id]))[0].n >= 400) return res.status(400).json({ error: 'err' });
      const m = o && o.seen.length === seen.length ? [...seen].map((x, i) => (x === '1' || o.seen[i] === '1' ? '1' : '0')).join('') : seen;
      await q(`INSERT INTO student_watch(student_id, title, pos, dur, seen) VALUES($1,$2,$3,$4,$5) ON CONFLICT (student_id, title) DO UPDATE SET pos=EXCLUDED.pos, dur=EXCLUDED.dur, seen=EXCLUDED.seen, at=now()`, [s.id, t, p, d, m]);
      return res.json({ ok: true });
    }
    // 자동 로그인으로 들어온 것도 기록 (같은 기기는 30분에 한 번)
    if (b.open && !(await q(`SELECT 1 FROM student_logs WHERE student_id=$1 AND dev=$2 AND at > now() - interval '30 minutes' LIMIT 1`, [s.id, s.device])).length) await L.studentLog(q, req, s.id, s.device, 'visit');
    const w = {}; for (const r of await q(`SELECT title, pos, dur, seen, extract(epoch FROM at)*1000 AS at FROM student_watch WHERE student_id=$1`, [s.id])) w[r.title] = { t: r.pos, d: r.dur, b: r.seen, a: Number(r.at) };
    const v = {}; for (const r of await q(`SELECT key, value FROM settings WHERE key IN ('course','course_tr')`)) v[r.key] = JSON.parse(r.value);
    const own = L.ownedOf(s); // 안 산 강의와 기간이 끝난 강의는 영상 정보를 보내지 않음
    const c = v.course && { title: v.course.title, lessons: v.course.lessons.map((l, i) => { const id = L.lessonId(l, i); return !own || (own[id] || {}).on ? { ...l, id } : { ...l, id, clip: '', pre: '', more: l.more || '', parts: (l.parts || []).map(p => ({ t: p.t, m: p.m })) }; }) };
    return res.json({ id: s.id, name: s.name, tail: (p => p.includes('@') ? p.replace(/^(.{1,2})[^@]*/, '$1***') : p.slice(-4))(L.phoneKey(s.phone)), end: s.end_day, course: c || null, tr: v.course_tr || {}, watch: w, own, fb: await L.fbMine(q, s), ...(await L.fbOffer(q, s)) });
  } catch (e) { return res.status(500).json({ error: 'err' }); }
};
