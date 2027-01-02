// 제이주현 관리자 API (예약 · 고객 · 시술기록 · 사진 · 직원)
const L = require('./_lib');
const { koCity } = require('./_cities');
// 큰 데이터센터가 있는 작은 도시: 사람이 아닌 자동 접속일 가능성이 있어 '의심' 표시만 함 (방문자 수에서 빼지 않음)
const DC = {
  US: 'VA:Ashburn|VA:Sterling|VA:Boydton|OR:Boardman|OR:Prineville|OR:The Dalles|OR:Umatilla|OR:Hermiston|WA:Quincy|IA:Council Bluffs|IA:Altoona|NE:Papillion|NE:Springfield|NC:Forest City|NC:Lenoir|NM:Los Lunas|OH:New Albany|SC:Moncks Corner|OK:Pryor|UT:Eagle Mountain|TN:Gallatin|IL:DeKalb|AL:Bridgeport|CA:Mountain View|CA:Menlo Park',
  SE: 'Lulea', DK: 'Odense', IE: 'Clonee', FI: 'Hamina|Lappeenranta', BE: 'Saint-Ghislain', NL: 'Eemshaven|Middenmeer', DE: 'Falkenstein', FR: 'Roubaix|Gravelines', CA: 'Beauharnois'
};
const pn = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const DCS = {}; for (const c in DC) DCS[c] = new Set(DC[c].split('|').map(x => c === 'US' ? x.slice(0, 2) + pn(x.slice(3)) : pn(x)));
const isDC = (cc, r, c) => !!DCS[cc] && DCS[cc].has((cc === 'US' ? String(r) : '') + pn(c));

