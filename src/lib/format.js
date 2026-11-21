const rupiahFormatter = new Intl.NumberFormat('id-ID');
const angkaFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const NAMA_BULAN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

/**
 * Memformat angka ke format mata uang Rupiah (contoh: Rp40.000).
 */
export function formatRupiah(nilai) {
  const num = Number(nilai ?? 0);
  if (!Number.isFinite(num)) return 'Rp0';
  const bulat = Math.round(num);
  return `Rp${rupiahFormatter.format(bulat)}`;
}

/**
 * Memformat kuantitas beserta satuannya (contoh: 5 kg atau 2 pcs).
 */
export function formatKuantitas(nilai, satuan = 'kg') {
  const num = Number(nilai ?? 0);
  if (!Number.isFinite(num)) return `0 ${satuan}`;
  return `${angkaFormatter.format(num)} ${satuan}`;
}

/**
 * Mengurai string tanggal/waktu PostgreSQL tanpa pergeseran zona waktu browser.
 */
function parseIsoParts(value) {
  if (!value) return null;
  const str = String(value).trim();
  const match = str.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (!match) return null;
  return {
    year: match[1],
    month: Number(match[2]),
    day: match[3],
    hour: match[4] ?? '00',
    minute: match[5] ?? '00',
    hasTime: Boolean(match[4]),
  };
}

/**
 * Memformat tanggal saja (contoh: 26 Nov 2026).
 */
export function formatTanggal(value) {
  const p = parseIsoParts(value);
  if (!p) return '-';
  const bulan = NAMA_BULAN[p.month - 1] ?? String(p.month).padStart(2, '0');
  return `${Number(p.day)} ${bulan} ${p.year}`;
}

/**
 * Memformat tanggal dan jam WITA (contoh: 26 Nov 2026, 08:30 WITA).
 */
export function formatTanggalWaktu(value) {
  const p = parseIsoParts(value);
  if (!p) return '-';
  const bulan = NAMA_BULAN[p.month - 1] ?? String(p.month).padStart(2, '0');
  if (!p.hasTime) return `${Number(p.day)} ${bulan} ${p.year}`;
  return `${Number(p.day)} ${bulan} ${p.year}, ${p.hour}:${p.minute} WITA`;
}

/**
 * Menghasilkan nilai string YYYY-MM-DDTHH:mm untuk input datetime-local (WITA).
 */
export function formatDateTimeInput(dateObj = new Date()) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(dateObj).replace(' ', 'T');
}

/**
 * Menghasilkan tanggal YYYY-MM-DD hari ini dalam zona waktu WITA.
 */
export function getTodayWitaDate() {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}
