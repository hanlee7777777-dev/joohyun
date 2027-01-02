// 관리자 API 공통: 로그인 확인, 데이터베이스 연결
const crypto = require('crypto');

const COOKIE = 'jh_admin';
const MAX_AGE = 60 * 60 * 24 * 30; // 30일

// 비밀번호: 관리자 페이지에서 바꾼 비밀번호(데이터베이스)가 있으면 그것을, 없으면 Vercel의 ADMIN_PASSWORD를 사용
let _pwCache = { at: 0, hash: null };
async function storedHash() {
  if (Date.now() - _pwCache.at < 5000) return _pwCache.hash;
  let h = null;
  try { await ensureTables(); const q = await module.exports.db(); const r = await q(`SELECT value FROM settings WHERE key='admin_pw'`); h = r[0] ? r[0].value : null; } catch (e) { h = null; }
  _pwCache = { at: Date.now(), hash: h }; return h;
}
async function signKey() { const h = await storedHash(); return 'jh:' + (process.env.ADMIN_PASSWORD || '') + ':' + (h || ''); }
function sign(key, v) { return crypto.createHmac('sha256', key).update(v).digest('base64url'); }
async function makeToken() { const exp = String(Date.now() + MAX_AGE * 1000); return exp + '.' + sign(await signKey(), exp); }
async function okToken(t) {
  if (!t || !process.env.ADMIN_PASSWORD) return false;
  const [exp, sig] = String(t).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(await signKey(), exp);
  return good.length === sig.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig));
}
function readCookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
}
async function isAuthed(req) { return okToken(readCookie(req, COOKIE)); }
async function setLogin(res) { res.setHeader('Set-Cookie', `${COOKIE}=${await makeToken()}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Strict`); }
function clearLogin(res) { res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`); }
function hashPw(p) { const salt = crypto.randomBytes(16).toString('base64url'); const h = crypto.scryptSync(String(p), salt, 32).toString('base64url'); return 'scrypt$' + salt + '$' + h; }
function checkHash(p, stored) {
  const [k, salt, h] = String(stored).split('$'); if (k !== 'scrypt' || !salt || !h) return false;
  const a = crypto.scryptSync(String(p || ''), salt, 32), b = Buffer.from(h, 'base64url');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function passwordOk(p) {
  const h = await storedHash();
  if (h) return checkHash(p, h);
  const a = Buffer.from(String(p || '')), b = Buffer.from(process.env.ADMIN_PASSWORD || '');
  return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function changePassword(next) {
  const q = await module.exports.db();
  await q(`INSERT INTO settings(key, value) VALUES('admin_pw', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [hashPw(next)]);
  _pwCache = { at: 0, hash: null };
}

let _sql = null;
async function db() {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL 없음');
  const { neon } = await import('@neondatabase/serverless');
  const s = neon(url);
  _sql = (text, params = []) => (s.query ? s.query(text, params) : s(text, params));
  return _sql;
}