const STATUS = ['대기', '확정', '취소', '완료'];
const int = v => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Math.round(Number(v)));
const str = (v, n = 2000) => (v === null || v === undefined ? null : String(v).trim().slice(0, n) || null);
const sayRead = async (q, k, d) => { const r = (await q(`SELECT value FROM settings WHERE key=$1`, [k]))[0]; try { return r ? JSON.parse(r.value) : d; } catch (e) { return d; } }, sayWrite = (q, k, v) => q(`INSERT INTO settings(key, value) VALUES($1, $2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [k, JSON.stringify(v)]);
const sayAll = async q => ({ list: await sayRead(q, 'say', []), base: await sayRead(q, 'say_base', {}) });
const phoneNorm = p => (p ? String(p).replace(/[^0-9+]/g, '') : null);

async function findOrCreateCustomer(q, b) {
  if (b.customer_id) return int(b.customer_id);
  const name = str(b.customer_name, 50);
  if (!name) throw new Error('고객 이름을 입력해 주세요');
  const phone = phoneNorm(b.customer_phone);
  if (phone) {
    const ex = await q(`SELECT id FROM customers WHERE phone=$1 ORDER BY id LIMIT 1`, [phone]);
    if (ex.length) return ex[0].id;
  }
  const r = await q(`INSERT INTO customers(name, phone) VALUES($1,$2) RETURNING id`, [name, phone]);
  return r[0].id;
}

// 시술에 쓴 모발: 이전 기록을 되돌리고 새로 차감
async function setUsage(q, visitId, items) {
  const old = await q(`SELECT id, item_id, change FROM inventory_logs WHERE visit_id=$1 AND reason='사용'`, [visitId]);
  for (const l of old) await q(`UPDATE inventory_items SET qty=qty-$2 WHERE id=$1`, [l.item_id, l.change]);
  if (old.length) await q(`DELETE FROM inventory_logs WHERE visit_id=$1 AND reason='사용'`, [visitId]);
  const merged = {};
  for (const it of items || []) { const id = int(it.item_id), n = int(it.qty); if (id && n > 0) merged[id] = (merged[id] || 0) + n; }
  for (const [id, n] of Object.entries(merged)) {
    await q(`INSERT INTO inventory_logs(item_id, change, reason, visit_id) VALUES($1,$2,'사용',$3)`, [Number(id), -n, visitId]);
    await q(`UPDATE inventory_items SET qty=qty-$2 WHERE id=$1`, [Number(id), n]);
  }
}

// ---------- 고객 등급 ----------
const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;
// 번역. DEEPL_KEY 환경변수가 있으면 DeepL, 없으면 구글 번역(무료 공개 주소)을 사용
const TR_LANGS = ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'th', 'es', 'es-MX', 'it', 'hy'];
const DEEPL_TGT = { en: 'EN-US', ja: 'JA', 'zh-CN': 'ZH-HANS', 'zh-TW': 'ZH-HANT', es: 'ES', 'es-MX': 'ES-419', it: 'IT', ko: 'KO' };
function fixBrand(t) { return String(t || '').replace(/Jay\s?Joo-?hyu?e?n|J\s?Joohyun|JJoohyun|Jejuhyun|Je-?ju-?hyeon/gi, 'J.JOOHYUN'); }
async function translate(text, sl, tl) {
  sl = TR_LANGS.indexOf(sl) >= 0 ? sl : 'auto'; tl = TR_LANGS.indexOf(tl) >= 0 ? tl : 'en';
  let src = String(text);
  if (tl !== 'ko') src = src.replace(/제이\s?주현/g, 'J.JOOHYUN');
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 9000);
  try {
    const key = process.env.DEEPL_KEY;
    if (key && DEEPL_TGT[tl] && (sl === 'auto' || DEEPL_TGT[sl])) {
      const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
      const body = { text: [src], target_lang: DEEPL_TGT[tl], preserve_formatting: true };
      if (sl !== 'auto') body.source_lang = sl.slice(0, 2).toUpperCase();
      const r = await fetch(host + '/v2/translate', { method: 'POST', signal: ac.signal, headers: { 'Authorization': 'DeepL-Auth-Key ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('번역 실패 (' + r.status + ')');
      const j = await r.json(); const t = j.translations && j.translations[0] || {};
      return { text: fixBrand((t.text || '').trim()), src: String(t.detected_source_language || sl).toLowerCase() };
    }
    const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + encodeURIComponent(sl === 'es-MX' ? 'es' : sl) + '&tl=' + encodeURIComponent(tl === 'es-MX' ? 'es' : tl) + '&dt=t', { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'q=' + encodeURIComponent(src) });
    if (!r.ok) throw new Error('번역 실패 (' + r.status + ')');
    const j = await r.json();
    const out = (Array.isArray(j && j[0]) ? j[0].map(x => (x && x[0]) || '').join('') : '').trim();
    return { text: fixBrand(out), src: (j && typeof j[2] === 'string') ? j[2] : sl };
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? '번역 시간이 초과됐어요' : (e.message || '번역 실패'));
  } finally { clearTimeout(tm); }
}
async function translateKoEn(text) { return (await translate(text, 'ko', 'en')).text; }
const DEFAULT_GRADES = { basis: 'year', levels: [
  { name: 'VIP', min: 3000000, benefit: '' },
  { name: '골드', min: 2000000, benefit: '' },
  { name: '실버', min: 1000000, benefit: '' },
  { name: '일반', min: 0, benefit: '' },
] };
async function getGrades(q) {
  const r = await q(`SELECT value FROM settings WHERE key='grades'`);
  try { if (r[0]) { const g = JSON.parse(r[0].value); if (g && Array.isArray(g.levels) && g.levels.length) return g; } } catch (e) {}
  return DEFAULT_GRADES;
}
function gradeOf(G, spent, manual) {
  const lv = G.levels;
  if (manual) { const m = lv.find(l => l.name === manual); if (m) return { name: m.name, idx: lv.indexOf(m), manual: true }; }
  for (let i = 0; i < lv.length; i++) if ((spent || 0) >= (lv[i].min || 0)) return { name: lv[i].name, idx: i, manual: false };
  return { name: lv[lv.length - 1].name, idx: lv.length - 1, manual: false };
}
// 고객별 누적 결제(등급 기준 기간)와 시술 횟수
async function custStats(q, G, ids) {
  if (!ids.length) return {};
  const since = G.basis === 'all' ? '1900-01-01' : null;
  const rows = await q(`SELECT customer_id AS id, COALESCE(SUM(price) FILTER (WHERE visit_date >= COALESCE($2::date, (now() AT TIME ZONE 'Asia/Seoul')::date - 365)),0)::bigint AS spent, COALESCE(SUM(price),0)::bigint AS spent_all, COUNT(*)::int AS cnt, MIN(visit_date)::text AS first_visit, MAX(visit_date)::text AS last_visit FROM visits WHERE customer_id = ANY($1::int[]) GROUP BY customer_id`, [ids, since]);
  const m = {}; rows.forEach(r => { m[r.id] = { spent: Number(r.spent), spent_all: Number(r.spent_all), cnt: r.cnt, first_visit: r.first_visit, last_visit: r.last_visit }; });
  return m;
}
async function withGrades(q, list, idKey = 'id', manualKey = 'grade_manual') {
  const G = await getGrades(q);
  const ids = [...new Set(list.map(x => x[idKey]).filter(Boolean))];
  const st = await custStats(q, G, ids);
  list.forEach(x => { const t = st[x[idKey]] || { spent: 0, spent_all: 0, cnt: 0 }; const g = gradeOf(G, t.spent, x[manualKey]); x.grade = g.name; x.grade_idx = g.idx; x.grade_manual_on = g.manual; x.spent = t.spent; x.spent_all = t.spent_all; x.visit_cnt = t.cnt; if (t.first_visit) x.first_visit = t.first_visit; });
  return list;
}

async function delParts(rows) {
  const ps = rows.flatMap(r => (typeof r.parts === 'string' ? JSON.parse(r.parts) : r.parts || []).map(p => p.p)); if (!ps.length) return;
  try { const { del } = await import('@vercel/blob'); await del(ps); } catch (e) {}
}
let S_RV = false; // 재방문 칸을 한 번만 준비
const A = {
  async 'staff.list'(q) { return q(`SELECT id, name, active FROM staff ORDER BY active DESC, id`); },
  async 'staff.save'(q, b) {
    const name = str(b.name, 30); if (!name) throw new Error('이름을 입력해 주세요');
    if (b.id) return (await q(`UPDATE staff SET name=$2, active=COALESCE($3, active) WHERE id=$1 RETURNING *`, [int(b.id), name, b.active === undefined ? null : !!b.active]))[0];
    return (await q(`INSERT INTO staff(name) VALUES($1) RETURNING *`, [name]))[0];
  },
  async 'staff.toggle'(q, b) { return (await q(`UPDATE staff SET active=NOT active WHERE id=$1 RETURNING *`, [int(b.id)]))[0]; },

  async 'cust.search'(q, b) {
    const s = str(b.q, 50);
    const like = s ? '%' + s.replace(/[%_]/g, '') + '%' : '%';
    const digits = s ? s.replace(/[^0-9]/g, '') : '';
    const rows = await q(`SELECT c.id, c.name, c.phone, c.grade_manual,
        (SELECT max(visit_date)::text FROM visits v WHERE v.customer_id=c.id) AS last_visit,
        (SELECT min(start_at) FROM reservations r WHERE r.customer_id=c.id AND r.start_at>now() AND r.status<>'취소') AS next_resv
      FROM customers c
      WHERE c.name ILIKE $1 OR ($2<>'' AND c.phone LIKE '%'||$2||'%')
      ORDER BY c.id DESC LIMIT 500`, [like, digits]);
    await withGrades(q, rows);
    return b.grade ? rows.filter(r => r.grade === b.grade) : rows;
  },
  async 'cust.get'(q, b) {
    const id = int(b.id);
    const c = (await q(`SELECT * FROM customers WHERE id=$1`, [id]))[0];
    if (!c) throw new Error('고객을 찾을 수 없어요');
    await withGrades(q, [c]);
    c.visits = await q(`SELECT v.*, v.visit_date::text AS visit_date, s.name AS staff_name, (SELECT json_agg(json_build_object('item_id', l.item_id, 'qty', -l.change, 'label', concat_ws(' ', i.brand, i.color, CASE WHEN i.length_cm IS NULL THEN NULL ELSE i.length_cm || 'cm' END), 'unit', i.unit) ORDER BY l.id) FROM inventory_logs l JOIN inventory_items i ON i.id=l.item_id WHERE l.visit_id=v.id AND l.reason='사용') AS items FROM visits v LEFT JOIN staff s ON s.id=v.staff_id WHERE v.customer_id=$1 ORDER BY v.visit_date DESC, v.id DESC`, [id]);
    c.reservations = await q(`SELECT r.*, s.name AS staff_name, vv.price AS visit_price FROM reservations r LEFT JOIN staff s ON s.id=r.staff_id LEFT JOIN visits vv ON vv.id=r.visit_id WHERE r.customer_id=$1 ORDER BY r.start_at DESC LIMIT 50`, [id]);
    c.photos = await q(`SELECT id, visit_id, created_at FROM photos WHERE customer_id=$1 ORDER BY id DESC`, [id]);
    return c;
  },
  async 'cust.save'(q, b) {
    const name = str(b.name, 50); if (!name) throw new Error('이름을 입력해 주세요');
    const vals = [name, phoneNorm(b.phone), str(b.memo, 5000), str(b.grade_manual, 20)];
    if (b.id) return (await q(`UPDATE customers SET name=$2, phone=$3, memo=$4, grade_manual=$5 WHERE id=$1 RETURNING *`, [int(b.id), ...vals]))[0];
    return (await q(`INSERT INTO customers(name, phone, memo, grade_manual) VALUES($1,$2,$3,$4) RETURNING *`, vals))[0];
  },
  async 'grades.get'(q) { return getGrades(q); },
  async 'site.get'(q) {
    const r = await q(`SELECT value FROM settings WHERE key='site_cfg'`);
    let c = {}; try { c = JSON.parse(r[0] ? r[0].value : '{}') || {}; } catch (e) { c = {}; }
    return { cls: c.cls === true, pops: L.popsOf(c), popMin: L.popMinOf(c) };
  },
  async 'site.set'(q, b) {
    const r = await q(`SELECT value FROM settings WHERE key='site_cfg'`);
    let c = {}; try { c = JSON.parse(r[0] ? r[0].value : '{}') || {}; } catch (e) { c = {}; }
    if (Array.isArray(b.pops)) c.pops = L.POPS.filter(x => b.pops.includes(x)); // 켜 둔 홈 팝업
    if ('cls' in b) c.cls = b.cls === true; // 수강 페이지의 온라인 강의 신청 버튼
    if (L.POP_MIN.includes(Number(b.popMin))) c.popMin = Number(b.popMin);
    await q(`INSERT INTO settings(key, value) VALUES('site_cfg', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify(c)]);
    return { cls: c.cls === true, pops: L.popsOf(c), popMin: L.popMinOf(c) };
  },
  async 'memo.list'(q) {
    const r = await q(`SELECT value FROM settings WHERE key='memos'`);
    try { const v = r[0] ? JSON.parse(r[0].value) : []; return Array.isArray(v) ? v : []; } catch (e) { return []; }
  },
  async 'tr.text'(q, b) {
    const text = str(b.text, 5000); if (!text) return { text: '', src: '' };
    return translate(text, String(b.sl || 'auto'), String(b.tl || 'en'));
  },
  /* 예약 확인 문구: 한 건씩 따로 저장 (msg:번호), 최근 100건 */
  async 'msg.list'(q) {
    return (await q(`SELECT key, value FROM settings WHERE key LIKE 'msg:%' ORDER BY updated_at DESC LIMIT 100`)).map((r) => ({ ...JSON.parse(r.value), id: r.key.slice(4) }));
  },
  async 'msg.save'(q, b) {
    const m = b.msg || {}, s = m.s || {}, t = (v, n) => String(v == null ? '' : v).slice(0, n), num = (v) => (Number(v) > 0 ? Math.round(Number(v)) : null);
    if (!/^\d{10,16}$/.test(String(m.id)) || !t(m.name, 40).trim()) throw new Error('손님 이름을 입력해 주세요');
    const v = { name: t(m.name, 40).trim(), date: t(m.date, 10), time: t(m.time, 5), svc: t(m.svc, 60), dep: num(m.dep), s: { len: t(s.len, 10), col: t(s.col, 10), no: t(s.no, 30), sty: t(s.sty, 10), tip: t(s.tip, 10), add: t(s.add, 10), rm: t(s.rm, 10), sh: t(s.sh, 10), boss: t(s.boss, 20), sum: num(s.sum) }, kind: Number(m.kind) || 0, txt: t(m.txt, 4000) };
    await q(`INSERT INTO settings(key, value) VALUES($1, $2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, ['msg:' + m.id, JSON.stringify(v)]);
    await q(`DELETE FROM settings WHERE key LIKE 'msg:%' AND key NOT IN (SELECT key FROM settings WHERE key LIKE 'msg:%' ORDER BY updated_at DESC LIMIT 100)`);
    return { ok: true };
  },
  async 'msg.delete'(q, b) { await q(`DELETE FROM settings WHERE key=$1`, ['msg:' + String(b.id || '')]); return { ok: true }; },
  async 'memo.translate'(q, b) {
    const text = str(b.text, 5000); if (!text) return { en: '' };
    return { en: (await translate(text, 'ko', String(b.tl || 'en'))).text };
  },
  async 'memo.save'(q, b) {
    const list = (Array.isArray(b.memos) ? b.memos : []).slice(0, 200)
      .map(m => ({ id: str(m.id, 40) || String(Date.now()) + Math.random().toString(36).slice(2, 6), title: str(m.title, 60) || '', text: str(m.text, 5000) || '', en: str(m.en, 6000) || '', tl: TR_LANGS.indexOf(m.tl) >= 0 ? m.tl : undefined }))
      .filter(m => m.title || m.text);
    let failed = 0;
    for (const m of list) {
      if (!m.en && HANGUL.test(m.text)) { try { m.en = (await translate(m.text, 'ko', m.tl || 'en')).text; } catch (e) { failed++; } }
    }
    await q(`INSERT INTO settings(key, value) VALUES('memos', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify(list)]);
    return { memos: list, failed };
  },
  async 'grades.save'(q, b) {
    const basis = b.basis === 'all' ? 'all' : 'year';
    const seen = new Set();
    const levels = (Array.isArray(b.levels) ? b.levels : []).map(l => ({ name: str(l.name, 12), min: Math.max(0, int(l.min) || 0), benefit: str(l.benefit, 100) || '' }))
      .filter(l => l.name && !seen.has(l.name) && seen.add(l.name)).sort((x, y) => y.min - x.min).slice(0, 6);
    if (!levels.length) throw new Error('등급을 하나 이상 넣어 주세요');
    levels[levels.length - 1].min = 0;
    const G = { basis, levels };
    await q(`INSERT INTO settings(key, value) VALUES('grades', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify(G)]);
    return G;
  },
  async 'cust.delete'(q, b) {
    const id = int(b.id);
    const ph = await q(`SELECT path FROM photos WHERE customer_id=$1`, [id]);
    if (ph.length) { try { const { del } = await import('@vercel/blob'); await del(ph.map(p => p.path)); } catch (e) {} }
    await q(`DELETE FROM customers WHERE id=$1`, [id]); return { ok: true };
  },

  async 'resv.range'(q, b) {
    const rows = await q(`SELECT r.*, c.name AS customer_name, c.phone AS customer_phone, c.grade_manual, s.name AS staff_name, vv.price AS visit_price
      FROM reservations r JOIN customers c ON c.id=r.customer_id LEFT JOIN staff s ON s.id=r.staff_id LEFT JOIN visits vv ON vv.id=r.visit_id
      WHERE r.start_at >= $1::timestamptz AND r.start_at < $2::timestamptz ORDER BY r.start_at`, [b.from, b.to]);
    return withGrades(q, rows, 'customer_id');
  },
  async 'resv.save'(q, b) {
    if (!b.start_at) throw new Error('날짜와 시간을 입력해 주세요');
    const status = STATUS.includes(b.status) ? b.status : '대기';
    const cid = await findOrCreateCustomer(q, b);
    const vals = [cid, b.start_at, str(b.service, 100), int(b.staff_id), int(b.deposit), status, str(b.memo, 2000)];
    let r;
    if (b.id) r = (await q(`UPDATE reservations SET customer_id=$2, reminded_at=CASE WHEN start_at IS DISTINCT FROM $3::timestamptz THEN NULL ELSE reminded_at END, reminded1_at=CASE WHEN start_at IS DISTINCT FROM $3::timestamptz THEN NULL ELSE reminded1_at END, start_at=$3::timestamptz, service=$4, staff_id=$5, deposit=$6, status=$7, memo=$8 WHERE id=$1 RETURNING *`, [int(b.id), ...vals]))[0];
    else r = (await q(`INSERT INTO reservations(customer_id, start_at, service, staff_id, deposit, status, memo) VALUES($1,$2::timestamptz,$3,$4,$5,$6,$7) RETURNING *`, vals))[0];
    // 완료로 바꾸면 시술 기록을 자동으로 남김
    if (r && status === '완료' && !r.visit_id) {
      const v = (await q(`INSERT INTO visits(customer_id, visit_date, service, staff_id, price, memo) VALUES($1, ($2::timestamptz AT TIME ZONE 'Asia/Seoul')::date, $3, $4, $5, $6) RETURNING id`, [cid, r.start_at, r.service, r.staff_id, int(b.price), r.memo]))[0];
      r = (await q(`UPDATE reservations SET visit_id=$2 WHERE id=$1 RETURNING *`, [r.id, v.id]))[0];
    } else if (r && r.visit_id && int(b.price) !== null) {
      await q(`UPDATE visits SET price=$2 WHERE id=$1`, [r.visit_id, int(b.price)]);
    }
    return r;
  },
  async 'resv.delete'(q, b) { await q(`DELETE FROM reservations WHERE id=$1`, [int(b.id)]); return { ok: true }; },

  async 'visit.save'(q, b) {
    if (!b.visit_date) throw new Error('날짜를 입력해 주세요');
    const vals = [int(b.customer_id), b.visit_date, str(b.service, 100), int(b.staff_id), int(b.price), str(b.memo, 3000)];
    let v;
    if (b.id) v = (await q(`UPDATE visits SET customer_id=$2, visit_date=$3::date, service=$4, staff_id=$5, price=$6, memo=$7 WHERE id=$1 RETURNING *`, [int(b.id), ...vals]))[0];
    else v = (await q(`INSERT INTO visits(customer_id, visit_date, service, staff_id, price, memo) VALUES($1,$2::date,$3,$4,$5,$6) RETURNING *`, vals))[0];
    if (v && Array.isArray(b.items)) await setUsage(q, v.id, b.items);
    return v;
  },
  async 'visit.delete'(q, b) { const id = int(b.id); await setUsage(q, id, []); await q(`DELETE FROM visits WHERE id=$1`, [id]); return { ok: true }; },

  // ---------- 재고 ----------
  async 'inv.list'(q, b) {
    return q(`SELECT i.*, (SELECT COALESCE(SUM(-change),0) FROM inventory_logs l WHERE l.item_id=i.id AND l.reason='사용' AND l.created_at > now() - interval '30 days') AS used30
      FROM inventory_items i ${b.all ? '' : 'WHERE i.active'} ORDER BY i.active DESC, (i.qty <= i.low_qty) DESC, i.brand, i.color, i.length_cm`);
  },
  async 'inv.save'(q, b) {
    const brand = str(b.brand, 50); if (!brand) throw new Error('브랜드(제품명)를 입력해 주세요');
    const vals = [brand, str(b.color, 50), int(b.length_cm), str(b.unit, 10) || '가닥', Math.max(0, int(b.low_qty) || 0), str(b.memo, 1000)];
    if (b.id) return (await q(`UPDATE inventory_items SET brand=$2, color=$3, length_cm=$4, unit=$5, low_qty=$6, memo=$7 WHERE id=$1 RETURNING *`, [int(b.id), ...vals]))[0];
    const it = (await q(`INSERT INTO inventory_items(brand, color, length_cm, unit, low_qty, memo) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`, vals))[0];
    const init = int(b.qty);
    if (init) { await q(`INSERT INTO inventory_logs(item_id, change, reason, memo) VALUES($1,$2,'입고','처음 등록')`, [it.id, init]); return (await q(`UPDATE inventory_items SET qty=qty+$2 WHERE id=$1 RETURNING *`, [it.id, init]))[0]; }
    return it;
  },
  async 'inv.adjust'(q, b) {
    const id = int(b.item_id); let change = int(b.change);
    const reason = ['입고', '출고', '조정', '반품'].includes(b.reason) ? b.reason : '조정';
    if (b.set_to !== undefined && b.set_to !== '') { const cur = (await q(`SELECT qty FROM inventory_items WHERE id=$1`, [id]))[0]; if (!cur) throw new Error('품목이 없어요'); change = int(b.set_to) - cur.qty; }
    if (!change) throw new Error('수량을 입력해 주세요');
    if (reason === '출고' && change > 0) change = -change;
    await q(`INSERT INTO inventory_logs(item_id, change, reason, memo) VALUES($1,$2,$3,$4)`, [id, change, reason, str(b.memo, 500)]);
    return (await q(`UPDATE inventory_items SET qty=qty+$2 WHERE id=$1 RETURNING *`, [id, change]))[0];
  },
  async 'inv.toggle'(q, b) { return (await q(`UPDATE inventory_items SET active=NOT active WHERE id=$1 RETURNING *`, [int(b.id)]))[0]; },
  async 'inv.logs'(q, b) {
    return q(`SELECT l.*, c.name AS customer_name, v.visit_date::text AS visit_date FROM inventory_logs l LEFT JOIN visits v ON v.id=l.visit_id LEFT JOIN customers c ON c.id=v.customer_id WHERE l.item_id=$1 ORDER BY l.id DESC LIMIT 100`, [int(b.item_id)]);
  },

  // ---------- 알림 기기 ----------
  async 'push.subscribe'(q, b) {
    const sub = b.sub || {}; const k = sub.keys || {};
    if (!sub.endpoint || !k.p256dh || !k.auth) throw new Error('알림 정보가 올바르지 않아요');
    await q(`INSERT INTO push_subs(endpoint, p256dh, auth, label) VALUES($1,$2,$3,$4) ON CONFLICT (endpoint) DO UPDATE SET p256dh=EXCLUDED.p256dh, auth=EXCLUDED.auth, label=EXCLUDED.label`, [sub.endpoint, k.p256dh, k.auth, str(b.label, 60)]);
    return { ok: true };
  },
  async 'push.unsubscribe'(q, b) { await q(`DELETE FROM push_subs WHERE endpoint=$1`, [String(b.endpoint || '')]); return { ok: true }; },
  async 'push.list'(q) { return q(`SELECT id, label, created_at, endpoint FROM push_subs ORDER BY id`); },
  async 'push.last'(q) { const r = (await q(`SELECT value FROM settings WHERE key='push_apply'`))[0]; return r ? JSON.parse(r.value) : null; },
  async 'push.delete'(q, b) { await q(`DELETE FROM push_subs WHERE id=$1`, [int(b.id)]); return { ok: true }; },
  async 'push.test'(q, b) { return L.pushAll(q, { title: '제이주현 관리자', body: '알림이 잘 도착했어요. 예약 시간 전과 온라인 수강 신청이 들어올 때 이렇게 알려드려요 💗', url: '/admin' }, b.endpoint || null); },

  // ---------- 매출 ----------
  // 현재 접속자: 100초 안에 신호가 온 사람 (화면을 보고 있으면 40초마다 신호가 옴)
  async 'visits.live'(q) {
    if (!S_RV) { await q(`ALTER TABLE live_now ADD COLUMN IF NOT EXISTS rv SMALLINT`); S_RV = true; }
    await q(`DELETE FROM live_now WHERE at < now() - interval '30 minutes'`);
    return q(`SELECT path, lang, country, device, rv, (left_at IS NOT NULL OR at < now() - interval '100 seconds') AS gone, GREATEST(0, EXTRACT(EPOCH FROM now() - COALESCE(left_at, at)))::int AS ago FROM live_now WHERE COALESCE(left_at, at) > now() - interval '20 minutes' ORDER BY COALESCE(left_at, at) DESC LIMIT 500`); // gone = 최근 20분 안에 나간 사람
  },
  async 'visits.stats'(q, b) {
    const from = /^\d{4}-\d{2}-\d{2}$/.test(b.from || '') ? b.from : null, to = /^\d{4}-\d{2}-\d{2}$/.test(b.to || '') ? b.to : null;
    if (!from || !to) throw new Error('기간이 올바르지 않아요');
    const P = [from, to], W = `day >= $1::date AND day < $2::date`;
    const [tot] = await q(`SELECT COUNT(*)::int AS views, COUNT(*) FILTER (WHERE uniq)::int AS visitors, COUNT(*) FILTER (WHERE uniq AND mobile AND device IS DISTINCT FROM 'tablet')::int AS phone, COUNT(*) FILTER (WHERE uniq AND device='tablet')::int AS tablet, COUNT(*) FILTER (WHERE uniq AND mobile IS NOT TRUE)::int AS pc, COUNT(*) FILTER (WHERE uniq AND device IS NULL)::int AS dev_old, COUNT(*) FILTER (WHERE uniq AND lang<>'ko')::int AS foreign_lang FROM pageviews WHERE ${W}`, P);
    const days = await q(`SELECT day::text AS day, COUNT(*)::int AS views, COUNT(*) FILTER (WHERE uniq)::int AS visitors FROM pageviews WHERE ${W} GROUP BY day ORDER BY day`, P);
    const pages = await q(`WITH v AS (SELECT path, ref, sid, dur_ms, ROW_NUMBER() OVER (PARTITION BY sid ORDER BY ts DESC) AS rn FROM pageviews WHERE ${W})
      SELECT path, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ref IS NOT NULL)::int AS entry, COUNT(*) FILTER (WHERE ref IS NULL)::int AS inner,
        COUNT(*) FILTER (WHERE sid IS NOT NULL)::int AS tracked, COUNT(*) FILTER (WHERE sid IS NOT NULL AND rn = 1)::int AS exits,
        ROUND(AVG(LEAST(dur_ms, 1800000)) FILTER (WHERE dur_ms IS NOT NULL))::int AS avg_ms
      FROM v GROUP BY path ORDER BY n DESC LIMIT 12`, P);
    const clicks = await q(`SELECT kind AS k, COUNT(*)::int AS n FROM page_clicks WHERE ${W} GROUP BY kind ORDER BY n DESC`, P);
    const clickPages = await q(`SELECT path, COUNT(*)::int AS n FROM page_clicks WHERE ${W} AND kind IN ('kakao','line','tel','sms','dm','form_kakao','form_line','form_sms') GROUP BY path ORDER BY n DESC LIMIT 10`, P);
    const [sess] = await q(`SELECT COUNT(*)::int AS sessions, ROUND(AVG(t))::int AS avg_ms, ROUND(AVG(c),1)::float AS avg_pages FROM (SELECT sid, SUM(LEAST(COALESCE(dur_ms,0),1800000)) AS t, COUNT(*) AS c FROM pageviews WHERE ${W} AND sid IS NOT NULL GROUP BY sid) x`, P);
    const [ct] = await q(`SELECT COUNT(DISTINCT sid)::int AS contact_sessions FROM page_clicks WHERE ${W} AND kind IN ('kakao','line','tel','sms','dm','form_kakao','form_line','form_sms')`, P);
    const entries = await q(`SELECT path, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND ref IS NOT NULL GROUP BY path ORDER BY n DESC LIMIT 10`, P);
    const flows = await q(`SELECT prev, path, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND prev IS NOT NULL GROUP BY prev, path ORDER BY n DESC LIMIT 15`, P);
    const refs = await q(`SELECT ref AS k, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND ref IS NOT NULL GROUP BY ref ORDER BY n DESC LIMIT 10`, P);
    const countries = await q(`SELECT COALESCE(country,'?') AS k, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND uniq GROUP BY 1 ORDER BY n DESC LIMIT 300`, P);
    const hours = await q(`SELECT EXTRACT(HOUR FROM ts AT TIME ZONE 'Asia/Seoul')::int AS h, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE uniq)::int AS u FROM pageviews WHERE ${W} GROUP BY 1 ORDER BY 1`, P);
    const hourClicks = await q(`SELECT EXTRACT(HOUR FROM ts AT TIME ZONE 'Asia/Seoul')::int AS h, COUNT(*)::int AS n FROM page_clicks WHERE ${W} AND kind IN ('kakao','line','tel','sms','dm','form_kakao','form_line','form_sms') GROUP BY 1 ORDER BY 1`, P);
    const c0 = await q(`SELECT MIN(ts) AS t FROM pageviews WHERE region IS NOT NULL OR city IS NOT NULL`); // 지역 기록을 시작한 때
    const PO = [...P, c0[0] && c0[0].t ? new Date(c0[0].t).toISOString() : new Date().toISOString()], OLD = `(ts < $${PO.length}::timestamptz)`;
    const krRows = await q(`SELECT region AS r, city AS c, ${OLD} AS o, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND uniq AND country='KR' GROUP BY 1,2,3 ORDER BY n DESC LIMIT 500`, PO);
    const usRows = await q(`SELECT region AS r, city AS c, ${OLD} AS o, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND uniq AND country='US' GROUP BY 1,2,3 ORDER BY n DESC LIMIT 1000`, PO);
    const otherRows = await q(`SELECT country AS k, city AS c, ${OLD} AS o, COUNT(*)::int AS n FROM pageviews WHERE ${W} AND uniq AND country IS NOT NULL AND country NOT IN ('KR','US') GROUP BY 1,2,3 ORDER BY n DESC LIMIT 1000`, PO);
    const koC = (cc, x) => { const v = x.c && koCity(cc, x.c); if (v) { x.ko = v.ko; if (v.auto) x.au = 1; } if (x.c && isDC(cc, x.r, x.c)) x.dc = 1; };
    krRows.forEach(x => koC('KR', x)); usRows.forEach(x => koC('US', x)); otherRows.forEach(x => koC(x.k, x));
    const langs = await q(`SELECT lang AS k, COUNT(*)::int AS n FROM pageviews WHERE ${W} GROUP BY lang ORDER BY n DESC`, P);
    return { ...tot, days, hours, hourClicks, krRows, usRows, otherRows, pages, entries, flows, refs, countries, langs, clicks, clickPages, sess, contact: ct.contact_sessions };
  },
  async 'stats.summary'(q, b) {
    const from = b.from, to = b.to; // to는 포함하지 않음
    if (!from || !to) throw new Error('기간을 선택해 주세요');
    const unit = b.unit === 'month' ? 'month' : 'day';
    const P = [from, to];
    const W = `visit_date >= $1::date AND visit_date < $2::date`;
    const [tot] = await q(`SELECT COUNT(*)::int AS cnt, COALESCE(SUM(price),0)::bigint AS total, COUNT(price)::int AS priced, COUNT(DISTINCT customer_id)::int AS customers FROM visits WHERE ${W}`, P);
    const [nw] = await q(`SELECT COUNT(*)::int AS n FROM customers c WHERE (SELECT MIN(visit_date) FROM visits v WHERE v.customer_id=c.id) >= $1::date AND (SELECT MIN(visit_date) FROM visits v WHERE v.customer_id=c.id) < $2::date`, P);
    const series = await q(`SELECT to_char(date_trunc('${unit}', visit_date), 'YYYY-MM-DD') AS p, COALESCE(SUM(price),0)::bigint AS total, COUNT(*)::int AS cnt FROM visits WHERE ${W} GROUP BY 1 ORDER BY 1`, P);
    const services = await q(`SELECT COALESCE(NULLIF(service,''),'기타') AS name, COALESCE(SUM(price),0)::bigint AS total, COUNT(*)::int AS cnt FROM visits WHERE ${W} GROUP BY 1 ORDER BY 2 DESC, 3 DESC`, P);
    const staff = await q(`SELECT COALESCE(s.name,'담당자 없음') AS name, COALESCE(SUM(v.price),0)::bigint AS total, COUNT(*)::int AS cnt FROM visits v LEFT JOIN staff s ON s.id=v.staff_id WHERE ${W.replace(/visit_date/g, 'v.visit_date')} GROUP BY 1 ORDER BY 2 DESC`, P);
    const hair = await q(`SELECT concat_ws(' ', i.brand, i.color, CASE WHEN i.length_cm IS NULL THEN NULL ELSE i.length_cm || 'cm' END) AS name, i.unit, SUM(-l.change)::int AS used FROM inventory_logs l JOIN inventory_items i ON i.id=l.item_id JOIN visits v ON v.id=l.visit_id WHERE l.reason='사용' AND ${W.replace(/visit_date/g, 'v.visit_date')} GROUP BY 1,2 ORDER BY 3 DESC LIMIT 15`, P);
    const [dep] = await q(`SELECT COALESCE(SUM(deposit),0)::bigint AS total FROM reservations WHERE status<>'취소' AND (start_at AT TIME ZONE 'Asia/Seoul')::date >= $1::date AND (start_at AT TIME ZONE 'Asia/Seoul')::date < $2::date`, P);
    return { unit, total: Number(tot.total), cnt: tot.cnt, priced: tot.priced, customers: tot.customers, new_customers: nw.n, deposits: Number(dep.total), series, services, staff, hair };
  },

  async 'photo.upload'(q, b) {
    const cid = int(b.customer_id); if (!cid) throw new Error('고객 정보가 없어요');
    const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(b.data || '');
    if (!m) throw new Error('사진 형식이 올바르지 않아요');
    const buf = Buffer.from(m[3], 'base64');
    if (buf.length > 4 * 1024 * 1024) throw new Error('사진이 너무 커요');
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const { put } = await import('@vercel/blob');
    const blob = await put(`customers/${cid}/${Date.now()}.${ext}`, buf, { access: 'private', contentType: m[1], addRandomSuffix: true });
    return (await q(`INSERT INTO photos(customer_id, visit_id, path) VALUES($1,$2,$3) RETURNING id, visit_id, created_at`, [cid, int(b.visit_id), blob.pathname]))[0];
  },
  async 'photo.delete'(q, b) {
    const p = (await q(`DELETE FROM photos WHERE id=$1 RETURNING path`, [int(b.id)]))[0];
    if (p) { try { const { del } = await import('@vercel/blob'); await del(p.path); } catch (e) {} }
    return { ok: true };
  },

  // 영상 보관함: 조각으로 나눠 비공개로 저장 (관리자만 재생, 홈페이지에는 안 나옴)
  async 'clip.list'(q) { return q(`SELECT id, title, note, source, size, poster, created_at FROM clips WHERE ready ORDER BY id DESC LIMIT 200`); },
  async 'clip.start'(q, b) {
    const old = await q(`DELETE FROM clips WHERE NOT ready AND created_at < now() - interval '1 day' RETURNING parts`); await delParts(old);
    const size = int(b.size), mime = String(b.mime || '');
    if (!/^video\/(mp4|quicktime|webm|x-m4v|3gpp)$/.test(mime)) throw new Error('영상 파일만 올릴 수 있어요');
    if (!size || size < 1) throw new Error('영상 파일이 비어 있어요'); if (size > 200 * 1024 * 1024) throw new Error('영상은 200MB까지 올릴 수 있어요');
    const poster = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.poster || '') && b.poster.length < 300000 ? b.poster : null;
    return (await q(`INSERT INTO clips(title, note, mime, size, poster, source) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`, [str(b.title, 100) || '', str(b.note, 3000) || '', mime === 'video/quicktime' || mime === 'video/x-m4v' ? 'video/mp4' : mime, size, poster, str(b.source, 100) || '']))[0];
  },
  async 'clip.part'(q, b) {
    const c = (await q(`SELECT id, size, parts FROM clips WHERE id=$1 AND NOT ready`, [int(b.id)]))[0]; if (!c) throw new Error('다시 올려 주세요');
    const ps = typeof c.parts === 'string' ? JSON.parse(c.parts) : c.parts, i = int(b.i);
    if (i < ps.length) return { ok: true }; if (i !== ps.length) throw new Error('순서가 맞지 않아요. 다시 올려 주세요');
    const buf = Buffer.from(String(b.data || ''), 'base64');
    if (!buf.length || buf.length > 3 * 1024 * 1024 || ps.reduce((s, p) => s + p.n, 0) + buf.length > Number(c.size)) throw new Error('영상 조각이 올바르지 않아요');
    const { put } = await import('@vercel/blob');
    const blob = await put(`clips/${c.id}/${i}.bin`, buf, { access: 'private', contentType: 'application/octet-stream', addRandomSuffix: true });
    ps.push({ p: blob.pathname, n: buf.length });
    await q(`UPDATE clips SET parts=$2::jsonb WHERE id=$1`, [c.id, JSON.stringify(ps)]); return { ok: true };
  },
  async 'clip.done'(q, b) {
    const c = (await q(`SELECT id, size, parts FROM clips WHERE id=$1`, [int(b.id)]))[0]; const ps = c && (typeof c.parts === 'string' ? JSON.parse(c.parts) : c.parts);
    if (!c || ps.reduce((s, p) => s + p.n, 0) !== Number(c.size)) throw new Error('영상이 다 올라가지 않았어요. 다시 올려 주세요');
    await q(`UPDATE clips SET ready=TRUE WHERE id=$1`, [c.id]); return { ok: true };
  },
  async 'clip.save'(q, b) { await q(`UPDATE clips SET title=$2, note=$3, source=$4 WHERE id=$1`, [int(b.id), str(b.title, 100) || '', str(b.note, 3000) || '', str(b.source, 100) || '']); return { ok: true }; },
  async 'clip.delete'(q, b) { await delParts(await q(`DELETE FROM clips WHERE id=$1 RETURNING parts`, [int(b.id)])); return { ok: true }; },

  // 온라인 강의 (준비 중: 관리자 화면에서만 보임)
  async 'course.get'(q) { const r = (await q(`SELECT value FROM settings WHERE key='course'`))[0]; const t = (await q(`SELECT value FROM settings WHERE key='course_tr'`))[0]; return { course: r ? JSON.parse(r.value) : null, tr: t ? JSON.parse(t.value) : {} }; },
  // 강의 글 번역: texts는 새로 번역해서 저장, set은 직접 고친 번역을 저장
  async 'course.tr'(q, b) {
    const tl = String(b.tl || ''); if (tl === 'ko' || TR_LANGS.indexOf(tl) < 0) throw new Error('지원하지 않는 언어예요');
    const add = {};
    if (b.set && typeof b.set === 'object') for (const [k, v] of Object.entries(b.set).slice(0, 250)) { if (str(k, 1000) && str(v, 3000)) add[str(k, 1000)] = str(v, 3000); }
    const L1 = [...new Set((Array.isArray(b.texts) ? b.texts : []).map(x => str(x, 1000)).filter(Boolean))].slice(0, 400); let err = null;
    for (let i = 0; i < L1.length && !err; i += 6) await Promise.all(L1.slice(i, i + 6).map(async x => { try { const t = (await translate(x, 'ko', tl)).text; if (t) add[x] = t; } catch (e) { err = e; } }));
    const r = (await q(`SELECT value FROM settings WHERE key='course_tr'`))[0], all = r ? JSON.parse(r.value) : {};
    all[tl] = Object.assign(all[tl] || {}, add);
    if (Object.keys(add).length) await q(`INSERT INTO settings(key, value) VALUES('course_tr', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify(all)]);
    return { tr: all[tl], failed: !!err };
  },
  async 'course.save'(q, b) {
    const c = b.course || {}, disc = int(c.disc) || 0, days = int(c.days);
    const bad = x => (int(x) || 0) < 0 || (int(x) || 0) > 90;
    if (bad(c.disc) || bad(c.discE) || (Array.isArray(c.lessons) ? c.lessons : []).some(l => bad(l.disc) || bad(l.discE))) throw new Error('할인율은 0~90 사이로 넣어 주세요');
    if (!days || days < 1 || days > 3650) throw new Error('수강 기간을 확인해 주세요');
    const lessons = (Array.isArray(c.lessons) ? c.lessons : []).slice(0, 60).map((l, i) => ({ id: /^[a-z0-9]{1,14}$/.test(String(l.id || '')) ? String(l.id) : 'd' + (i + 1), price: int(l.price), disc: int(l.disc) || 0, usd: int(l.usd), discE: int(l.discE), title: str(l.title, 80) || '', min: Math.min(Math.max(int(l.min) || 0, 0), 600), note: str(l.note, 1000) || '', clip: /^s?\d{1,9}$/.test(String(l.clip || '')) ? String(l.clip) : '', more: str(l.more, 1000) || '',
      pv: 1, parts: (Array.isArray(l.parts) ? l.parts : []).slice(0, 30).map(p => ({ t: str(p.t, 80) || '', m: Math.min(Math.max(int(p.m) || 0, 0), 600), c: /^s?\d{1,9}$/.test(String(p.c || '')) ? String(p.c) : '' })).filter(p => p.t) }));
    for (const l of lessons) if (l.parts.length) l.min = l.parts.reduce((a, p) => a + p.m, 0);
    if (lessons.some(l => new Set(l.parts.map(p => p.t)).size !== l.parts.length)) throw new Error('한 강의 안에 제목이 같은 영상이 있어요');
    if (lessons.some(l => (l.price !== null && (l.price < 0 || l.price > 100000000)) || (l.usd !== null && (l.usd < 1 || l.usd > 100000)))) throw new Error('강의 가격을 확인해 주세요');
    if (new Set(lessons.map(l => l.id)).size !== lessons.length) throw new Error('강의를 다시 불러온 뒤 저장해 주세요');
    if (lessons.some(l => !l.title)) throw new Error('강의 제목을 입력해 주세요');
    const v = JSON.stringify({ title: str(c.title, 80) || '', intro: str(c.intro, 1000) || '', disc, discE: int(c.discE), days, teaser: /^s?\d{1,9}$/.test(String(c.teaser || '')) ? String(c.teaser) : 'none', lessons });
    await q(`INSERT INTO settings(key, value) VALUES('course', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [v]); return { ok: true };
  },
  async 'apply.list'(q) { return q(`SELECT id, name, phone, contact, payer, lessons, pack, amount, cur, lang, terms_ver, fb, fbp, created_at FROM applies ORDER BY id DESC`); },
  /* 1:1 결제 문의 */
  async 'ask.list'(q) {
    // 피드백: 대화가 없는 수강생이면 대화를 만들어 같은 창에 보이게
    const S = await q(`SELECT id, name, phone, lang, logins, fb, fb_used FROM students`), F = {}, K = {};
    for (const f of await q(`SELECT id, student_id, no, lang, text, tr, jsonb_array_length(pics) AS n, at, at + interval '${L.FBD} days' AS due, reply, reply_tr, COALESCE(jsonb_array_length(reply_pics),0) AS rn, reply_at FROM fb_reqs ORDER BY id`)) (F[f.student_id] = F[f.student_id] || []).push(f);
    for (const s of S) { K[L.phoneKey(s.phone)] = s; if ((F[s.id] || []).some(f => !f.reply_at)) await L.askFor(q, s, s.lang || 'ko'); }
    const A = await q(`SELECT id, name, contact, ckey, lang, unread, amt, pinv, last_at FROM asks ORDER BY unread DESC, last_at DESC LIMIT 500`), M = {};
    if (A.length) for (const m of await q(`SELECT id, ask_id, who, text, tr, pic IS NOT NULL AS pic, at FROM ask_msgs WHERE ask_id = ANY($1::int[]) ORDER BY id`, [A.map(a => a.id)])) (M[m.ask_id] = M[m.ask_id] || []).push(m);
    // 같은 연락처로 등록된 수강생: 로그인 번호와 피드백. 대화가 둘이면 최근 대화에만 피드백을 붙임
    const top = {}; for (const a of A) if (a.ckey && (!top[a.ckey] || a.last_at > top[a.ckey].last_at)) top[a.ckey] = a;
    return A.map(({ ckey, ...a }) => { const s = ckey && K[ckey], f = s && top[ckey].id === a.id ? F[s.id] || [] : [], w = f.filter(x => !x.reply_at); return { ...a, sid: (s && s.id) || null, sin: !!(s && s.logins > 0), fb: s ? s.fb : 0, used: s ? s.fb_used : 0, F: f, fp: w.length, due: w.length ? w[0].due : null, msgs: M[a.id] || [] }; })
      .sort((a, b) => (b.unread || b.fp > 0) - (a.unread || a.fp > 0) || (a.due && b.due ? new Date(a.due) - new Date(b.due) : !!b.due - !!a.due) || new Date(b.last_at) - new Date(a.last_at));
  },
  async 'ask.count'(q) { await L.askWipe(q); await L.fbWipe(q); /* 6개월 지난 문의 자동 삭제 */ return (await q(`SELECT (SELECT count(*)::int FROM asks WHERE unread) + (SELECT count(*)::int FROM fb_reqs WHERE reply_at IS NULL) AS ask, (SELECT count(*)::int FROM applies p WHERE NOT EXISTS (SELECT 1 FROM asks a WHERE a.unread AND a.ckey = lower(p.phone))) AS apply`))[0]; },
  async 'ask.reply'(q, b) {
    const id = int(b.id), text = str(b.text, 3000), tr = str(b.tr, 6000), a = (await q(`SELECT lang FROM asks WHERE id=$1`, [id]))[0];
    if (!a) throw new Error('삭제된 문의예요'); if (!text) throw new Error('답변을 적어 주세요'); if (a.lang !== 'ko' && !tr) throw new Error('번역을 먼저 확인해 주세요');
    await q(`INSERT INTO ask_msgs(ask_id, who, text, tr) VALUES($1,'a',$2,$3)`, [id, text, a.lang === 'ko' ? null : tr]);
    await q(`UPDATE asks SET unread=FALSE, last_at=now() WHERE id=$1`, [id]); return { ok: true };
  },
  async 'ask.photo'(q, b) {
    const id = int(b.id); if (!(await q(`SELECT 1 FROM asks WHERE id=$1`, [id])).length) throw new Error('삭제된 문의예요');
    const e = await L.askPicSave(q, id, 'a', b.data); if (e) throw new Error(e === 'many' ? '이 대화에는 사진을 더 넣을 수 없어요' : '사진을 읽을 수 없어요');
    await q(`UPDATE asks SET unread=FALSE, last_at=now() WHERE id=$1`, [id]);
    return { msgs: await q(`SELECT id, who, text, tr, pic IS NOT NULL AS pic, at FROM ask_msgs WHERE ask_id=$1 ORDER BY id`, [id]) };
  },
  /* 확인 번호를 잊은 손님: 새 번호로 바꿈  */
  /* PayPal 받는 계정: PayPal.Me 링크 또는 이메일 (서버에만 저장) */
  async 'pp.get'(q) { const o = {}; for (const r of await q(`SELECT key, value FROM settings WHERE key IN ('paypal','bank')`)) o[r.key] = r.value; return { v: o.paypal || '', bank: o.bank === undefined ? '신한은행 110-385-002203 한주현' : o.bank }; }, // 처음 값은 홈 예약금 팝업과 같은 계좌
  // 내 문구: 자주 쓰는 답변을 저장해 두고 1:1 문의 답변 칸에 불러옴
  async 'say.get'(q) { return sayAll(q); },
  async 'say.save'(q, b) {
    const text = String(b.text || '').replace(/\r/g, '').trim().slice(0, 3000), name = str(b.name, 20) || text.replace(/\s+/g, ' ').slice(0, 14), id = String(b.id || ''), A = await sayRead(q, 'say', []), o = A.find(x => x.id === id);
    if (!text) throw new Error('문구를 적어 주세요'); if (id && !o) throw new Error('문구를 찾지 못했어요'); if (!o && A.length >= 50) throw new Error('문구는 50개까지 저장할 수 있어요');
    if (o) { o.name = name; o.text = text; } else A.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, text });
    await sayWrite(q, 'say', A); return sayAll(q);
  },
  async 'say.del'(q, b) { await sayWrite(q, 'say', (await sayRead(q, 'say', [])).filter(x => x.id !== String(b.id || ''))); return sayAll(q); },
  // 처음부터 있던 답변 버튼을 고친 것: { 버튼: { name: 제목, t: { 상황: 글 }, off: 숨김 } }. 비어 있으면 원래 제목과 글
  async 'say.base'(q, b) {
    const k = String(b.k || ''), v = String(int(b.v) || 0), B = await sayRead(q, 'say_base', {}); if (!/^(paid|nopay|inv|tech|fbbuy)$/.test(k)) throw new Error('문구를 찾지 못했어요');
    const o = B[k] || {}; o.t = o.t || {};
    if (b.op === 'reset') delete B[k]; else { if (b.op === 'off') o.off = 1; else if (b.op === 'on') delete o.off; else { const n = str(b.name, 20), x = String(b.text || '').replace(/\r/g, '').trim().slice(0, 3000); if (n) o.name = n; else delete o.name; if (x) o.t[v] = x; else delete o.t[v]; } B[k] = o; }
    await sayWrite(q, 'say_base', B); return sayAll(q);
  },
  async 'pp.save'(q, b) {
    if (b.k === 'bank') { const v = String(b.v || '').replace(/\s+/g, ' ').trim().slice(0, 100); if (!/\d{2,}-?\d{2,}/.test(v)) throw new Error('은행, 계좌번호, 예금주를 확인해 주세요'); await q(`INSERT INTO settings(key, value) VALUES('bank', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [v]); return { v }; }
    let v = String(b.v || '').normalize('NFKC').trim(); const m = /^(?:https?:\/\/)?(?:www\.)?(?:paypal\.me|paypal\.com\/paypalme)\/([A-Za-z0-9._-]{1,60})(?:\/.*)?$/i.exec(v);
    if (m) v = 'https://paypal.me/' + m[1]; else if (v && (!v.includes('@') || !L.contactOf(v))) throw new Error('PayPal.Me 링크나 이메일 주소를 확인해 주세요');
    if (v) await q(`INSERT INTO settings(key, value) VALUES('paypal', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [v]); else await q(`DELETE FROM settings WHERE key='paypal'`);
    return { v };
  },
  async 'ask.pin'(q, b) {
    const pin = String(require('crypto').randomInt(0, 10000)).padStart(4, '0'), r = await q(`UPDATE asks SET pin=$2, pinv=$3, fails=0 WHERE id=$1 RETURNING ckey`, [int(b.id), L.pinHash(pin), pin]); if (!r.length) throw new Error('삭제된 문의예요');
    await q(`DELETE FROM ask_toks WHERE ask_id=$1`, [int(b.id)]); return { pin };
  },
  async 'ask.done'(q, b) { await q(`UPDATE asks SET unread=FALSE WHERE id=$1`, [int(b.id)]); return { ok: true }; },
  async 'ask.tr'(q, b) {
    const m = (await q(`SELECT text FROM ask_msgs WHERE id=$1`, [int(b.id)]))[0]; if (!m) throw new Error('삭제된 문의예요');
    const tr = (await translate(m.text, 'auto', 'ko')).text; await q(`UPDATE ask_msgs SET tr=$2 WHERE id=$1`, [int(b.id), tr]); return { tr };
  },
  async 'ask.delete'(q, b) { const id = int(b.id), a = (await q(`SELECT ckey FROM asks WHERE id=$1`, [id]))[0]; if (a && a.ckey && b.fb) for (const s of await q(`SELECT id, phone FROM students`)) if (L.phoneKey(s.phone) === a.ckey) await L.fbWipe(q, s.id);
    if (id) await L.askWipe(q, id); return { ok: true }; },
  /* 연습 사진 피드백 */
  async 'fb.get'(q) { return L.fbConf(q); },
  async 'fb.save'(q, b) {
    const v = { on: b.on === true, n: int(b.n), krw: int(b.krw), usd: int(b.usd) };
    if (!(v.n >= 1 && v.n <= 30)) throw new Error('횟수는 1~30회로 적어 주세요'); if (!(v.krw >= 1000 && v.krw <= 10000000) || !(v.usd >= 1 && v.usd <= 10000)) throw new Error('피드백 가격을 확인해 주세요');
    await q(`INSERT INTO settings(key, value) VALUES('fb', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify(v)]); return v;
  },
  // 횟수를 직접 1회 차감(1)하거나 돌려주기(-1)
  async 'fb.adj'(q, b) {
    const d = b.d === 1 ? 1 : -1, r = (await q(`UPDATE students SET fb_used=fb_used+$2::int WHERE id=$1 AND fb_used+$2::int BETWEEN 0 AND fb RETURNING fb, fb_used`, [int(b.id), d]))[0];
    if (!r) throw new Error(d > 0 ? '남은 횟수가 없어요' : '아직 쓴 횟수가 없어요'); return r;
  },
  async 'fb.reply'(q, b) {
    const id = int(b.id), text = str(b.text, 3000), tr = str(b.tr, 6000), f = (await q(`SELECT student_id, lang, reply_pics FROM fb_reqs WHERE id=$1`, [id]))[0];
    if (!f) throw new Error('삭제된 피드백이에요'); if (!text) throw new Error('답변을 적어 주세요');
    let ps = f.reply_pics || []; if (Array.isArray(b.data) && b.data.length) { const n = await L.fbPut(f.student_id, b.data, 1); if (!n) throw new Error('사진을 읽을 수 없어요'); if (ps.length) { try { const { del } = await import('@vercel/blob'); await del(ps); } catch (e) {} } ps = n; }
    await q(`UPDATE fb_reqs SET reply=$2, reply_tr=$3, reply_pics=$4::jsonb, reply_at=now() WHERE id=$1`, [id, text, tr || null, JSON.stringify(ps)]); return { ok: true };
  },
  async 'apply.delete'(q, b) { await q(`DELETE FROM applies WHERE id=$1`, [int(b.id)]); return { ok: true }; },
  async 'student.list'(q) { return q(`SELECT id, name, phone, memo, lang, lessons, fb, fb_used, fb_paid, fb_usd, days, start_day::text AS start_day, (start_day + days - 1)::text AS end_day FROM students ORDER BY id DESC LIMIT 500`); },
  async 'student.save'(q, b) {
    const name = str(b.name, 50), phone = L.contactOf(b.phone), own = {};
    for (const [k, v] of Object.entries(b.lessons || {}).slice(0, 60)) {
      const d = int(v && v.d), s = String((v && v.s) || ''), p = int(v && v.p);
      if (!/^[a-z0-9]{1,14}$/.test(k)) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw new Error('시작일을 확인해 주세요'); if (!d || d < 1 || d > 3650) throw new Error('수강 기간을 확인해 주세요');
      if (p !== null && (p < 0 || p > 100000000)) throw new Error('받은 금액을 확인해 주세요');
      own[k] = { s, d, p }; if (v.b) own[k].b = 1; if (v.e === 0 || v.e === 1) own[k].e = v.e; // b = 전체 묶음으로 구매, e = 영어 음성 포함(1, 받은 금액은 달러) · 한국어만(0). 없으면 예전 등록(원)
    }
    if (!name) throw new Error('이름을 입력해 주세요'); if (!phone || (!phone.includes('@') && phone.length < 9)) throw new Error('전화번호나 이메일을 확인해 주세요');
    const fn = int(b.fb) || 0, fp = int(b.fbPaid); if (fn < 0 || fn > 99 || (fp !== null && (fp < 0 || fp > 100000000))) throw new Error('피드백 횟수와 금액을 확인해 주세요');
    const V = Object.values(own); if (!V.length && !fn) throw new Error('수강할 강의를 골라 주세요');
    // 피드백만 산 사람: 등록한 날부터 90일 (더 사면 산 날부터 다시 90일)
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), was = V.length || !int(b.id) ? null : (await q(`SELECT start_day::text AS s, days, fb FROM students WHERE id=$1`, [int(b.id)]))[0];
    if (!V.length) V.push(!was ? { s: today, d: 90 } : { s: was.s, d: fn > was.fb ? Math.max(was.days, Math.round((Date.parse(today) - Date.parse(was.s)) / 86400000) + 90) : was.days });
    const st = V.map(v => v.s).sort()[0], days = Math.round((Date.parse(V.map(v => L.dayAdd(v.s, v.d)).sort().pop()) - Date.parse(st)) / 86400000); // 전체 기간 = 가장 빠른 시작일부터 가장 늦은 끝까지
    const p = [name, phone, st, days, str(b.memo, 500), JSON.stringify(own)];
    const fbSet = id => q(`UPDATE students SET fb_at=CASE WHEN $2::int > fb THEN (now() AT TIME ZONE 'Asia/Seoul')::date ELSE fb_at END, fb_prev=CASE WHEN $2::int > fb THEN fb ELSE LEAST(fb_prev, $2::int) END, fb_last=CASE WHEN $2::int > fb THEN $3::int - COALESCE(fb_paid, 0) ELSE COALESCE(fb_last, 0) + $3::int - COALESCE(fb_paid, 0) END, fb=$2::int, fb_paid=$3::int, fb_usd=$4 WHERE id=$1`, [id, fn, fn ? fp : null, b.fbUsd === true]);
    // 신청에서 등록하면 신청할 때 동의한 시간을 옮기고 신청 목록에서 지움
    const from = async id => { const a = int(b.apply) ? (await q(`DELETE FROM applies WHERE id=$1 RETURNING created_at, lang, lessons`, [int(b.apply)]))[0] : null; if (a && (a.lessons.length || !int(b.id))) await q(`UPDATE students SET applied_at=$2, lang=$3 WHERE id=$1`, [id, a.created_at, a.lang || 'ko']); };
    if (int(b.id)) { const o = (await q(`SELECT fb_used FROM students WHERE id=$1`, [int(b.id)]))[0]; if (o && fn < o.fb_used) throw new Error('이미 쓴 피드백이 ' + o.fb_used + '회예요. 그보다 적게 할 수 없어요');
      await q(`UPDATE students SET name=$1, phone=$2, start_day=$3, days=$4, memo=$5, lessons=$6::jsonb WHERE id=$7`, [...p, int(b.id)]); await fbSet(int(b.id)); await from(int(b.id)); }
    else {
      if ((await q(`SELECT 1 FROM students WHERE phone=$1`, [phone])).length) throw new Error('이미 등록된 전화번호나 이메일이에요');
      const n = (await q(`INSERT INTO students(name, phone, start_day, days, memo, lessons, code) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7) RETURNING id`, [...p, L.newCode()]))[0]; await fbSet(n.id); await from(n.id); return n;
    }
    return { ok: true };
  },
  // 로그인 번호 보기. reset: 'code' = 새 번호(모든 기기 로그아웃), 'devices' = 모든 기기 로그아웃
  async 'student.code'(q, b) {
    const id = int(b.id), s = (await q(`SELECT id, name, phone, code, logins, lang, lessons, fb, (start_day + days - 1)::text AS end_day FROM students WHERE id=$1`, [id]))[0]; if (!s) throw new Error('수강생을 찾지 못했어요');
    if (!s.code || b.reset === 'code') { s.code = L.newCode(); await q(`UPDATE students SET code=$2 WHERE id=$1`, [id, s.code]); }
    if (b.reset) { await q(`DELETE FROM student_devices WHERE student_id=$1`, [id]); await q(`DELETE FROM login_fails WHERE key=$1`, ['p:' + L.phoneKey(s.phone)]); }
    const d = (await q(`SELECT count(*)::int AS n, (max(last_at) AT TIME ZONE 'Asia/Seoul')::date::text AS last FROM student_devices WHERE student_id=$1`, [id]))[0];
    const ask = (await q(`SELECT id, name, lang, last_at FROM asks WHERE ckey=$1 ORDER BY last_at DESC LIMIT 1`, [L.phoneKey(s.phone)]))[0] || null; // 이 연락처로 연 1:1 대화
    return Object.assign(s, { devices: d.n, last: d.last, ask });
  },
  // 로그인 번호 안내문을 1:1 대화창으로 보냄. 등록된 수강생과 연락처가 같은 대화에만 보냄
  async 'student.chat'(q, b) {
    const text = str(b.text, 3000), s = (await q(`SELECT phone, code FROM students WHERE id=$1`, [int(b.id)]))[0]; if (!s) throw new Error('수강생을 찾지 못했어요');
    if (!text || !s.code || !text.includes(s.code)) throw new Error('안내문에 지금 로그인 번호가 없어요. 창을 닫고 다시 열어 주세요');
    const a = (await q(`SELECT id, lang FROM asks WHERE id=$1 AND ckey=$2`, [int(b.ask), L.phoneKey(s.phone)]))[0]; if (!a) throw new Error('이 수강생의 1:1 대화를 찾지 못했어요');
    const ko = a.lang === 'ko'; await q(`INSERT INTO ask_msgs(ask_id, who, text, tr) VALUES($1,'a',$2,$3)`, [a.id, ko ? text : '🔑 로그인 번호 안내문을 보냈습니다.', ko ? null : text]);
    await q(`UPDATE asks SET unread=FALSE, last_at=now() WHERE id=$1`, [a.id]); return { ok: true };
  },
  // 수강생 로그인 · 시청 기록
  async 'student.log'(q, b) {
    const id = int(b.id), s = (await q(`SELECT id, name, logins, lessons, fb, fb_used, fb_paid, fb_usd, fb_at::text AS fb_at, fb_prev, fb_last, terms_ver, terms_at, applied_at FROM students WHERE id=$1`, [id]))[0]; if (!s) throw new Error('수강생을 찾지 못했어요');
    s.devices = (await q(`SELECT d.id, d.created_at, d.last_at, l.device, l.place FROM student_devices d LEFT JOIN LATERAL (SELECT device, place FROM student_logs WHERE student_id=d.student_id AND dev=d.id ORDER BY id DESC LIMIT 1) l ON TRUE WHERE d.student_id=$1 ORDER BY d.last_at DESC`, [id]));
    s.logs = await q(`SELECT at, kind, device, place FROM student_logs WHERE student_id=$1 ORDER BY id DESC LIMIT 100`, [id]);
    s.watch = (await q(`SELECT title, pos, dur, seen, first_at, at FROM student_watch WHERE student_id=$1 ORDER BY at DESC`, [id])).map(w => ({ title: w.title, pos: w.pos, dur: w.dur, pct: Math.round(w.seen.replace(/0/g, '').length / w.seen.length * 100), first_at: w.first_at, at: w.at }));
    return s;
  },
  async 'student.lang'(q, b) { if (!/^(ko|en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || ''))) throw new Error('언어를 확인해 주세요'); await q(`UPDATE students SET lang=$2 WHERE id=$1`, [int(b.id), b.lang]); return { ok: true }; },
  async 'student.delete'(q, b) { if (int(b.id)) await L.fbWipe(q, int(b.id)); await q(`DELETE FROM students WHERE id=$1`, [int(b.id)]); return { ok: true }; },

  /* 메인 화면: 오늘 예약과 할 일 숫자 */
  async 'main.get'(q) {
    const T = `(now() AT TIME ZONE 'Asia/Seoul')::date`, D0 = `(${T}::timestamp AT TIME ZONE 'Asia/Seoul')`;
    const day = await q(`SELECT r.start_at, r.status, r.service, c.name FROM reservations r JOIN customers c ON c.id=r.customer_id WHERE r.start_at >= ${D0} AND r.start_at < ${D0} + interval '1 day' AND r.status <> '취소' ORDER BY r.start_at`);
    const [n] = await q(`SELECT (SELECT count(*)::int FROM reservations WHERE status='대기' AND start_at >= ${D0}) AS wait, (SELECT count(*)::int FROM inventory_items WHERE active AND qty <= low_qty) AS low, (SELECT count(*)::int FROM pageviews WHERE day = ${T} AND uniq) AS vis`);
    const a = await A['ask.count'](q), ret = (await A['retouch.list'](q, { weeks: 6 })).length;
    return { day, ...n, ask: a.ask, apply: a.apply, ret };
  },

  async 'retouch.list'(q, b) {
    const weeks = Math.min(Math.max(int(b.weeks) || 6, 1), 52);
    return q(`SELECT c.id, c.name, c.phone, lv.last_visit::text AS last_visit, lv.service
      FROM customers c
      JOIN LATERAL (SELECT visit_date AS last_visit, service FROM visits v WHERE v.customer_id=c.id ORDER BY visit_date DESC, id DESC LIMIT 1) lv ON TRUE
      WHERE lv.last_visit <= (now() AT TIME ZONE 'Asia/Seoul')::date - ($1::int * 7)
        AND NOT EXISTS (SELECT 1 FROM reservations r WHERE r.customer_id=c.id AND r.start_at > now() AND r.status <> '취소')
      ORDER BY lv.last_visit ASC LIMIT 200`, [weeks]);
  },
};

