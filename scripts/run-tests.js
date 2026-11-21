import pg from 'pg';
import { loadEnv } from './_env.js';

loadEnv();

const results = [];

function record(id, skenario, passed, sqlstate, pesan) {
  results.push({
    id,
    skenario,
    status: passed ? 'PASS' : 'FAIL',
    sqlstate: sqlstate || '-',
    pesan: pesan || '-',
  });
}

// PostgreSQL 18 memberi 23001 untuk ON DELETE RESTRICT; versi sebelumnya 23503
const RESTRICT_DITOLAK = ['23503', '23001'];

async function runNegative(client, id, skenario, expectedState, fn) {
  await client.query('BEGIN');
  try {
    await fn();
    record(id, skenario, false, 'NONE', 'Query seharusnya ditolak tetapi berhasil');
  } catch (err) {
    // expectedState boleh satu kode atau daftar kode yang sama-sama sah
    const ok = [expectedState].flat().includes(err.code);
    record(
      id,
      skenario,
      ok,
      err.code || 'UNKNOWN',
      ok ? err.message : `Ekspektasi ${expectedState}, aktual ${err.code}: ${err.message}`
    );
  } finally {
    await client.query('ROLLBACK');
  }
}

async function runPositiveTx(client, id, skenario, fn) {
  await client.query('BEGIN');
  try {
    const msg = await fn();
    record(id, skenario, true, '00000', msg);
  } catch (err) {
    record(id, skenario, false, err.code || 'ERR', err.message);
  } finally {
    await client.query('ROLLBACK');
  }
}

