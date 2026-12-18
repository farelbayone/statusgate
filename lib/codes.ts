export type CodeInfo = { code: number; name: string; desc: string; use: string };
export const CODES: CodeInfo[] = [
  { code: 200, name: "OK", desc: "Request berhasil dan respons membawa data.", use: "GET /users/42 mengembalikan profil pengguna." },
  { code: 201, name: "Created", desc: "Resource baru berhasil dibuat.", use: "POST /users sukses; sertakan header Location ke resource baru." },
  { code: 204, name: "No Content", desc: "Berhasil, tanpa body respons.", use: "DELETE /sessions/abc, atau PUT pengaturan yang tidak mengembalikan data." },
  { code: 301, name: "Moved Permanently", desc: "Resource pindah permanen ke URL lain.", use: "Migrasi /v1 ke /v2 atau pindah domain." },
  { code: 400, name: "Bad Request", desc: "Request rusak: sintaks JSON salah atau parameter tidak valid.", use: "JSON tidak tertutup, query limit=abc." },
  { code: 401, name: "Unauthorized", desc: "Belum terautentikasi: token hilang, kedaluwarsa, atau tidak valid.", use: "JWT expired. Minta login ulang atau refresh token." },
  { code: 403, name: "Forbidden", desc: "Identitas dikenal, tetapi tidak punya izin.", use: "User biasa mengakses /admin." },
  { code: 404, name: "Not Found", desc: "Resource atau rute tidak ditemukan.", use: "GET /users/99999 yang tidak ada." },
  { code: 422, name: "Unprocessable Entity", desc: "Format benar, tetapi isi gagal validasi semantik.", use: "Email tidak valid, quantity negatif." },
  { code: 429, name: "Too Many Requests", desc: "Melewati rate limit.", use: "Kirim header Retry-After agar klien menunggu." },
  { code: 500, name: "Internal Server Error", desc: "Bug atau error tak terduga di server.", use: "Exception yang tidak tertangkap." },
  { code: 502, name: "Bad Gateway", desc: "Gateway menerima respons tidak valid dari upstream.", use: "Upstream crash atau membalas data rusak." },
  { code: 503, name: "Service Unavailable", desc: "Layanan sementara tidak bisa melayani (maintenance atau overload).", use: "Connection pool DB habis, mode maintenance." },
  { code: 504, name: "Gateway Timeout", desc: "Upstream terlalu lama merespons.", use: "Laporan berat melewati batas waktu proxy." },
];
export const cat = (c: number) => `${Math.floor(c / 100)}xx`;
export const nameOf = (c: number) => `${c} ${CODES.find((x) => x.code === c)?.name ?? ""}`;
export const TONE: Record<string, { text: string; border: string; bg: string }> = {
  "2xx": { text: "text-emerald-300", border: "border-emerald-400/50", bg: "bg-emerald-400/10" },
  "3xx": { text: "text-cyan-300", border: "border-cyan-400/50", bg: "bg-cyan-400/10" },
  "4xx": { text: "text-amber-300", border: "border-amber-400/50", bg: "bg-amber-400/10" },
  "5xx": { text: "text-rose-300", border: "border-rose-400/50", bg: "bg-rose-400/10" },
};
