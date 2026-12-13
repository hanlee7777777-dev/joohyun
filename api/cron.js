// 예약 12시간 전 · 1시간 전 알림 (GitHub Actions가 10분마다 호출)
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
    // 12시간 전, 1시간 전 두 번 알림 (예약을 잡을 때 이미 그 시간보다 가까우면 그 알림은 건너뜀)
    const ROUNDS = [
      { col: 'reminded_at', hours: 12, title: '예약 알림 (12시간 전)' },
      { col: 'reminded1_at', hours: 1, title: '예약 알림 (1시간 전)' },
    ];
    let sent = 0, dueAll = 0;
    for (const R of ROUNDS) {
      const due = await q(`SELECT r.id, r.start_at, r.service, c.name, s.name AS staff_name FROM reservations r JOIN customers c ON c.id=r.customer_id LEFT JOIN staff s ON s.id=r.staff_id
        WHERE r.status IN ('대기','확정') AND r.${R.col} IS NULL AND r.start_at > now() AND r.start_at <= now() + interval '${R.hours} hours' AND r.created_at <= r.start_at - interval '${R.hours} hours'
        ORDER BY r.start_at LIMIT 50`);
      dueAll += due.length;
      for (const r of due) {
        const upd = await q(`UPDATE reservations SET ${R.col}=now() ${R.hours === 1 ? ', reminded_at=COALESCE(reminded_at, now())' : ''} WHERE id=$1 AND ${R.col} IS NULL RETURNING id`, [r.id]);
        if (!upd.length) continue;
        const day = new Date(r.start_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' });
        const body = [kst(new Date(r.start_at)) + ' ' + r.name, r.service, r.staff_name].filter(Boolean).join(' · ');
        const out = await L.pushAll(q, { title: R.title, body, url: '/admin?day=' + day, tag: 'resv-' + r.id + '-' + R.hours });
        sent += out.sent;
      }
    }
    res.status(200).json({ ok: true, due: dueAll, sent });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
};