async function runQueryTest(client, id, skenario, fn) {
  try {
    const msg = await fn();
    record(id, skenario, true, '00000', msg);
  } catch (err) {
    record(id, skenario, false, err.code || 'ASSERT', err.message);
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL belum diset di .env atau environment.');
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    await client.query("SET timezone = 'Asia/Makassar'");

    // --- DATA VALIDATION (11) ---
    await runPositiveTx(client, 'DV-01', 'Pelanggan valid berhasil disimpan', async () => {
      const r = await client.query(
        `INSERT INTO pelanggan (nama, no_telepon, alamat)
         VALUES ('Sari Uji', '081299998888', 'Jl. Uji Coba') RETURNING id_pelanggan`
      );
      return `Tersimpan id_pelanggan=${r.rows[0].id_pelanggan}`;
    });

    await runNegative(client, 'DV-02', 'Nama pelanggan NULL ditolak (23502)', '23502', async () => {
      await client.query(`INSERT INTO pelanggan (nama, no_telepon) VALUES (NULL, '081277776666')`);
    });

    await runNegative(client, 'DV-03', 'Telepon duplikat ditolak (23505)', '23505', async () => {
      await client.query(`INSERT INTO pelanggan (nama, no_telepon) VALUES ('Duplikat', '081200000001')`);
    });

    await runNegative(client, 'DV-04', 'Format telepon salah ditolak (23514)', '23514', async () => {
      await client.query(`INSERT INTO pelanggan (nama, no_telepon) VALUES ('Salah Telp', '0812-ABC')`);
    });

    await runNegative(client, 'DV-05', 'Berat negatif ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg)
         VALUES (1, 2, -2, 8000)`
      );
    });

    await runNegative(client, 'DV-06', 'Berat nol ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg)
         VALUES (1, 2, 0, 8000)`
      );
    });

    await runNegative(client, 'DV-07', 'Harga layanan negatif ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO layanan (nama_layanan, harga_per_kg, estimasi_hari)
         VALUES ('Layanan Negatif', -5000, 1)`
      );
    });

    await runNegative(client, 'DV-08', 'Pembayaran negatif ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
         VALUES (1, -5000, 'Tunai')`
      );
    });

    await runNegative(client, 'DV-09', 'Metode pembayaran di luar daftar ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
         VALUES (1, 5000, 'Kredit')`
      );
    });

    await runNegative(client, 'DV-10', 'Status pengerjaan tidak dikenal ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO riwayat_status (id_pesanan, status)
         VALUES (1, 'Dibatalkan')`
      );
    });

    await runNegative(client, 'DV-11', 'Estimasi selesai lebih awal dari tanggal masuk ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO pesanan (id_pelanggan, kode_pesanan, tanggal_masuk, estimasi_selesai)
         VALUES (1, 'ORD-ERR-EST', '2026-11-26 10:00:00', '2026-11-25 10:00:00')`
      );
    });

    // --- DATA INTEGRITY (15) ---
    await runNegative(client, 'DI-01', 'FK pesanan ke pelanggan fiktif ditolak (23503)', '23503', async () => {
      await client.query(`INSERT INTO pesanan (id_pelanggan, kode_pesanan) VALUES (99999, 'ORD-FK-1')`);
    });

    await runNegative(client, 'DI-02', 'FK detail ke pesanan fiktif ditolak (23503)', '23503', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg)
         VALUES (99999, 1, 2, 5000)`
      );
    });

    await runNegative(client, 'DI-03', 'FK detail ke layanan fiktif ditolak (23503)', '23503', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg)
         VALUES (1, 99999, 2, 5000)`
      );
    });

    await runNegative(client, 'DI-04', 'FK pembayaran ke pesanan fiktif ditolak oleh FK (23503)', '23503', async () => {
      await client.query(
        `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
         VALUES (99999, 10000, 'Tunai')`
      );
    });

    await runNegative(client, 'DI-05', 'PK duplikat pelanggan ditolak (23505)', '23505', async () => {
      await client.query(
        `INSERT INTO pelanggan (id_pelanggan, nama, no_telepon)
         VALUES (1, 'Bentrok PK', '081255554444')`
      );
    });

    await runNegative(client, 'DI-06', 'Hapus pelanggan yang punya pesanan ditolak (23503/23001)', RESTRICT_DITOLAK, async () => {
      await client.query(`DELETE FROM pelanggan WHERE id_pelanggan = 1`);
    });

    await runNegative(client, 'DI-07', 'Hapus layanan terpakai ditolak (23503/23001)', RESTRICT_DITOLAK, async () => {
      await client.query(`DELETE FROM layanan WHERE id_layanan = 2`);
    });

    await runNegative(client, 'DI-08', 'Hapus pesanan yang sudah dibayar ditolak (23503/23001)', RESTRICT_DITOLAK, async () => {
      await client.query(`DELETE FROM pesanan WHERE id_pesanan = 1`);
    });

    await runNegative(client, 'DI-09', 'Bayar melebihi sisa tagihan ditolak trigger (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
         VALUES (1, 25000, 'Tunai')`
      );
    });

    await runPositiveTx(client, 'DI-10', 'Bayar pas melunasi tagihan berhasil', async () => {
      await client.query(
        `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
         VALUES (1, 20000, 'Tunai')`
      );
      const { rows: [row] } = await client.query(
        `SELECT status_pembayaran, sisa_tagihan FROM v_tagihan_pesanan WHERE id_pesanan = 1`
      );
      if (row.status_pembayaran !== 'Lunas' || Number(row.sisa_tagihan) !== 0) {
        throw new Error(`Status seharusnya Lunas, aktual ${row.status_pembayaran}`);
      }
      return `status_pembayaran=${row.status_pembayaran}, sisa=${row.sisa_tagihan}`;
    });

    await runNegative(client, 'DI-11', 'Lompat status ORD-001 (Dicuci -> Selesai) ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO riwayat_status (id_pesanan, status)
         VALUES (1, 'Selesai')`
      );
    });

    await runNegative(client, 'DI-12', 'Ubah status pesanan Diambil (ORD-002) ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO riwayat_status (id_pesanan, status)
         VALUES (2, 'Selesai')`
      );
    });

    await runPositiveTx(client, 'DI-13', 'Maju satu tahap ORD-001 (Dicuci -> Dikeringkan) berhasil', async () => {
      await client.query(
        `INSERT INTO riwayat_status (id_pesanan, status, catatan)
         VALUES (1, 'Dikeringkan', 'Masuk pengering')`
      );
      const { rows: [row] } = await client.query(
        `SELECT status_pengerjaan FROM v_status_terakhir WHERE id_pesanan = 1`
      );
      if (row.status_pengerjaan !== 'Dikeringkan') {
        throw new Error(`Status aktual ${row.status_pengerjaan}`);
      }
      return `status_pengerjaan=${row.status_pengerjaan}`;
    });

    await runNegative(client, 'DI-14', 'Isi manual kolom generated subtotal ditolak (428C9)', '428C9', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg, subtotal)
         VALUES (1, 2, 1, 8000, 99999)`
      );
    });

    await runQueryTest(client, 'DI-15', 'Transaksi gagal di tengah jalan menghasilkan 0 pesanan yatim', async () => {
      await client.query('BEGIN');
      try {
        const { rows: [p] } = await client.query(
          `INSERT INTO pesanan (id_pelanggan, kode_pesanan)
           VALUES (1, 'ORD-ROLLBACK-TEST') RETURNING id_pesanan`
        );
        await client.query(
          `INSERT INTO detail_pesanan (id_pesanan, id_layanan, berat_kg, harga_per_kg)
           VALUES ($1, 2, 2, 8000)`,
          [p.id_pesanan]
        );
        await client.query(
          `INSERT INTO pembayaran (id_pesanan, jumlah_bayar, metode)
           VALUES ($1, 50000, 'Tunai')`,
          [p.id_pesanan]
        );
        throw new Error('Seharusnya gagal overpay');
      } catch (err) {
        await client.query('ROLLBACK');
        if (err.code !== '23514') throw err;
      }
      const { rows: [cek] } = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM pesanan WHERE kode_pesanan = 'ORD-ROLLBACK-TEST'`
      );
      if (cek.cnt !== 0) {
        throw new Error(`Terdapat ${cek.cnt} pesanan yatim`);
      }
      return 'Pesanan yatim = 0 setelah ROLLBACK';
    });

    // --- QUERY TESTING (8) ---
    await runQueryTest(client, 'QT-01', 'Jumlah pelanggan seed = 8 (Andi s.d. Hadi)', async () => {
      const { rows } = await client.query(`SELECT nama FROM pelanggan ORDER BY id_pelanggan`);
      if (rows.length !== 8 || rows[0].nama !== 'Andi' || rows[7].nama !== 'Hadi') {
        throw new Error(`Ditemukan ${rows.length} pelanggan`);
      }
      return `8 pelanggan (${rows[0].nama}..${rows[7].nama})`;
    });

    await runQueryTest(client, 'QT-02', 'Pesanan milik Andi adalah ORD-001 dan ORD-005', async () => {
      const { rows } = await client.query(
        `SELECT p.kode_pesanan
         FROM pesanan p
         JOIN pelanggan pl ON pl.id_pelanggan = p.id_pelanggan
         WHERE pl.nama = 'Andi'
         ORDER BY p.kode_pesanan`
      );
      const codes = rows.map((r) => r.kode_pesanan).join(',');
      if (codes !== 'ORD-001,ORD-005') {
        throw new Error(`Aktual: ${codes}`);
      }
      return codes;
    });

    await runQueryTest(client, 'QT-03', 'Total tagihan seluruh pesanan seed = 367000', async () => {
      const { rows: [r] } = await client.query(
        `SELECT SUM(total_tagihan)::numeric(14,0) AS total FROM v_tagihan_pesanan`
      );
      if (Number(r.total) !== 367000) {
        throw new Error(`Aktual: ${r.total}`);
      }
      return `total_tagihan=${r.total}`;
    });

    await runQueryTest(client, 'QT-04', 'Pendapatan harian 20-25 Nov cocok (total 210000)', async () => {
      const { rows } = await client.query(
        `SELECT to_char(DATE(tanggal_bayar), 'YYYY-MM-DD') AS tgl, SUM(jumlah_bayar)::numeric(14,0) AS pendapatan
         FROM pembayaran
         GROUP BY DATE(tanggal_bayar)
         ORDER BY DATE(tanggal_bayar)`
      );
      const expected = {
        '2026-11-20': 56000,
        '2026-11-22': 88000,
        '2026-11-23': 14000,
        '2026-11-24': 42000,
        '2026-11-25': 10000,
      };
      const actual = Object.fromEntries(rows.map((r) => [r.tgl, Number(r.pendapatan)]));
      const total = rows.reduce((s, r) => s + Number(r.pendapatan), 0);
      for (const [k, v] of Object.entries(expected)) {
        if (actual[k] !== v) {
          throw new Error(`Tanggal ${k}: ekspektasi ${v}, aktual ${actual[k]}`);
        }
      }
      if (total !== 210000) throw new Error(`Total aktual ${total}`);
      return `Total=210000 (${rows.length} hari)`;
    });

    await runQueryTest(client, 'QT-05', 'Rekap status (Diterima 1, Dicuci 2, Dikeringkan 1, Disetrika 1, Selesai 2, Diambil 3)', async () => {
      const { rows } = await client.query(
        `SELECT status_pengerjaan, COUNT(*)::int AS jml
         FROM v_status_terakhir
         GROUP BY status_pengerjaan`
      );
      const map = Object.fromEntries(rows.map((r) => [r.status_pengerjaan, r.jml]));
      const expected = { Diterima: 1, Dicuci: 2, Dikeringkan: 1, Disetrika: 1, Selesai: 2, Diambil: 3 };
      for (const [k, v] of Object.entries(expected)) {
        if (map[k] !== v) throw new Error(`Status ${k}: ekspektasi ${v}, aktual ${map[k]}`);
      }
      return JSON.stringify(map);
    });

    await runQueryTest(client, 'QT-06', 'Riwayat ORD-004 berisi 5 tahap berurutan', async () => {
      const { rows } = await client.query(
        `SELECT r.status
         FROM riwayat_status r
         JOIN pesanan p ON p.id_pesanan = r.id_pesanan
         WHERE p.kode_pesanan = 'ORD-004'
         ORDER BY r.waktu_perubahan ASC, r.id_riwayat ASC`
      );
      const seq = rows.map((r) => r.status).join(' -> ');
      if (seq !== 'Diterima -> Dicuci -> Dikeringkan -> Disetrika -> Selesai') {
        throw new Error(`Aktual: ${seq}`);
      }
      return seq;
    });

    await runQueryTest(client, 'QT-07', 'Pesanan belum lunas adalah ORD-001, 003, 006, 007, 010', async () => {
      const { rows } = await client.query(
        `SELECT kode_pesanan, sisa_tagihan
         FROM v_tagihan_pesanan
         WHERE status_pembayaran <> 'Lunas'
         ORDER BY kode_pesanan`
      );
      const codes = rows.map((r) => r.kode_pesanan).join(',');
      if (codes !== 'ORD-001,ORD-003,ORD-006,ORD-007,ORD-010') {
        throw new Error(`Aktual: ${codes}`);
      }
      return codes;
    });

    await runQueryTest(client, 'QT-08', 'Bukti bahaya JOIN langsung vs view CTE pada ORD-005', async () => {
      const { rows: [joinLangsung] } = await client.query(
        `SELECT SUM(dp.subtotal)::numeric(14,0) AS tagihan_salah
         FROM pesanan p
         JOIN detail_pesanan dp ON dp.id_pesanan = p.id_pesanan
         JOIN pembayaran pb ON pb.id_pesanan = p.id_pesanan
         WHERE p.kode_pesanan = 'ORD-005'`
      );
      const { rows: [viewBenar] } = await client.query(
        `SELECT total_tagihan::numeric(14,0) AS tagihan_benar
         FROM v_tagihan_pesanan
         WHERE kode_pesanan = 'ORD-005'`
      );
      if (Number(joinLangsung.tagihan_salah) !== 48000 || Number(viewBenar.tagihan_benar) !== 24000) {
        throw new Error(`JOIN=${joinLangsung.tagihan_salah}, View=${viewBenar.tagihan_benar}`);
      }
      return `JOIN langsung=48000 (berlipat), v_tagihan_pesanan=24000 (benar)`;
    });

    // --- ATURAN BISNIS TAMBAHAN (6) ---
    await runNegative(client, 'EXT-01', 'Status Diambil sebelum lunas ditolak trigger (23514)', '23514', async () => {
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES (3, 'Selesai')`);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES (3, 'Diambil')`);
    });

    await runNegative(client, 'EXT-02', 'Setrika Saja tidak boleh masuk Dicuci (23514)', '23514', async () => {
      const { rows: [p] } = await client.query(
        `INSERT INTO pesanan (id_pelanggan, kode_pesanan) VALUES (1, 'ORD-EXT-SETRIKA') RETURNING id_pesanan`
      );
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
         VALUES ($1, 3, 'kiloan', 'kg', 2, 6000)`,
        [p.id_pesanan]
      );
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Diterima')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Dicuci')`, [p.id_pesanan]);
    });

    await runPositiveTx(client, 'EXT-03', 'Setrika Saja langsung Diterima -> Disetrika -> Selesai berhasil', async () => {
      const { rows: [p] } = await client.query(
        `INSERT INTO pesanan (id_pelanggan, kode_pesanan) VALUES (1, 'ORD-EXT-SETRIKA-OK') RETURNING id_pesanan`
      );
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
         VALUES ($1, 3, 'kiloan', 'kg', 2, 6000)`,
        [p.id_pesanan]
      );
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Diterima')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Disetrika')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Selesai')`, [p.id_pesanan]);
      return 'Alur Setrika Saja tervalidasi';
    });

    await runNegative(client, 'EXT-04', 'Cuci Kering tidak boleh masuk Disetrika (23514)', '23514', async () => {
      const { rows: [p] } = await client.query(
        `INSERT INTO pesanan (id_pelanggan, kode_pesanan) VALUES (1, 'ORD-EXT-CK') RETURNING id_pesanan`
      );
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
         VALUES ($1, 1, 'kiloan', 'kg', 3, 5000)`,
        [p.id_pesanan]
      );
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Diterima')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Dicuci')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Dikeringkan')`, [p.id_pesanan]);
      await client.query(`INSERT INTO riwayat_status (id_pesanan, status) VALUES ($1, 'Disetrika')`, [p.id_pesanan]);
    });

    await runNegative(client, 'EXT-05', 'Layanan satuan dengan jumlah desimal ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_layanan, jenis_layanan, satuan, berat_kg, harga_per_kg)
         VALUES (1, 5, 'satuan', 'pcs', 1.5, 25000)`
      );
    });

    await runNegative(client, 'EXT-06', 'Role pengguna tidak dikenal ditolak (23514)', '23514', async () => {
      await client.query(
        `INSERT INTO pengguna (username, nama_lengkap, password_hash, role)
         VALUES ('tamu', 'Tamu', 'hash', 'superadmin')`
      );
    });

    // --- PERMINTAAN PELANGGAN (6) ---
    const kirimPermintaan = (telepon = '081277776666', layanan = 2, jumlah = 3) =>
      client.query(
        `INSERT INTO permintaan_pesanan (nama, no_telepon, id_layanan, perkiraan_jumlah)
         VALUES ('Uji Permintaan', $1, $2, $3) RETURNING id_permintaan`,
        [telepon, layanan, jumlah]
      );

    await runPositiveTx(client, 'PM-01', 'Permintaan valid tersimpan', async () => {
      const r = await kirimPermintaan();
      return `Tersimpan id_permintaan=${r.rows[0].id_permintaan}`;
    });
    await runNegative(client, 'PM-02', 'Telepon permintaan salah format (23514)', '23514', () =>
      kirimPermintaan('abc')
    );
    await runNegative(client, 'PM-03', 'Layanan satuan berjumlah desimal (23514)', '23514', () =>
      kirimPermintaan('081277776666', 5, 1.5)
    );
    await runNegative(client, 'PM-04', 'Permintaan Baru keempat per nomor (23514)', '23514', async () => {
      for (let i = 0; i < 4; i++) await kirimPermintaan('081277770004');
    });
    await runNegative(client, 'PM-05', 'Diproses tanpa pesanan (23514)', '23514', async () => {
      const r = await kirimPermintaan();
      await client.query(`UPDATE permintaan_pesanan SET status = 'Diproses' WHERE id_permintaan = $1`, [
        r.rows[0].id_permintaan,
      ]);
    });
    await runNegative(client, 'PM-06', 'Permintaan Ditolak tidak dapat diubah (23514)', '23514', async () => {
      const r = await kirimPermintaan();
      const id = [r.rows[0].id_permintaan];
      await client.query(`UPDATE permintaan_pesanan SET status = 'Ditolak' WHERE id_permintaan = $1`, id);
      await client.query(`UPDATE permintaan_pesanan SET status = 'Baru' WHERE id_permintaan = $1`, id);
    });

    console.log('\n=== HASIL PENGUJIAN DATABASE ===');
    for (const r of results) {
      console.log(`[${r.status}] ${r.id.padEnd(6)} | ${r.sqlstate.padEnd(6)} | ${r.skenario} -> ${r.pesan}`);
    }
    const passed = results.filter((r) => r.status === 'PASS').length;
    console.log(`\nTotal: ${passed}/${results.length} skenario lulus.`);
    if (passed !== results.length) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Kesalahan eksekusi uji:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
