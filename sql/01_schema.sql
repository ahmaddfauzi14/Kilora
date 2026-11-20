-- Skema Database Sistem Manajemen Laundry Kiloan & Satuan (Kelompok 8)
-- Jalankan pada PostgreSQL 16+ (kompatibel penuh di PostgreSQL 18)

SET timezone = 'Asia/Makassar';

DROP VIEW IF EXISTS v_status_terakhir;
DROP VIEW IF EXISTS v_tagihan_pesanan;
DROP TRIGGER IF EXISTS trg_cek_urutan_status ON riwayat_status;
DROP TRIGGER IF EXISTS trg_cek_pembayaran ON pembayaran;
DROP FUNCTION IF EXISTS fn_cek_urutan_status();
DROP FUNCTION IF EXISTS fn_alur_status_pesanan(INTEGER);
DROP FUNCTION IF EXISTS fn_cek_pembayaran();
DROP TABLE IF EXISTS permintaan_pesanan CASCADE;
DROP TABLE IF EXISTS riwayat_status CASCADE;
DROP TABLE IF EXISTS pembayaran CASCADE;
DROP TABLE IF EXISTS detail_pesanan CASCADE;
DROP TABLE IF EXISTS pesanan CASCADE;
DROP SEQUENCE IF EXISTS seq_kode_pesanan;
DROP TABLE IF EXISTS layanan CASCADE;
DROP TABLE IF EXISTS pelanggan CASCADE;
DROP TABLE IF EXISTS pengguna CASCADE;

CREATE TABLE pengguna (
  id_pengguna SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(100) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'petugas',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT ck_pengguna_username CHECK (username ~ '^[a-zA-Z0-9_.-]{3,50}$'),
  CONSTRAINT ck_pengguna_nama CHECK (length(trim(nama_lengkap)) > 0),
  CONSTRAINT ck_pengguna_role CHECK (role IN ('admin', 'petugas'))
);

CREATE TABLE pelanggan (
  id_pelanggan SERIAL PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  no_telepon VARCHAR(20) NOT NULL UNIQUE,
  alamat TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT ck_pelanggan_nama CHECK (length(trim(nama)) > 0),
  CONSTRAINT ck_pelanggan_telepon CHECK (no_telepon ~ '^[0-9+]{8,20}$')
);

CREATE TABLE layanan (
  id_layanan SERIAL PRIMARY KEY,
  nama_layanan VARCHAR(100) NOT NULL UNIQUE,
  jenis_layanan VARCHAR(20) NOT NULL DEFAULT 'kiloan',
  satuan VARCHAR(20) NOT NULL DEFAULT 'kg',
  harga_per_kg NUMERIC(12,2) NOT NULL,
  estimasi_hari INTEGER NOT NULL DEFAULT 2,
  perlu_cuci BOOLEAN NOT NULL DEFAULT TRUE,
  perlu_kering BOOLEAN NOT NULL DEFAULT TRUE,
  perlu_setrika BOOLEAN NOT NULL DEFAULT TRUE,
  deskripsi TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT ck_layanan_jenis CHECK (jenis_layanan IN ('kiloan', 'satuan')),
  CONSTRAINT ck_layanan_satuan CHECK (
    (jenis_layanan = 'kiloan' AND satuan = 'kg')
    OR (jenis_layanan = 'satuan' AND satuan IN ('pcs', 'stel', 'pasang', 'buah'))
  ),
  CONSTRAINT ck_layanan_harga CHECK (harga_per_kg >= 0),
  CONSTRAINT ck_layanan_estimasi CHECK (estimasi_hari > 0),
  CONSTRAINT ck_layanan_proses CHECK (perlu_cuci OR perlu_kering OR perlu_setrika)
);

CREATE SEQUENCE seq_kode_pesanan;

