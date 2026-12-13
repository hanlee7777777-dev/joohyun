// 예약 12시간 전 알림 (GitHub Actions가 30분마다 호출)
// 여러 번 불려도 예약마다 한 번만 보냄
const L = require('./_lib');
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

function kst(d) {
  const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).forEach(x => { p[x.type] = x.value; });
  const wd = new Date(new Date(d).toLocaleString('en-US', { timeZone: 'Asia/Seoul' })).getDay();
  return `${p.month}/${p.day}(${DOW[wd]}) ${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  try {
    await L.ensureTables();
    const q = await L.db();
    const due = await q(`SELECT r.id, r.start_at, r.service, c.name, s.name AS staff_name FROM reservations r JOIN customers c ON c.id=r.customer_id LEFT JOIN staff s ON s.id=r.staff_id
      WHERE r.status IN ('대기','확정') AND r.reminded_at IS NULL AND r.start_at > now() AND r.start_at <= now() + interval '12 hours' AND r.created_at <= r.start_at - interval '12 hours'
      ORDER BY r.start_at LIMIT 50`);
    let sent = 0;
    for (const r of due) {
      const upd = await q(`UPDATE reservations SET reminded_at=now() WHERE id=$1 AND reminded_at IS NULL RETURNING id`, [r.id]);
      if (!upd.length) continue;
      const body = [kst(new Date(r.start_at)) + ' ' + r.name, r.service, r.staff_name].filter(Boolean).join(' · ');
      const out = await L.pushAll(q, { title: '예약 알림 (12시간 전)', body, url: '/admin', tag: 'resv-' + r.id });
      sent += out.sent;
    }
    res.status(200).json({ ok: true, due: due.length, sent });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
};
