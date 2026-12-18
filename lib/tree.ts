export type TNode = { q: string; opts: { l: string; n: TNode | number }[] };
export const TREE: TNode = {
  q: "Apa yang terjadi pada request ini?",
  opts: [
    { l: "Berhasil diproses", n: { q: "Apakah ada body yang dikembalikan?", opts: [
      { l: "Ya, data yang diminta", n: 200 }, { l: "Ya, resource baru dibuat", n: 201 }, { l: "Tidak, body kosong", n: 204 } ] } },
    { l: "Resource pindah ke URL lain secara permanen", n: 301 },
    { l: "Salah di sisi klien", n: { q: "Apa masalahnya?", opts: [
      { l: "Format request rusak (JSON atau parameter)", n: 400 },
      { l: "Token hilang, kedaluwarsa, atau palsu", n: 401 },
      { l: "Identitas jelas, tetapi tidak punya izin", n: 403 },
      { l: "Resource atau rute tidak ada", n: 404 },
      { l: "Format benar, tetapi isi gagal validasi", n: 422 },
      { l: "Terlalu banyak request", n: 429 } ] } },
    { l: "Salah di sisi server", n: { q: "Apa penyebabnya?", opts: [
      { l: "Bug atau exception di aplikasi sendiri", n: 500 },
      { l: "Upstream mati atau membalas data rusak", n: 502 },
      { l: "Maintenance atau kelebihan beban", n: 503 },
      { l: "Upstream terlalu lama merespons", n: 504 } ] } },
  ],
};