CREATE TABLE pesanan (
  id_pesanan SERIAL PRIMARY KEY,
  id_pelanggan INTEGER NOT NULL REFERENCES pelanggan(id_pelanggan)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  dicatat_oleh INTEGER REFERENCES pengguna(id_pengguna)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  kode_pesanan VARCHAR(30) NOT NULL UNIQUE
    DEFAULT ('ORD-' || to_char(now(), 'YYMMDD') || '-'
             || lpad(nextval('seq_kode_pesanan')::text, 4, '0')),
  tanggal_masuk TIMESTAMP NOT NULL DEFAULT now(),
  estimasi_selesai TIMESTAMP,
  catatan TEXT,
  CONSTRAINT ck_pesanan_estimasi
    CHECK (estimasi_selesai IS NULL OR estimasi_selesai >= tanggal_masuk)
);

CREATE TABLE detail_pesanan (
  id_detail SERIAL PRIMARY KEY,
  id_pesanan INTEGER NOT NULL REFERENCES pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE CASCADE,
  id_layanan INTEGER NOT NULL REFERENCES layanan(id_layanan)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  jenis_layanan VARCHAR(20) NOT NULL DEFAULT 'kiloan',
  satuan VARCHAR(20) NOT NULL DEFAULT 'kg',
  berat_kg NUMERIC(8,2) NOT NULL,
  harga_per_kg NUMERIC(12,2) NOT NULL,  -- snapshot harga saat transaksi
  subtotal NUMERIC(14,2) GENERATED ALWAYS AS (berat_kg * harga_per_kg) STORED,
  CONSTRAINT ck_detail_jenis CHECK (jenis_layanan IN ('kiloan', 'satuan')),
  CONSTRAINT ck_detail_satuan CHECK (
    (jenis_layanan = 'kiloan' AND satuan = 'kg')
    OR (jenis_layanan = 'satuan' AND satuan IN ('pcs', 'stel', 'pasang', 'buah'))
  ),
  CONSTRAINT ck_detail_berat CHECK (berat_kg > 0),
  CONSTRAINT ck_detail_jumlah_satuan CHECK (
    jenis_layanan = 'kiloan' OR (berat_kg >= 1 AND berat_kg = trunc(berat_kg))
  ),
  CONSTRAINT ck_detail_harga CHECK (harga_per_kg >= 0)
);

CREATE TABLE pembayaran (
  id_pembayaran SERIAL PRIMARY KEY,
  id_pesanan INTEGER NOT NULL REFERENCES pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  dicatat_oleh INTEGER REFERENCES pengguna(id_pengguna)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  tanggal_bayar TIMESTAMP NOT NULL DEFAULT now(),
  jumlah_bayar NUMERIC(12,2) NOT NULL,
  metode VARCHAR(30) NOT NULL DEFAULT 'Tunai',
  CONSTRAINT ck_bayar_jumlah CHECK (jumlah_bayar > 0),
  CONSTRAINT ck_bayar_metode CHECK (metode IN ('Tunai','Transfer','QRIS'))
);

CREATE TABLE riwayat_status (
  id_riwayat SERIAL PRIMARY KEY,
  id_pesanan INTEGER NOT NULL REFERENCES pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE CASCADE,
  dicatat_oleh INTEGER REFERENCES pengguna(id_pengguna)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  status VARCHAR(30) NOT NULL,
  waktu_perubahan TIMESTAMP NOT NULL DEFAULT now(),
  catatan TEXT,
  CONSTRAINT ck_status_nilai CHECK (status IN
    ('Diterima','Dicuci','Dikeringkan','Disetrika','Selesai','Diambil'))
);

CREATE INDEX idx_pesanan_pelanggan ON pesanan(id_pelanggan);
CREATE INDEX idx_pesanan_tanggal ON pesanan(tanggal_masuk);
CREATE INDEX idx_pesanan_pencatat ON pesanan(dicatat_oleh);
CREATE INDEX idx_detail_pesanan ON detail_pesanan(id_pesanan);
CREATE INDEX idx_detail_layanan ON detail_pesanan(id_layanan);
CREATE INDEX idx_bayar_pesanan ON pembayaran(id_pesanan);
CREATE INDEX idx_bayar_tanggal ON pembayaran(tanggal_bayar);
CREATE INDEX idx_bayar_pencatat ON pembayaran(dicatat_oleh);
CREATE INDEX idx_riwayat_pesanan ON riwayat_status(id_pesanan, waktu_perubahan DESC);