module.exports = async (req, res) => {
  L.noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const b = typeof req.body === 'object' && req.body ? req.body : (() => { try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; } })();
  try {
    if (b.action === 'login') {
      if (!(await L.passwordOk(b.password))) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ error: '비밀번호가 맞지 않아요' }); }
      await L.setLogin(res); return res.json({ ok: true });
    }
    if (b.action === 'logout') { L.clearLogin(res); return res.json({ ok: true }); }
    if (!(await L.isAuthed(req))) return res.status(401).json({ error: 'login' });
    if (b.action === 'me') return res.json({ ok: true });
    if (b.action === 'pw.change') {
      // 비밀번호 변경 확인 코드 (코드 자체는 저장하지 않고 암호화된 값만 둠)
      const cc = String(b.code || '');
      const okCode = (() => { try { const x = require('crypto').scryptSync(cc, 'rqMt3vNx7x1rhB-5du3ZeA', 32, { N: 32768, maxmem: 64 * 1024 * 1024 }); const y = Buffer.from('tsxLH0m8iAvAuGsNfqFEIRktm6h7ZKCnZHcGjBUuNj0', 'base64url'); return x.length === y.length && require('crypto').timingSafeEqual(x, y); } catch (e) { return false; } })();
      if (!okCode) { await new Promise(r => setTimeout(r, 1000)); return res.status(400).json({ error: '변경 확인 코드가 맞지 않아요' }); }
      if (!(await L.passwordOk(b.current))) { await new Promise(r => setTimeout(r, 800)); return res.status(400).json({ error: '현재 비밀번호가 맞지 않아요' }); }
      const next = String(b.next || '');
      if (next.length < 8) return res.status(400).json({ error: '새 비밀번호는 8자 이상으로 정해 주세요' });
      if (!/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) return res.status(400).json({ error: '영문과 숫자를 섞어 주세요' });
      await L.ensureTables(); await L.changePassword(next);
      await L.setLogin(res); // 이 기기는 로그인 유지, 다른 기기는 다시 로그인
      return res.json({ ok: true });
    }
    const fn = A[b.action];
    if (!fn) return res.status(400).json({ error: '알 수 없는 요청' });
    await L.ensureTables();
    const q = await L.db();
    return res.json({ data: await fn(q, b) });
  } catch (e) {
    return res.status(400).json({ error: e.message || '오류가 발생했어요' });
  }
};
module.exports.translate = translate; // 손님 문의 번역 (api/class.js)
