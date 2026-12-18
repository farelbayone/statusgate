export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type TokenKey = "ok" | "admin" | "none" | "exp" | "bad" | "na";
export type Scenario = { id: number; method: Method; path: string; token: TokenKey; body: Record<string, unknown> | string | null; server: string; answer: number; why: string };

export const TOKEN_LABEL: Record<TokenKey, string> = {
  ok: "valid, role=user", admin: "valid, role=admin", none: "tidak dikirim",
  exp: "kedaluwarsa 2 jam lalu", bad: "signature tidak valid", na: "endpoint publik",
};
const S = (id: number, method: Method, path: string, token: TokenKey, body: Scenario["body"], server: string, answer: number, why: string): Scenario =>
  ({ id, method, path, token, body, server, answer, why });

export const SCENARIOS: Scenario[] = [
  S(1, "GET", "/api/users/42", "ok", null, "sehat, user 42 ada", 200, "Request valid dan data ditemukan, jadi 200 OK dengan body profil."),
  S(2, "GET", "/api/products?page=1&limit=20", "na", null, "sehat, 20 produk tersedia", 200, "Query valid, data dikembalikan: 200 OK."),
  S(3, "POST", "/api/users", "admin", { name: "Rani", email: "rani@mail.dev" }, "sehat, email belum terdaftar", 201, "Resource baru dibuat: 201 Created, idealnya dengan header Location."),
  S(4, "POST", "/api/orders", "ok", { sku: "KB-88", qty: 2 }, "sehat, order tersimpan dengan id 5521", 201, "Order baru terbentuk, jadi 201 Created."),
  S(5, "PUT", "/api/settings/theme", "ok", { theme: "dark" }, "sehat, tersimpan, tanpa data balik", 204, "Sukses tanpa body respons: 204 No Content."),
  S(6, "DELETE", "/api/sessions/abc123", "ok", null, "sehat, sesi dihapus", 204, "Penghapusan sukses tanpa body: 204 No Content."),
  S(7, "DELETE", "/api/comments/77", "ok", null, "sehat, komentar milik user ini dihapus", 204, "Hapus berhasil dan tidak ada konten untuk dikembalikan: 204."),
  S(8, "GET", "/v1/users", "na", null, "endpoint v1 dipensiunkan, kini permanen di /v2/users", 301, "Pindah permanen ke URL baru: 301 Moved Permanently."),
  S(9, "GET", "/old-blog/post-1", "na", null, "domain blog dipindah permanen ke blog.statusgate.dev", 301, "Lokasi baru bersifat permanen: 301 dengan header Location."),
  S(10, "POST", "/api/login", "na", '{"email":"a@b.dev","password":"x"', "sehat, parser JSON gagal: kurung tutup hilang", 400, "Sintaks JSON rusak sehingga request tidak bisa dibaca: 400 Bad Request."),
  S(11, "GET", "/api/search?limit=abc", "na", null, "sehat, parameter limit harus angka", 400, "Parameter query tidak valid secara format: 400 Bad Request."),
  S(12, "GET", "/api/me", "none", null, "sehat, endpoint butuh login", 401, "Tidak ada kredensial sama sekali: 401 Unauthorized."),
  S(13, "GET", "/api/orders", "exp", null, "sehat, JWT melewati exp", 401, "Token kedaluwarsa berarti identitas tidak terverifikasi: 401."),
  S(14, "GET", "/api/profile", "bad", null, "sehat, verifikasi signature JWT gagal", 401, "Token palsu atau dimodifikasi: 401 Unauthorized."),
  S(15, "GET", "/api/admin/users", "ok", null, "sehat, endpoint khusus role=admin", 403, "User dikenal tapi tidak berizin: 403 Forbidden."),
  S(16, "DELETE", "/api/projects/9", "ok", null, "sehat, proyek 9 milik user lain", 403, "Login valid namun bukan pemilik resource: 403 Forbidden."),
  S(17, "GET", "/api/users/99999", "ok", null, "sehat, tidak ada user dengan id 99999", 404, "Resource tidak ada: 404 Not Found."),
  S(18, "GET", "/api/v1/unknown-route", "na", null, "sehat, tidak ada rute yang cocok", 404, "Rute tidak terdaftar: 404 Not Found."),
  S(19, "POST", "/api/register", "na", { email: "bukan-email", password: "S3cret!pass" }, "sehat, JSON valid tapi email gagal validasi", 422, "Format JSON benar, isi gagal validasi: 422 Unprocessable Entity."),
  S(20, "POST", "/api/orders", "ok", { sku: "KB-88", qty: -5 }, "sehat, qty harus lebih dari 0", 422, "Nilai tidak masuk akal secara aturan bisnis: 422."),
  S(21, "PUT", "/api/users/42/password", "ok", { password: "123" }, "sehat, password minimal 8 karakter", 422, "Payload terbaca, tapi aturan validasi dilanggar: 422."),
  S(22, "POST", "/api/login", "na", { email: "a@b.dev", password: "***" }, "sehat, IP ini 120 request/menit (limit 60)", 429, "Melewati rate limit: 429 Too Many Requests."),
  S(23, "GET", "/api/search?q=sepatu", "ok", null, "sehat, kuota 100 request/menit habis, Retry-After: 30", 429, "Kuota habis, klien disuruh menunggu: 429."),
  S(24, "POST", "/api/otp/send", "na", { phone: "+62812xxxx" }, "sehat, OTP sudah diminta 5 kali dalam semenit", 429, "Spam permintaan OTP kena throttle: 429."),
  S(25, "GET", "/api/reports/daily", "ok", null, "NullPointerException tidak tertangkap di handler", 500, "Bug tak terduga di server: 500 Internal Server Error."),
  S(26, "POST", "/api/checkout", "ok", { cart: "c-91" }, "proses crash karena bug di kode kupon", 500, "Kesalahan internal aplikasi: 500."),
  S(27, "GET", "/api/weather?city=Jakarta", "na", null, "gateway menerima respons upstream yang rusak", 502, "Upstream membalas data tidak valid: 502 Bad Gateway."),
  S(28, "GET", "/api/pay/status/991", "ok", null, "service pembayaran upstream mati mendadak", 502, "Gateway tidak mendapat respons valid dari upstream: 502."),
  S(29, "GET", "/api/feed", "ok", null, "connection pool database habis", 503, "Layanan sementara tidak sanggup melayani: 503 Service Unavailable."),
  S(30, "POST", "/api/upload", "ok", { file: "laporan.pdf" }, "mode maintenance aktif, Retry-After: 600", 503, "Sedang maintenance: 503 dengan Retry-After."),
  S(31, "GET", "/api/reports/annual", "ok", null, "upstream butuh 60 detik, batas proxy 30 detik", 504, "Upstream terlalu lama: 504 Gateway Timeout."),
  S(32, "GET", "/api/export/orders.csv", "ok", null, "upstream tidak merespons sampai batas waktu", 504, "Gateway menyerah menunggu upstream: 504."),
  S(33, "GET", "/api/health", "na", null, "semua dependensi sehat", 200, "Health check sukses: 200 OK."),
  S(34, "PUT", "/api/articles/12", "ok", { title: "Rilis v2" }, "sehat, artikel diperbarui dan objek terbaru dikembalikan", 200, "Update sukses dengan body hasil: 200 OK."),
  S(35, "POST", "/api/files", "ok", { name: "avatar.png", size: 48211 }, "sehat, file tersimpan, Location: /api/files/883", 201, "File baru dibuat: 201 Created."),
  S(36, "GET", "/assets/logo.png", "na", null, "aset dipindah permanen ke CDN cdn.statusgate.dev", 301, "Aset pindah selamanya ke CDN: 301."),
];

const tokenHeader = (t: TokenKey) =>
  t === "none" || t === "na" ? null : `Bearer ${t === "exp" ? "<expired.jwt>" : t === "bad" ? "<tampered.jwt>" : t === "admin" ? "<admin.jwt>" : "<user.jwt>"}`;

export const curl = (s: Scenario) => {
  const p = [`curl -i -X ${s.method} 'https://api.statusgate.dev${s.path}'`];
  const a = tokenHeader(s.token);
  if (a) p.push(`  -H 'Authorization: ${a}'`);
  if (s.body !== null) { p.push("  -H 'Content-Type: application/json'"); p.push(`  -d '${typeof s.body === "string" ? s.body : JSON.stringify(s.body)}'`); }
  return p.join(" \\\n");
};

export const rawJson = (s: Scenario) => {
  const headers: Record<string, string> = { Host: "api.statusgate.dev", Accept: "application/json" };
  const a = tokenHeader(s.token);
  if (a) headers.Authorization = a;
  if (s.body !== null) headers["Content-Type"] = "application/json";
  return JSON.stringify({ request: { method: s.method, path: s.path, headers, body: s.body }, server_state: s.server }, null, 2);
};
