// 관리자 API 공통: 로그인 확인, 데이터베이스 연결
const crypto = require('crypto');

const COOKIE = 'jh_admin';
const MAX_AGE = 60 * 60 * 24 * 30; // 30일

function secret() { return process.env.ADMIN_PASSWORD || ''; }
function sign(v) { return crypto.createHmac('sha256', 'jh:' + secret()).update(v).digest('base64url'); }
function makeToken() { const exp = String(Date.now() + MAX_AGE * 1000); return exp + '.' + sign(exp); }
function okToken(t) {
  if (!t || !secret()) return false;
  const [exp, sig] = String(t).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return good.length === sig.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig));
}
function readCookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
}
function isAuthed(req) { return okToken(readCookie(req, COOKIE)); }
function setLogin(res) { res.setHeader('Set-Cookie', `${COOKIE}=${makeToken()}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Strict`); }
function clearLogin(res) { res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`); }
function passwordOk(p) {
  const a = Buffer.from(String(p || '')), b = Buffer.from(secret());
  return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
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
async function ensureTables() {
  if (_ready) return;
  const q = await module.exports.db();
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
  _ready = true;
}

function noStore(res) { res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); }

module.exports = { isAuthed, setLogin, clearLogin, passwordOk, db, ensureTables, noStore };