-- Trigger 1: pembayaran tidak boleh melebihi total tagihan (BR-10)
CREATE OR REPLACE FUNCTION fn_cek_pembayaran() RETURNS trigger AS $$
DECLARE
  v_tagihan NUMERIC;
  v_dibayar NUMERIC;
BEGIN
  PERFORM 1 FROM pesanan WHERE id_pesanan = NEW.id_pesanan FOR UPDATE;
  IF NOT FOUND THEN RETURN NEW; END IF;

  SELECT COALESCE(SUM(subtotal), 0) INTO v_tagihan
    FROM detail_pesanan WHERE id_pesanan = NEW.id_pesanan;
  SELECT COALESCE(SUM(jumlah_bayar), 0) INTO v_dibayar
    FROM pembayaran WHERE id_pesanan = NEW.id_pesanan;

  IF v_tagihan = 0 THEN
    RAISE EXCEPTION 'Pesanan % belum memiliki detail layanan', NEW.id_pesanan
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_dibayar + NEW.jumlah_bayar > v_tagihan THEN
    RAISE EXCEPTION 'Pembayaran melebihi tagihan (tagihan=%, sudah dibayar=%, input=%)',
      v_tagihan, v_dibayar, NEW.jumlah_bayar USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cek_pembayaran BEFORE INSERT ON pembayaran
  FOR EACH ROW EXECUTE FUNCTION fn_cek_pembayaran();

-- Fungsi bantu: alur status dinamis sesuai layanan pada pesanan
CREATE OR REPLACE FUNCTION fn_alur_status_pesanan(p_id_pesanan INTEGER) RETURNS TEXT[] AS $$
DECLARE
  v_jumlah INTEGER := 0;
  v_cuci BOOLEAN := FALSE;
  v_kering BOOLEAN := FALSE;
  v_setrika BOOLEAN := FALSE;
  v_alur TEXT[] := ARRAY['Diterima'];
BEGIN
  SELECT
    COUNT(*),
    COALESCE(BOOL_OR(l.perlu_cuci), FALSE),
    COALESCE(BOOL_OR(l.perlu_kering), FALSE),
    COALESCE(BOOL_OR(l.perlu_setrika), FALSE)
  INTO v_jumlah, v_cuci, v_kering, v_setrika
  FROM detail_pesanan dp
  JOIN layanan l ON l.id_layanan = dp.id_layanan
  WHERE dp.id_pesanan = p_id_pesanan;

  IF v_jumlah = 0 OR (NOT v_cuci AND NOT v_kering AND NOT v_setrika) THEN
    RETURN ARRAY['Diterima','Dicuci','Dikeringkan','Disetrika','Selesai','Diambil'];
  END IF;

  IF v_cuci THEN v_alur := array_append(v_alur, 'Dicuci'); END IF;
  IF v_kering THEN v_alur := array_append(v_alur, 'Dikeringkan'); END IF;
  IF v_setrika THEN v_alur := array_append(v_alur, 'Disetrika'); END IF;
  v_alur := v_alur || ARRAY['Selesai', 'Diambil'];
  RETURN v_alur;
END $$ LANGUAGE plpgsql STABLE;

-- Trigger 2: urutan status sesuai logika layanan + wajib lunas sebelum Diambil
CREATE OR REPLACE FUNCTION fn_cek_urutan_status() RETURNS trigger AS $$
DECLARE
  v_alur TEXT[];
  v_terakhir VARCHAR(30);
  v_idx_terakhir INTEGER;
  v_idx_baru INTEGER;
  v_tagihan NUMERIC;
  v_dibayar NUMERIC;