let _ready = false;
// 2026-12-27: 이미 저장된 강의 목록을 6편 구성으로 한 번만 바꿈 (목차는 js/jh-class.js LECP 기본값)
// 커트 + 드라이 → '커트 & 드라이'(가격 · 할인은 커트 것 유지), 리터치 다음에 '포인트 붙임머리', '고객 상담과 디자인'
const SIX = [["커트 & 드라이", "티 나지 않게 이어지도록 자르고, 붙인 부분이 상하지 않게 말리는 법을 배워요.", "길이와 층 맞추기\n경계선 없애기\n붙인 부분 말리는 순서\n자연스러운 웨이브 만들기"], ["포인트 붙임머리", "컬러 피스로 탈색 없이 포인트를 주는 법을 배워요.", "어울리는 색상 고르기\n붙일 위치 정하기\n본머리와 자연스럽게 섞기"], ["고객 상담과 디자인", "원하는 스타일을 정확히 알아내고 얼굴형에 맞게 디자인하는 법을 배워요.", "얼굴형과 모발에 맞는 디자인 제안하기\n길이, 양, 색상 정하기\n다시 찾아오게 하는 고객 관리"]];
async function sixLessons(q) {
  if (!(await q(`INSERT INTO settings(key, value) VALUES('course_six', '1') ON CONFLICT (key) DO NOTHING RETURNING key`)).length) return;
  const r = (await q(`SELECT value FROM settings WHERE key='course'`))[0]; if (!r) return;
  const c = JSON.parse(r.value), A = c.lessons, at = t => A.findIndex(l => l.title === t), mk = (k, id) => ({ id, price: null, disc: 0, title: SIX[k][0], min: 60, note: SIX[k][1], clip: '', more: SIX[k][2] });
  A.forEach((l, i) => { l.id = lessonId(l, i); });
  const x = at('커트 · 경계선 없애기'), y = at('드라이 & 스타일링');
  if (x >= 0 && y >= 0 && at(SIX[0][0]) < 0) { A[x] = { ...mk(0, A[x].id), price: A[x].price === undefined ? null : A[x].price, disc: A[x].disc || 0 }; A.splice(y, 1); }
  if (at(SIX[1][0]) < 0) { const z = at('리터치'); A.splice(z < 0 ? A.length : z + 1, 0, mk(1, 'pt1')); }
  if (at(SIX[2][0]) < 0) A.push(mk(2, 'cs1'));
  await q(`UPDATE settings SET value=$1, updated_at=now() WHERE key='course'`, [JSON.stringify(c)]);
}
async function ensureTables() {
  if (_ready) return;
  const q = await module.exports.db();
  await q(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS staff (id SERIAL PRIMARY KEY, name TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS customers (id SERIAL PRIMARY KEY, name TEXT NOT NULL, phone TEXT, memo TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS customers_phone ON customers(phone)`);
  await q(`CREATE TABLE IF NOT EXISTS visits (id SERIAL PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE, visit_date DATE NOT NULL, service TEXT, staff_id INT REFERENCES staff(id) ON DELETE SET NULL, price INT, memo TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS reservations (id SERIAL PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE, start_at TIMESTAMPTZ NOT NULL, service TEXT, staff_id INT REFERENCES staff(id) ON DELETE SET NULL, deposit INT, status TEXT NOT NULL DEFAULT '대기', memo TEXT, visit_id INT REFERENCES visits(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS reservations_start ON reservations(start_at)`);
  await q(`CREATE TABLE IF NOT EXISTS photos (id SERIAL PRIMARY KEY, customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE, visit_id INT REFERENCES visits(id) ON DELETE SET NULL, path TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS inventory_items (id SERIAL PRIMARY KEY, brand TEXT NOT NULL, color TEXT, length_cm INT, unit TEXT NOT NULL DEFAULT '가닥', qty INT NOT NULL DEFAULT 0, low_qty INT NOT NULL DEFAULT 0, memo TEXT, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS inventory_logs (id SERIAL PRIMARY KEY, item_id INT NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE, change INT NOT NULL, reason TEXT NOT NULL, visit_id INT REFERENCES visits(id) ON DELETE SET NULL, memo TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS inventory_logs_visit ON inventory_logs(visit_id)`);
  await q(`CREATE INDEX IF NOT EXISTS visits_date ON visits(visit_date)`);
  await q(`CREATE TABLE IF NOT EXISTS pageviews (id BIGSERIAL PRIMARY KEY, ts TIMESTAMPTZ NOT NULL DEFAULT now(), day DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Seoul')::date, path TEXT NOT NULL, lang TEXT, ref TEXT, country TEXT, mobile BOOLEAN, uniq BOOLEAN NOT NULL DEFAULT false)`);
  await q(`CREATE TABLE IF NOT EXISTS clips (id SERIAL PRIMARY KEY, title TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', mime TEXT NOT NULL, size BIGINT NOT NULL, poster TEXT, parts JSONB NOT NULL DEFAULT '[]', ready BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`ALTER TABLE clips ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT ''`);
  await q(`CREATE TABLE IF NOT EXISTS students (id SERIAL PRIMARY KEY, name TEXT NOT NULL, phone TEXT, start_day DATE NOT NULL, days INT NOT NULL, memo TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS code TEXT`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS logins INT NOT NULL DEFAULT 0`);
  await q(`CREATE TABLE IF NOT EXISTS student_devices (id SERIAL PRIMARY KEY, student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE, token TEXT UNIQUE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS student_logs (id BIGSERIAL PRIMARY KEY, student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE, at TIMESTAMPTZ NOT NULL DEFAULT now(), kind TEXT NOT NULL, dev INT, device TEXT, place TEXT)`);
  await q(`CREATE INDEX IF NOT EXISTS student_logs_sid ON student_logs(student_id, id)`);
  await q(`CREATE TABLE IF NOT EXISTS student_watch (student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE, title TEXT NOT NULL, pos REAL NOT NULL, dur REAL NOT NULL, seen TEXT NOT NULL, first_at TIMESTAMPTZ NOT NULL DEFAULT now(), at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(student_id, title))`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS lessons JSONB`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS applied_at TIMESTAMPTZ`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS lang TEXT`); // 안내문 언어 (신청한 화면 언어)
  await q(`CREATE TABLE IF NOT EXISTS applies (id SERIAL PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, contact TEXT, lessons JSONB NOT NULL, pack BOOLEAN NOT NULL DEFAULT FALSE, amount INT, lang TEXT, terms_ver TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`ALTER TABLE applies ADD COLUMN IF NOT EXISTS payer TEXT`);
  await q(`ALTER TABLE applies ADD COLUMN IF NOT EXISTS cur TEXT`); // usd = 달러, 비어 있으면 원
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS terms_ver TEXT`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS terms_at TIMESTAMPTZ`);
  // 연습 사진 피드백: fb = 산 횟수, fb_used = 쓴 횟수, fb_paid = 받은 금액(fb_usd 면 달러)
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb INT NOT NULL DEFAULT 0`); await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_used INT NOT NULL DEFAULT 0`);
  await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_paid INT`); await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_usd BOOLEAN NOT NULL DEFAULT FALSE`); await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_at DATE`); await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_prev INT NOT NULL DEFAULT 0`); await q(`ALTER TABLE students ADD COLUMN IF NOT EXISTS fb_last INT`); // 마지막으로 산 날 · 그 전까지 산 횟수 · 마지막에 낸 금액 (환불 계산)
  await q(`ALTER TABLE applies ADD COLUMN IF NOT EXISTS fb INT`); await q(`ALTER TABLE applies ADD COLUMN IF NOT EXISTS fbp INT`); // fbp = 신청 금액(amount) 안에 든 피드백 금액
  await q(`CREATE TABLE IF NOT EXISTS fb_reqs (id SERIAL PRIMARY KEY, student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE, no INT NOT NULL, lang TEXT NOT NULL DEFAULT 'ko', text TEXT NOT NULL DEFAULT '', tr TEXT, pics JSONB NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now(), reply TEXT, reply_tr TEXT, reply_pics JSONB, reply_at TIMESTAMPTZ)`);
  await q(`CREATE TABLE IF NOT EXISTS login_fails (key TEXT PRIMARY KEY, n INT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE INDEX IF NOT EXISTS pageviews_day ON pageviews(day)`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS prev TEXT`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS vid TEXT`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS sid TEXT`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS dur_ms INTEGER`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS device TEXT`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS region TEXT`);
  await q(`ALTER TABLE pageviews ADD COLUMN IF NOT EXISTS city TEXT`);
  await q(`CREATE INDEX IF NOT EXISTS pageviews_vid ON pageviews(vid)`);
  await q(`CREATE TABLE IF NOT EXISTS live_now (sid TEXT PRIMARY KEY, vid TEXT, at TIMESTAMPTZ NOT NULL DEFAULT now(), path TEXT NOT NULL, lang TEXT, country TEXT, device TEXT)`); // 지금 접속 중인 사람
  await q(`ALTER TABLE live_now ADD COLUMN IF NOT EXISTS left_at TIMESTAMPTZ`); // 나간 시각 (방금 나간 사람을 5분 동안 보여 줌)
  await q(`ALTER TABLE live_now ADD COLUMN IF NOT EXISTS rv SMALLINT`); // 0 처음 · 1 전에 왔던 사람 · 2 오늘 다시 온 사람
  await q(`CREATE TABLE IF NOT EXISTS page_clicks (id BIGSERIAL PRIMARY KEY, ts TIMESTAMPTZ NOT NULL DEFAULT now(), day DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Seoul')::date, path TEXT, kind TEXT NOT NULL, lang TEXT, sid TEXT)`);
  await q(`CREATE INDEX IF NOT EXISTS page_clicks_day ON page_clicks(day)`);
  await q(`CREATE TABLE IF NOT EXISTS push_subs (id SERIAL PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, label TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS reminded_at TIMESTAMPTZ`);
  await q(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS grade_manual TEXT`);
  await q(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS reminded1_at TIMESTAMPTZ`);
  // 신청 페이지의 1:1 결제 문의 (tok = 손님 브라우저 쿠키의 해시, 본인만 볼 수 있음)
  await q(`CREATE TABLE IF NOT EXISTS asks (id SERIAL PRIMARY KEY, tok TEXT UNIQUE NOT NULL, name TEXT NOT NULL, contact TEXT, ckey TEXT, pin TEXT, fails INT NOT NULL DEFAULT 0, lang TEXT NOT NULL DEFAULT 'ko', unread BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS ask_msgs (id SERIAL PRIMARY KEY, ask_id INT NOT NULL REFERENCES asks(id) ON DELETE CASCADE, who TEXT NOT NULL, text TEXT NOT NULL, tr TEXT, at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await q(`CREATE TABLE IF NOT EXISTS ask_toks (tok TEXT PRIMARY KEY, ask_id INT NOT NULL REFERENCES asks(id) ON DELETE CASCADE, at TIMESTAMPTZ NOT NULL DEFAULT now())`); // 확인 번호로 연 다른 기기
  await q(`CREATE INDEX IF NOT EXISTS asks_ckey ON asks(ckey)`);
  await q(`ALTER TABLE asks ADD COLUMN IF NOT EXISTS amt INT`); await q(`ALTER TABLE asks ADD COLUMN IF NOT EXISTS pinv TEXT`); await q(`ALTER TABLE ask_msgs ADD COLUMN IF NOT EXISTS pic TEXT`); // pinv = 관리자에게 보여 줄 확인 번호
  // 신청 금액 (한국어는 원, 외국어는 달러)
  await q(`CREATE INDEX IF NOT EXISTS ask_msgs_aid ON ask_msgs(ask_id, id)`);
  await sixLessons(q);
  _ready = true;
}

const VAPID_PUBLIC = 'BH5bSGy-LesmPwgK9e6Y8wpwUcZmNDBD1LB8Yji7r3mTUIV3wSz2IHPVabwl7DYOgYwYrjn-le-v3RwDG2hknRI';
let _wp = null;
async function webpush() {
  if (_wp) return _wp;
  if (!process.env.VAPID_PRIVATE_KEY) throw new Error('VAPID_PRIVATE_KEY 없음');
  const m = await import('web-push'); const wp = m.default || m;
  wp.setVapidDetails('mailto:admin@joo92.com', VAPID_PUBLIC, process.env.VAPID_PRIVATE_KEY);
  _wp = wp; return wp;
}
// 등록된 모든 기기에 알림 보내기 (만료된 기기는 지움)
async function pushAll(q, payload, onlyEndpoint) {
  const wp = await webpush();
  const subs = onlyEndpoint ? await q(`SELECT * FROM push_subs WHERE endpoint=$1`, [onlyEndpoint]) : await q(`SELECT * FROM push_subs`);
  let sent = 0, err = '';
  for (const s of subs) {
    try { await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 6, urgency: 'high' }); sent++; }
    catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { await q(`DELETE FROM push_subs WHERE id=$1`, [s.id]); err = '만료된 기기'; } else err = ((e && e.statusCode ? e.statusCode + ' ' : '') + String((e && (e.body || e.message)) || e)).slice(0, 200); }
  }
  return { sent, total: subs.length, err: err || undefined };
}

// ---------- 온라인 강의 수강생 로그인 ----------
const SCOOKIE = 'jh_class', SDAYS = 180, SMAX = 2; // 한 사람이 쓸 수 있는 기기 수
const TERMS = '2027-01-02'; // 약관 날짜 (js/jh-terms.js 의 JHT_DATE 와 같게). 바꾸면 수강생이 다시 동의해야 강의가 열림
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
// 연락처는 전화번호 또는 이메일 (외국어 화면은 이메일로 신청). 둘 다 phone 칸에 저장
const isMail = p => { p = String(p || ''); return p.length <= 80 && /^[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+\.[^\s@.<>"'(),;:]{2,}$/.test(p); };
const contactOf = p => { p = String(p || '').normalize('NFKC').trim(); return p.includes('@') ? (isMail(p) ? p.toLowerCase() : '') : p.replace(/[^0-9+]/g, '').slice(0, 20); };
const phoneKey = p => { if (String(p || '').includes('@')) return contactOf(p); let d = String(p || '').replace(/\D/g, ''); if (/^82(0)?1\d{8,9}$/.test(d)) d = '0' + d.replace(/^820?/, ''); return d.slice(0, 20); };
const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
const SQL_ON = `(now() AT TIME ZONE 'Asia/Seoul')::date >= s.start_day AS begun, (now() AT TIME ZONE 'Asia/Seoul')::date < s.start_day + s.days AS live, (s.start_day + s.days - 1)::text AS end_day`;
// 로그인한 수강생. 기간이 아니면 live/begun 이 false
async function studentOf(req) {
  const t = readCookie(req, SCOOKIE); if (!t || t.length > 100) return null;
  await ensureTables(); const q = await module.exports.db();
  return (await q(`SELECT s.id, s.name, s.phone, s.terms_ver = '${TERMS}' AS agreed, s.lessons, s.fb, s.fb_used, d.id AS device, ${SQL_ON} FROM student_devices d JOIN students s ON s.id=d.student_id WHERE d.token=$1`, [sha(t)]))[0] || null;
}
// 산 강의: students.lessons = { 강의id: { s:시작일, d:일수, p:낸 금액 } }, 비어 있으면 전체 강의
const dayAdd = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const lessonId = (l, i) => l.id || 'd' + (i + 1);
// en: 영어 음성 · 외국어 자막 포함 여부 (예전에 등록한 강의는 포함으로 봄)
function ownedOf(s) {
  const m = typeof s.lessons === 'string' ? JSON.parse(s.lessons) : s.lessons; if (!m) return null;
  const now = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), o = {};
  for (const id in m) { const e = dayAdd(m[id].s, m[id].d - 1); o[id] = { s: m[id].s, e, on: now >= m[id].s && now <= e, over: now > e, en: m[id].e !== 0 }; }
  return o;
}
function classCookie(res, t) { res.setHeader('Set-Cookie', `${SCOOKIE}=${t || ''}; Path=/; Max-Age=${t ? SDAYS * 86400 : 0}; HttpOnly; Secure; SameSite=Lax`); }
// 틀린 횟수를 먼저 올리고 확인 (15분 동안 max번을 넘으면 잠김)
async function tryCount(q, key, max) {
  const r = await q(`INSERT INTO login_fails AS f (key, n) VALUES($1, 1) ON CONFLICT (key) DO UPDATE SET n = CASE WHEN f.at < now() - interval '15 minutes' THEN 1 ELSE f.n + 1 END, at = CASE WHEN f.at < now() - interval '15 minutes' THEN now() ELSE f.at END RETURNING n`, [key]);
  return r[0].n <= max;
}
// 접속한 기기 종류와 대략적인 지역 (IP 주소는 저장하지 않음)
function uaName(ua) {
  ua = String(ua || '');
  const d = /iPhone/.test(ua) ? '아이폰' : /iPad/.test(ua) ? '아이패드' : /SM-[TX]\d/.test(ua) ? '갤럭시탭' : /SM-|SAMSUNG|SamsungBrowser/.test(ua) ? '갤럭시' : /Android/.test(ua) ? (/Mobile/.test(ua) ? '안드로이드폰' : '안드로이드 태블릿') : /Windows/.test(ua) ? '윈도우 PC' : /Macintosh/.test(ua) ? '맥' : '기타 기기';
  const b = /KAKAOTALK/i.test(ua) ? '카톡' : /Instagram/i.test(ua) ? '인스타' : /NAVER/i.test(ua) ? '네이버' : /Line\//.test(ua) ? '라인' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /Whale/.test(ua) ? '웨일' : /Edg/.test(ua) ? '엣지' : /Chrome|CriOS/.test(ua) ? '크롬' : /Safari/.test(ua) ? '사파리' : '';
  return d + (b ? ' · ' + b : '');
}
function placeOf(req) {
  const h = req.headers, cc = String(h['x-vercel-ip-country'] || '').slice(0, 2).toUpperCase(); if (!/^[A-Z]{2}$/.test(cc)) return null;
  let c = String(h['x-vercel-ip-city'] || ''), n = cc; try { c = decodeURIComponent(c); } catch (e) {} try { n = new Intl.DisplayNames('ko', { type: 'region' }).of(cc) || cc; } catch (e) {}
  const k = c ? require('./_cities').koCity(cc, c) : null, v = (k && k.ko) || c.slice(0, 60);
  return cc === 'KR' && v ? v : n + (v ? ' ' + v : '');
}
async function studentLog(q, req, sid, dev, kind) { await q(`INSERT INTO student_logs(student_id, kind, dev, device, place) VALUES($1,$2,$3,$4,$5)`, [sid, kind, dev, uaName(req.headers['user-agent']), placeOf(req)]); }
async function studentLogin(req, res, phone, code) {
  await ensureTables(); const q = await module.exports.db();
  const pk = phoneKey(phone), ip = String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || '-').trim().slice(0, 60);
  await q(`DELETE FROM login_fails WHERE at < now() - interval '1 day'`);
  const a = await tryCount(q, 'i:' + sha(ip).slice(0, 24), 30), b = await tryCount(q, 'p:' + pk, 5);
  if (!a || !b) return 'locked';
  const list = pk.includes('@') ? await q(`SELECT s.id, s.phone, s.code, ${SQL_ON} FROM students s WHERE s.code IS NOT NULL AND lower(s.phone) = $1`, [pk]) : pk.length >= 8 ? await q(`SELECT s.id, s.phone, s.code, ${SQL_ON} FROM students s WHERE s.code IS NOT NULL AND right(regexp_replace(s.phone, '[^0-9]', '', 'g'), 8) = $1`, [pk.slice(-8)]) : [];
  const c = Buffer.from(sha(String(code || '').replace(/\D/g, '')));
  const s = list.find(x => phoneKey(x.phone) === pk && crypto.timingSafeEqual(c, Buffer.from(sha(x.code))));
  if (!s) { await new Promise(r => setTimeout(r, 500)); return 'bad'; }
  await q(`DELETE FROM login_fails WHERE key=$1`, ['p:' + pk]); await q(`UPDATE login_fails SET n=n-1 WHERE key=$1`, ['i:' + sha(ip).slice(0, 24)]);
  if (!s.live) return 'ended'; if (!s.begun) return 'early';
  const cur = await studentOf(req); if (cur && cur.id === s.id) { await studentLog(q, req, s.id, cur.device, 'login'); return null; }
  if (cur) await q(`DELETE FROM student_devices WHERE id=$1`, [cur.device]);
  const t = crypto.randomBytes(32).toString('base64url');
  const dv = (await q(`INSERT INTO student_devices(student_id, token) VALUES($1,$2) RETURNING id`, [s.id, sha(t)]))[0];
  await studentLog(q, req, s.id, dv.id, 'login');
  await q(`DELETE FROM student_devices WHERE student_id=$1 AND id NOT IN (SELECT id FROM student_devices WHERE student_id=$1 ORDER BY last_at DESC, id DESC LIMIT ${SMAX})`, [s.id]); // 가장 오래 안 쓴 기기부터 로그아웃
  await q(`UPDATE students SET logins=logins+1 WHERE id=$1`, [s.id]);
  classCookie(res, t); return null;
}

// 연습 사진 피드백 옵션: 횟수와 가격은 관리자 강의 설정에서 바꿈. 답변 기한(3일)은 약관에도 적혀 있음
const FBD = 3, FB0 = { on: true, n: 3, krw: 150000, usd: 200 };
// usd 는 받고 싶은 금액. 손님 가격 u = 강의처럼 PayPal 수수료를 더해 5달러 단위로 올림
async function fbConf(q) { const c = await fbRaw(q); return { ...c, u: feeUp(c.usd) }; }
async function fbRaw(q) { const r = (await q(`SELECT value FROM settings WHERE key='fb'`))[0]; return { ...FB0, ...(r ? JSON.parse(r.value) : {}) }; }
const jpgOf = d => { const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d || '')), b = m && Buffer.from(m[1], 'base64'); return b && b.length >= 100 && b.length <= 3 * 1024 * 1024 && b[0] === 255 && b[1] === 216 && b[2] === 255 ? b : null; };
async function blobDel(ps) { if (!ps.length) return; try { const { del } = await import('@vercel/blob'); await del(ps); } catch (e) {} }
// 사진 여러 장 저장. 하나라도 잘못됐으면 null
async function fbPut(sid, data, min) {
  const B = (Array.isArray(data) ? data.slice(0, 5) : []).map(jpgOf); if (B.length < min || B.some(b => !b)) return null;
  const { put } = await import('@vercel/blob'), ps = [];
  try { for (const b of B) ps.push((await put(`feedback/${sid}/${Date.now()}.jpg`, b, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: true })).pathname); } catch (e) { await blobDel(ps); throw e; }
  return ps;
}
async function fbMine(q, s) {
  if (!s.fb) return null;
  const R = await q(`SELECT id, no, text, jsonb_array_length(pics) AS n, extract(epoch FROM at)*1000 AS at, reply, reply_tr, COALESCE(jsonb_array_length(reply_pics),0) AS rn, extract(epoch FROM reply_at)*1000 AS rat FROM fb_reqs WHERE student_id=$1 ORDER BY id DESC LIMIT 50`, [s.id]);
  return { n: s.fb, used: s.fb_used, list: R.map(r => ({ id: r.id, no: r.no, t: r.text, n: r.n, at: Number(r.at), due: Number(r.at) + FBD * 86400000, r: r.rat ? r.reply_tr || r.reply || '' : null, rn: r.rn, rat: r.rat ? Number(r.rat) : 0 })) };
}
// 수강생의 1:1 대화 번호 (없으면 새로 만듦). 피드백도 이 대화창에 같이 보임
async function askFor(q, s, lang) { const ck = phoneKey(s.phone); return ((await q(`SELECT id FROM asks WHERE ckey=$1 ORDER BY last_at DESC LIMIT 1`, [ck]))[0] || await askOpen(q, { s, ck }, lang, true)).id; }
async function fbNew(q, s, b, translate) {
  if (s.fb_used >= s.fb) return 'used'; if (!(await tryCount(q, 'b:' + s.id, 10))) return 'many';
  const text = hideCard(String(b.text || '').normalize('NFKC').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3000)), lang = /^(en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || '')) ? b.lang : 'ko';
  if (!text) return 'txt'; // 글 없이 사진만 보내면 횟수를 쓰지 않음
  const ps = await fbPut(s.id, b.data, 1); if (!ps) return 'chk';
  const u = (await q(`UPDATE students SET fb_used=fb_used+1 WHERE id=$1 AND fb_used < fb RETURNING fb_used`, [s.id]))[0]; if (!u) { await blobDel(ps); return 'used'; }
  let tr = null; if (text && !/[\uAC00-\uD7A3]/.test(text)) { try { tr = (await translate(text, 'auto', 'ko')).text || null; } catch (e) {} }
  try {
    await q(`INSERT INTO fb_reqs(student_id, no, lang, text, tr, pics) VALUES($1,(SELECT COALESCE(MAX(no),0)+1 FROM fb_reqs WHERE student_id=$1),$2,$3,$4,$5::jsonb)`, [s.id, lang, text, tr, JSON.stringify(ps)]);
    await q(`UPDATE asks SET last_at=now(), lang=$2 WHERE id=$1`, [await askFor(q, s, lang), lang]);
  }
  catch (e) { await q(`UPDATE students SET fb_used=fb_used-1 WHERE id=$1`, [s.id]); await blobDel(ps); throw e; }
  try { await module.exports.pushAll(q, { title: '📷 연습 사진 피드백 요청', body: s.name + '님 · 사진 ' + ps.length + '장' + (text ? ' · ' + (tr || text).replace(/\s+/g, ' ').slice(0, 90) : ''), url: '/admin#lec/ask', tag: 'fb-' + s.id }); } catch (e) {}
  return null;
}
// 수강 중에 피드백만 신청 (강의 없이 lessons=[] 로 신청 목록에 쌓임). 결제 안내는 1:1 대화로
const fbWait = async (q, s) => { const k = phoneKey(s.phone); return (await q(`SELECT phone FROM applies WHERE fb IS NOT NULL AND lessons='[]'::jsonb`)).some(r => phoneKey(r.phone) === k); };
async function fbOffer(q, s) { if (await fbWait(q, s)) return { fbw: 1 }; const F = await fbConf(q); return F.on ? { fbo: { n: F.n, krw: F.krw, usd: F.u } } : {}; }
async function fbOrder(q, s, b) {
  if (await fbWait(q, s)) return null; const F = await fbConf(q); if (!F.on) return 'err'; if (!(await tryCount(q, 'o:' + s.id, 5))) return 'many';
  const lang = /^(en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || '')) ? b.lang : 'ko', ko = lang === 'ko', amt = ko ? F.krw : F.u, pr = ko ? amt.toLocaleString('ko-KR') + '원' : '$' + amt.toLocaleString('en-US');
  await q(`INSERT INTO applies(name, phone, payer, lessons, pack, amount, lang, terms_ver, cur, fb, fbp) VALUES($1,$2,$1,'[]'::jsonb,FALSE,$3,$4,$5,$6,$7,$3)`, [s.name, s.phone, amt, lang, TERMS, ko ? 'krw' : 'usd', F.n]);
  const S = { s, ck: phoneKey(s.phone) }, a = (await q(`SELECT id, name FROM asks WHERE ckey=$1 ORDER BY last_at DESC LIMIT 1`, [S.ck]))[0] || await askOpen(q, S, lang);
  await q(`INSERT INTO ask_msgs(ask_id, who, text, tr) VALUES($1,'c',$2,$3)`, [a.id, ko ? '연습 사진 피드백 ' + F.n + '회를 구매합니다.\n' + pr : 'Practice photo feedback x' + F.n + '\n' + pr, ko ? null : '📷 연습 사진 피드백 ' + F.n + '회를 구매합니다. PayPal 결제 방법을 보내 주세요.\n' + pr]);
  await q(`UPDATE asks SET unread=TRUE, last_at=now(), lang=$2, amt=$3 WHERE id=$1`, [a.id, lang, amt]);
  try { await module.exports.pushAll(q, { title: '📷 피드백 추가 구매', body: s.name + '님 · ' + F.n + '회 · ' + pr, url: '/admin#lec/stu', tag: 'fbo-' + s.id }); } catch (e) {}
  return null;
}
async function fbPicOf(req, id, i, r) {
  await ensureTables(); const q = await module.exports.db(), f = (await q(`SELECT student_id, ${r ? 'reply_pics' : 'pics'} AS p FROM fb_reqs WHERE id=$1`, [id]))[0]; if (!f || !f.p || !f.p[i]) return null;
  if (await module.exports.isAuthed(req)) return f.p[i];
  const s = await studentOf(req); return s && s.live && s.id === f.student_id ? f.p[i] : null;
}
// 수강생을 지울 때(sid), 또는 6개월 지난 피드백을 사진까지 지움. 쓴 횟수는 그대로 남음
async function fbWipe(q, sid) {
  const R = await q(`DELETE FROM fb_reqs WHERE ${sid ? 'student_id=$1' : `COALESCE(reply_at, at) < now() - interval '180 days'`} RETURNING pics, reply_pics`, sid ? [sid] : []);
  await blobDel(R.flatMap(r => [...(r.pics || []), ...(r.reply_pics || [])]));
}
// 수강 신청 (로그인 없이): 약관에 동의하고 강의를 골라 신청하면 관리자 신청 목록에 쌓이고 알림이 감
async function classInfo(q) {
  const v = {}; for (const r of await q(`SELECT key, value FROM settings WHERE key IN ('course','course_tr')`)) v[r.key] = JSON.parse(r.value);
  const c = v.course, nz = x => (x === undefined || x === null ? null : Number(x)), F = await fbConf(q); return { tr: v.course_tr || {}, fb: F.on ? { n: F.n, krw: F.krw, usd: F.u } : null, course: c ? { title: c.title, intro: c.intro, days: c.days, disc: c.disc, discE: nz(c.discE), teaser: c.teaser || '', lessons: c.lessons.map((l, i) => ({ id: lessonId(l, i), title: l.title, note: l.note, more: l.more || '', min: l.min, price: l.price === undefined ? null : l.price, disc: Number(l.disc) || 0, usd: nz(l.usd), discE: nz(l.discE), clip: '', pv: l.pv || (l.clip && l.clip !== 's6' ? 1 : undefined), parts: (l.parts || []).map(p => ({ t: p.t, m: p.m })) })) } : null };
}
// 할인 계산 (100원 단위). js/jh-class.js lecOff와 같은 식이어야 함
const offOf = (p, d, u) => d > 0 ? (u ? Math.round(p * (100 - d) / 100) : Math.round(p * (100 - d) / 10000) * 100) : p; // u = 달러
// 묶음에서 원래 가격보다 실제로 내린 비율 (강의별 할인 + 묶음 할인). 가격이 빈 강의가 있으면 묶음 할인율 그대로
// 영어 음성 포함 강의: 달러 가격(usd, 비우면 290)과 할인(discE, 비우면 0). js/jh-class.js lecSide 와 같게
const USD = 290;
// usd = 받고 싶은 금액. PayPal 수수료(4.4% + 0.30달러)를 더해 5달러 단위로 올림. js/jh-class.js lecFeeUp 과 같게
const feeUp = n => n > 0 ? Math.ceil(((n + 0.3) / 0.956) / 5 - 1e-9) * 5 : 0;
const sideOf = (c, en) => !en || !c ? c : { ...c, u: 1, disc: Number(c.discE) || 0, lessons: (c.lessons || []).map(l => ({ ...l, u: 1, price: feeUp(l.usd === null || l.usd === undefined ? USD : Number(l.usd)), disc: Number(l.discE) || 0 })) };
const packOff = c => { const L = c.lessons || [], d = Number(c.disc) || 0; if (!d) return 0; if (!L.length || L.some(l => l.price === null || l.price === undefined)) return d; const s = L.reduce((a, l) => a + l.price, 0), n = offOf(L.reduce((a, l) => a + offOf(l.price, Number(l.disc) || 0, c.u), 0), d, c.u); return s ? Math.round((s - n) * 100 / s) : d; };
// 이미 로그인한 사람: 수강생이거나, 이 기기에서 1:1 문의가 열려 있는 손님 (이름·연락처를 다시 묻지 않음)
async function whoOf(q, req) {
  const S = await askStu(q, req); if (S) return { st: 1, S, a: S.a, name: S.s.name, con: S.s.phone };
  const t = askTok(req), x = t ? (await q(`SELECT id, name, contact FROM asks WHERE tok=$1 OR id=(SELECT ask_id FROM ask_toks WHERE tok=$1)`, [sha(t)]))[0] : null;
  return x && x.contact && phoneKey(x.contact).length >= 8 ? { a: x, name: x.name, con: x.contact } : null;
}
async function applyNew(req, b, res) {
  await ensureTables(); const q = await module.exports.db(), W = b.known === true ? await whoOf(q, req) : null; if (b.known === true && !W) return 'login';
  if (W) b = { ...b, name: W.name, phone: W.con, payer: '' };
  const cut = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n), name = cut(b.name, 50), phone = contactOf(b.phone), pk = phoneKey(phone);
  if (b.web) return null; // 자동 등록 프로그램이 채우는 숨은 칸
  if (!name || (pk.includes('@') ? false : pk.length < 8)) return 'chk'; if (b.ver !== TERMS) return 'err';
  const ip = String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || '-').trim().slice(0, 60);
  if (!(await tryCount(q, 'a:' + sha(ip).slice(0, 24), 10))) return 'many';
  const lang = /^(en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || '')) ? b.lang : 'ko', eng = lang !== 'ko'; // 외국어 화면에서 신청하면 영어 음성 포함 강의
  const course = sideOf((await classInfo(q)).course, eng), all = course ? course.lessons : [1, 2, 3, 4, 5, 6].map(n => ({ id: 'd' + n, title: n + '편', price: eng ? feeUp(USD) : null, disc: 0 }));
  const pack = b.pack === true, L1 = pack ? all : all.filter(l => Array.isArray(b.lessons) && b.lessons.includes(l.id)); // 강의 없이 피드백만 살 수도 있음
  const sum = L1.some(l => l.price === null) ? null : L1.reduce((a, l) => a + offOf(l.price, l.disc, eng), 0), disc = course && course.disc !== undefined && course.disc !== null ? course.disc : 0;
  const F = b.fb === true ? await fbConf(q) : null, fb = F && F.on ? F.n : null; if (!L1.length && !fb) return 'need';
  const fo = !L1.length,  fbp = fb ? (eng ? F.u : F.krw) : null, fT = fb ? (fo ? '' : ' + ') + (eng ? 'Practice photo feedback x' + fb : '연습 사진 피드백 ' + fb + '회') : '';
  const amount = sum === null ? null : (pack ? offOf(sum, disc, eng) : sum) + (fbp || 0);
  // 같은 번호로 다시 신청하면 새 신청으로 바꿈
  for (const r of await q(`SELECT id, phone FROM applies`)) if (phoneKey(r.phone) === pk) await q(`DELETE FROM applies WHERE id=$1`, [r.id]);
  if ((await q(`SELECT count(*)::int AS n FROM applies`))[0].n >= 500) return 'many';
  await q(`INSERT INTO applies(name, phone, payer, lessons, pack, amount, lang, terms_ver, cur, fb, fbp) VALUES($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11)`, [name, phone, cut(b.payer, 50) || name, JSON.stringify(L1.map(l => l.id)), pack, amount, lang, TERMS, eng ? 'usd' : 'krw', fb, fbp]);
  if (res) try { await askApply(q, req, res, { W, fo, name, con: phone, ck: pk, pin: String(b.pin || ''), lang, amount, what: (fo ? '' : !eng ? (pack ? '전체 묶음 ' + L1.length + '편' : L1.map(l => all.indexOf(l) + 1 + '편').join(', ')) : pack ? 'Full bundle (' + L1.length + ' lessons)' : (L1.length > 1 ? 'Lessons ' : 'Lesson ') + L1.map(l => all.indexOf(l) + 1).join(', ')) + fT }); } catch (e) {} // 문의창이 안 만들어져도 신청은 그대로 접수
  let last; try { last = await module.exports.pushAll(q, { title: fo ? '📷 피드백 구매' : '🎓 온라인 수강 구매', body: name + '님' + (cut(b.payer, 50) && cut(b.payer, 50) !== name ? ' (입금자 ' + cut(b.payer, 50) + ')' : '') + ' · ' + (pack ? '전체 묶음 ' + L1.length + '편' : L1.map(l => l.title).join(', ')) + (fb ? (fo ? '' : ' + ') + '피드백 ' + fb + '회' : '') + (eng ? ' · 영어 포함' : '') + (amount === null ? '' : ' · ' + (eng ? '$' + amount.toLocaleString('en-US') : amount.toLocaleString('ko-KR') + '원')), url: '/admin#lec/stu', tag: 'apply-' + sha(pk).slice(0, 8) }); } catch (e) { last = { sent: 0, total: 0, err: String((e && e.message) || e).slice(0, 200) }; }
  // 마지막 신청 알림이 갔는지 남겨 둠 (관리자 설정 화면에 보임)
  try { await q(`INSERT INTO settings(key, value) VALUES('push_apply', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [JSON.stringify({ ...last, at: new Date().toISOString() })]); } catch (e) {}
  return null;
}

// ---------- 1:1 결제 문의 ----------
const ACOOKIE = 'jh_ask', askTok = req => { const t = readCookie(req, ACOOKIE); return /^[a-f0-9]{48}$/.test(t || '') ? t : ''; };
// 카드번호처럼 보이는 숫자(13~19자리, 카드 검사식 통과)는 저장하지 않고 가림
const luhn = d => { let s = 0; for (let i = 0; i < d.length; i++) { let n = +d[d.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
const hideCard = s => s.replace(/\d(?:[ -]?\d){12,18}/g, m => (luhn(m.replace(/\D/g, '')) ? '****' : m));
// 확인 번호(숫자 4자리) 비교용. 관리자에게 보여 줄 번호는 pinv 에 따로 저장 (손님 쪽 응답에는 넣지 않음)
const pinHash = (pin, salt) => { salt = salt || crypto.randomBytes(12).toString('hex'); return salt + ':' + crypto.scryptSync(String(pin), salt, 32).toString('hex'); };
const pinOk = (pin, h) => { if (!h) return false; const a = Buffer.from(pinHash(pin, h.split(':')[0])), b = Buffer.from(h); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const askOf = async (q, t) => (t ? (await q(`SELECT id, name, unread, ckey FROM asks WHERE tok=$1 OR id=(SELECT ask_id FROM ask_toks WHERE tok=$1)`, [sha(t)]))[0] : null) || null;
const askCookie = (res, t) => res.setHeader('Set-Cookie', `${ACOOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${t ? 180 * 86400 : 0}`);
const ipKey = req => sha(String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || '-').trim().slice(0, 60)).slice(0, 24);
// 다른 기기에서 연락처 + 확인 번호로 내 문의 열기. 15분에 5번, 모두 20번 틀리면 관리자가 번호를 바꿔 줄 때까지 잠김
async function askFind(req, res, b) {
  await ensureTables(); const q = await module.exports.db(), ck = phoneKey(contactOf(b.contact)), pin = String(b.pin || '').normalize('NFKC').replace(/\D/g, '');
  if (ck.length < 8 && !ck.includes('@') || pin.length !== 4) return 'chk';
  const kc = 'k:' + sha(ck).slice(0, 24), ki = 'f:' + ipKey(req), x = await tryCount(q, ki, 20), y = await tryCount(q, kc, 5); if (!x || !y) return 'locked';
  const L = await q(`SELECT id, pin, fails FROM asks WHERE ckey=$1 ORDER BY last_at DESC LIMIT 5`, [ck]), a = L.find(r => r.fails < 20 && pinOk(pin, r.pin));
  if (!a) { await q(`UPDATE asks SET fails=fails+1 WHERE ckey=$1`, [ck]); await new Promise(r => setTimeout(r, 400)); return L.length && L.every(r => r.fails >= 20) ? 'locked' : 'bad'; }
  await q(`UPDATE asks SET fails=0 WHERE id=$1`, [a.id]); await q(`DELETE FROM login_fails WHERE key=$1`, [kc]);
  const t = crypto.randomBytes(24).toString('hex'); await q(`INSERT INTO ask_toks(tok, ask_id) VALUES($1,$2)`, [sha(t), a.id]);
  await q(`DELETE FROM ask_toks WHERE ask_id=$1 AND tok NOT IN (SELECT tok FROM ask_toks WHERE ask_id=$1 ORDER BY at DESC LIMIT 5)`, [a.id]);
  askCookie(res, t); return null;
}
// 신청 내용을 1:1 문의에 남겨서, 관리자가 거기로 계좌나 PayPal 결제 방법을 보냄
const APPLIED = { ko: '온라인 수강을 구매합니다.', en: 'I would like to purchase:', vi: 'Tôi muốn mua:', ja: '購入を希望します。', th: 'ฉันต้องการซื้อ:', 'zh-CN': '我要购买：', 'zh-TW': '我要購買：', es: 'Quiero comprar:', hy: 'Ցանկանում եմ գնել՝' };
async function askApply(q, req, res, o) {
  const ko = o.lang === 'ko'; if (!o.W && (!/^\d{4}$/.test(o.pin) || (!ko && !o.ck.includes('@')))) return;
  let t = askTok(req), a = o.W ? o.W.a || await askOpen(q, o.W.S, o.lang) : await askOf(q, t); if (!o.W && a && a.ckey !== o.ck) a = null; // 다른 사람의 문의에는 붙이지 않음
  if (o.W) ; // 로그인한 사람은 확인 번호를 그대로 둠
  else if (a) await q(`UPDATE asks SET pin=$2, pinv=$3, fails=0 WHERE id=$1`, [a.id, pinHash(o.pin), o.pin]);
  else { t = crypto.randomBytes(24).toString('hex'); a = (await q(`INSERT INTO asks(tok, name, contact, ckey, pin, lang, pinv) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [sha(t), o.name, o.con, o.ck, pinHash(o.pin), o.lang, o.pin]))[0]; }
  const d = '\n' + o.what + (o.amount === null ? '' : ' · ' + (ko ? o.amount.toLocaleString('ko-KR') + '원' : '$' + o.amount.toLocaleString('en-US')));
  await q(`INSERT INTO ask_msgs(ask_id, who, text, tr) VALUES($1,'c',$2,$3)`, [a.id, (o.fo && ko ? '피드백을 구매합니다.' : APPLIED[o.lang]) + d, ko ? null : (o.fo ? '📷 연습 사진 피드백' : '🎓 온라인 수강') + '을 구매합니다. PayPal 결제 방법을 보내 주세요.' + d]);
  await q(`UPDATE asks SET unread=TRUE, last_at=now(), lang=$2, amt=$3 WHERE id=$1`, [a.id, o.lang, o.amount]); if (!o.W) askCookie(res, t);
}
// 로그인한 수강생의 대화: 등록된 연락처와 같은 대화를 먼저 찾고, 없으면 이 기기에서 열어 둔 대화
async function askStu(q, req) {
  const s = await studentOf(req); if (!s || !s.live || !s.begun) return null;
  const ck = phoneKey(s.phone), a = ck && (await q(`SELECT id, name, unread, ckey FROM asks WHERE ckey=$1 ORDER BY last_at DESC LIMIT 1`, [ck]))[0];
  return { s, ck, a: a || await askOf(q, askTok(req)) };
}
// 1:1 대화 사진: 비공개 저장소에 두고 본인과 관리자만 봄. 대화를 지우면 사진도 지움
async function askPicSave(q, id, who, data) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(data || '')), buf = m && Buffer.from(m[1], 'base64');
  if (!buf || buf.length < 100 || buf.length > 3 * 1024 * 1024 || buf[0] !== 255 || buf[1] !== 216 || buf[2] !== 255) return 'chk';
  const n = (await q(`SELECT count(*)::int AS n, count(pic)::int AS p FROM ask_msgs WHERE ask_id=$1`, [id]))[0]; if (n.n >= 400 || n.p >= 100) return 'many';
  const { put } = await import('@vercel/blob'), o = await put(`asks/${id}/${Date.now()}.jpg`, buf, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: true });
  await q(`INSERT INTO ask_msgs(ask_id, who, text, pic) VALUES($1,$2,'',$3)`, [id, who, o.pathname]); return null;
}
async function askPicOf(req, id) {
  await ensureTables(); const q = await module.exports.db(), m = (await q(`SELECT ask_id, pic FROM ask_msgs WHERE id=$1 AND pic IS NOT NULL`, [id]))[0]; if (!m) return null;
  if (await module.exports.isAuthed(req)) return m.pic;
  const a = await askOf(q, askTok(req)); if (a && a.id === m.ask_id) return m.pic;
  const s = await askStu(q, req); return s && s.a && s.a.id === m.ask_id ? m.pic : null;
}
// id 가 없으면 6개월 지난 대화를 모두 지움
async function askWipe(q, id) {
  const w = id ? `id=$1` : `last_at < now() - interval '180 days'`, P = id ? [id] : [];
  const ps = (await q(`SELECT pic FROM ask_msgs WHERE pic IS NOT NULL AND ask_id IN (SELECT id FROM asks WHERE ${w})`, P)).map(r => r.pic);
  if (ps.length) { try { const { del } = await import('@vercel/blob'); await del(ps); } catch (e) {} }
  await q(`DELETE FROM asks WHERE ${w}`, P);
}
async function askPhoto(req, b) {
  await ensureTables(); const q = await module.exports.db(), S = await askStu(q, req); if (!S) return 'login';
  if (!(await tryCount(q, 'i:' + S.s.id, 20))) return 'many';
  const lang = /^(en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || '')) ? b.lang : 'ko', a = S.a || await askOpen(q, S, lang);
  const e = await askPicSave(q, a.id, 'c', b.data); if (e) return e;
  await q(`UPDATE asks SET unread=TRUE, last_at=now(), lang=$2 WHERE id=$1`, [a.id, lang]);
  try { await module.exports.pushAll(q, { title: '💬 수강생 1:1 문의', body: a.name + '님 · 📷 사진을 보냈습니다', url: '/admin#lec/ask', tag: 'ask-' + a.id }); } catch (e) {}
  return null;
}
const askOpen = async (q, S, lang, read) => (await q(`INSERT INTO asks(tok, name, contact, ckey, lang, unread) VALUES($1,$2,$3,$4,$5,$6) RETURNING id, name`, [sha(crypto.randomBytes(24).toString('hex')), S.s.name, S.s.phone, S.ck, lang, !read]))[0];
async function askMine(req, st) {
  const t = askTok(req); if (!t && !st) return { msgs: [] };
  await ensureTables(); const q = await module.exports.db();
  const S = st ? await askStu(q, req) : null, a = st ? S && S.a : await askOf(q, t), x = S ? { st: 1, fb: await fbMine(q, S.s), ...(await fbOffer(q, S.s)) } : {}; if (!a) return { msgs: [], ...x };
  return { ...x, name: a.name, wait: a.unread, msgs: (await q(`SELECT id, who, text, tr, pic IS NOT NULL AS pic, extract(epoch FROM at)*1000 AS at FROM ask_msgs WHERE ask_id=$1 ORDER BY id`, [a.id])).map(m => ({ id: m.id, me: m.who === 'c', t: m.who === 'c' ? m.text : m.tr || m.text, at: Number(m.at), ...(m.pic ? { pic: 1 } : {}) })) };
}
async function askNew(req, res, b, translate) {
  if (b.web) return null; // 자동 등록 프로그램이 채우는 숨은 칸
  const one = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n), text = hideCard(String(b.text || '').normalize('NFKC').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, b.st ? 3000 : 1000));
  if (!text) return 'chk';
  await ensureTables(); const q = await module.exports.db();
  if (!(await tryCount(q, 'q:' + ipKey(req), 10))) return 'many';
  const lang = /^(en|vi|ja|th|zh-CN|zh-TW|es|hy)$/.test(String(b.lang || '')) ? b.lang : 'ko';
  const S = b.st ? await askStu(q, req) : null; if (b.st && !S) return 'login';
  let t = askTok(req), a = S ? S.a : await askOf(q, t);
  if (!a && S) a = await askOpen(q, S, lang);
  else if (!a) {
    const name = one(b.name, 50), con = contactOf(b.contact), ck = phoneKey(con), pin = String(b.pin || '').normalize('NFKC'); if (!name || !/^\d{4}$/.test(pin)) return 'chk';
    if (lang === 'ko' ? ck.includes('@') || ck.length < 8 : !ck.includes('@')) return 'con'; // 한국어는 전화번호, 외국어는 이메일
    await askWipe(q); // 6개월 지난 문의는 자동 삭제
    if ((await q(`SELECT count(*)::int AS n FROM asks`))[0].n >= 2000) return 'many';
    t = crypto.randomBytes(24).toString('hex');
    a = (await q(`INSERT INTO asks(tok, name, contact, ckey, pin, lang, pinv) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id, name`, [sha(t), name, con, ck, pinHash(pin), lang, pin]))[0];
  } else if ((await q(`SELECT count(*)::int AS n FROM ask_msgs WHERE ask_id=$1`, [a.id]))[0].n >= 200) return 'many';
  if (!S) askCookie(res, t);
  let tr = null; if (!/[\uAC00-\uD7A3]/.test(text)) { try { tr = (await translate(text, 'auto', 'ko')).text || null; } catch (e) {} } // 실패하면 관리자에서 다시 번역
  await q(`INSERT INTO ask_msgs(ask_id, who, text, tr) VALUES($1,'c',$2,$3)`, [a.id, text, tr]);
  await q(`UPDATE asks SET unread=TRUE, last_at=now(), lang=$2 WHERE id=$1`, [a.id, lang]);
  try { await module.exports.pushAll(q, { title: S ? '💬 수강생 1:1 문의' : '💬 결제 문의', body: a.name + '님 · ' + (tr || text).replace(/\s+/g, ' ').slice(0, 120), url: '/admin#lec/ask', tag: 'ask-' + a.id }); } catch (e) {}
  return null;
}

function noStore(res) { res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); }

// 홈 팝업: 켜 둔 것만 순서대로 (event → web → class). 예전 설정(pop/webPop)도 그대로 읽음
const POPS = ['event', 'web', 'class'], POP_MIN = [30, 60, 180, 360, 720, 1440];
const popsOf = c => Array.isArray(c.pops) ? POPS.filter(x => c.pops.includes(x)) : c.pop === 'auto' ? ['event', 'web'] : c.pop === 'off' ? [] : POPS.includes(c.pop) ? [c.pop] : c.webPop !== false ? ['web'] : [];
const popMinOf = c => POP_MIN.includes(c.popMin) ? c.popMin : 60;
// 지금 나올 팝업: 2개 이상 켜면 정한 시간마다 돌아가며 (한국시간 0시 기준)
const popNow = c => { const a = popsOf(c); return a.length ? a[Math.floor((Date.now() + 32400000) / (popMinOf(c) * 60000)) % a.length] : 'off'; };
module.exports = { whoOf, askFor, fbOffer, fbOrder, FBD, fbConf, fbPut, fbMine, fbNew, fbPicOf, fbWipe, askPhoto, askPicSave, askPicOf, askWipe, askMine, askNew, askFind, askCookie, pinHash, sideOf, packOff, POPS, POP_MIN, popsOf, popMinOf, popNow, isAuthed, setLogin, clearLogin, passwordOk, changePassword, db, ensureTables, noStore, classInfo, applyNew, studentOf, TERMS, dayAdd, lessonId, ownedOf, studentLogin, studentLog, classCookie, phoneKey, contactOf, newCode, pushAll, VAPID_PUBLIC };