BEGIN
  PERFORM 1 FROM pesanan WHERE id_pesanan = NEW.id_pesanan FOR UPDATE;
  IF NOT FOUND THEN RETURN NEW; END IF;

  SELECT status INTO v_terakhir FROM riwayat_status
    WHERE id_pesanan = NEW.id_pesanan
    ORDER BY waktu_perubahan DESC, id_riwayat DESC LIMIT 1;

  IF v_terakhir IS NULL THEN
    IF NEW.status <> 'Diterima' THEN
      RAISE EXCEPTION 'Status pertama harus Diterima, bukan %', NEW.status
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF v_terakhir = 'Diambil' THEN
    RAISE EXCEPTION 'Pesanan sudah diambil, status tidak dapat diubah lagi'
      USING ERRCODE = 'check_violation';
  END IF;

  v_alur := fn_alur_status_pesanan(NEW.id_pesanan);
  v_idx_terakhir := array_position(v_alur, v_terakhir);
  v_idx_baru := array_position(v_alur, NEW.status);

  IF v_idx_baru IS NULL OR v_idx_terakhir IS NULL OR v_idx_baru <> v_idx_terakhir + 1 THEN
    RAISE EXCEPTION 'Transisi status % -> % tidak diperbolehkan (tahap berikutnya seharusnya: %)',
      v_terakhir, NEW.status, COALESCE(v_alur[v_idx_terakhir + 1], '-')
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status = 'Diambil' THEN
    SELECT COALESCE(SUM(subtotal), 0) INTO v_tagihan
      FROM detail_pesanan WHERE id_pesanan = NEW.id_pesanan;
    SELECT COALESCE(SUM(jumlah_bayar), 0) INTO v_dibayar
      FROM pembayaran WHERE id_pesanan = NEW.id_pesanan;
    IF v_tagihan = 0 OR v_dibayar < v_tagihan THEN
      RAISE EXCEPTION 'Pesanan belum lunas (tagihan=%, dibayar=%), harus dilunasi sebelum status Diambil',
        v_tagihan, v_dibayar USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cek_urutan_status BEFORE INSERT ON riwayat_status
  FOR EACH ROW EXECUTE FUNCTION fn_cek_urutan_status();

-- View tagihan & status terakhir (agregasi dipisah agar tidak berlipat)
CREATE OR REPLACE VIEW v_tagihan_pesanan AS
WITH tagihan AS (
  SELECT
    id_pesanan,
    SUM(subtotal) AS total_tagihan,
    SUM(CASE WHEN jenis_layanan = 'kiloan' THEN berat_kg ELSE 0 END) AS total_berat,
    SUM(CASE WHEN jenis_layanan = 'satuan' THEN berat_kg ELSE 0 END) AS total_satuan
  FROM detail_pesanan
  GROUP BY id_pesanan
), bayar AS (
  SELECT id_pesanan, SUM(jumlah_bayar) AS total_bayar
  FROM pembayaran
  GROUP BY id_pesanan
)
SELECT
  p.id_pesanan,
  p.kode_pesanan,
  p.id_pelanggan,
  COALESCE(t.total_berat, 0) AS total_berat,
  COALESCE(t.total_satuan, 0) AS total_satuan,
  COALESCE(t.total_tagihan, 0) AS total_tagihan,
  COALESCE(b.total_bayar, 0) AS total_bayar,
  COALESCE(t.total_tagihan, 0) - COALESCE(b.total_bayar, 0) AS sisa_tagihan,
  CASE
    WHEN COALESCE(b.total_bayar, 0) = 0 THEN 'Belum Bayar'
    WHEN COALESCE(b.total_bayar, 0) < COALESCE(t.total_tagihan, 0) THEN 'Belum Lunas'
    ELSE 'Lunas'
  END AS status_pembayaran
FROM pesanan p
LEFT JOIN tagihan t ON t.id_pesanan = p.id_pesanan
LEFT JOIN bayar b ON b.id_pesanan = p.id_pesanan;

CREATE OR REPLACE VIEW v_status_terakhir AS
SELECT DISTINCT ON (r.id_pesanan)
  r.id_pesanan,
  r.status AS status_pengerjaan,
  r.waktu_perubahan,
  fn_alur_status_pesanan(r.id_pesanan) AS alur_status,
  (fn_alur_status_pesanan(r.id_pesanan))[
    array_position(fn_alur_status_pesanan(r.id_pesanan), r.status) + 1
  ] AS status_berikutnya
FROM riwayat_status r
ORDER BY r.id_pesanan, r.waktu_perubahan DESC, r.id_riwayat DESC;
