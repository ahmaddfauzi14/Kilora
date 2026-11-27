-- Permintaan laundry dari pelanggan (beranda publik).
-- Aman dijalankan ulang; hanya menambah, tidak mengubah data yang sudah ada.

CREATE TABLE IF NOT EXISTS permintaan_pesanan (
  id_permintaan SERIAL PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  no_telepon VARCHAR(20) NOT NULL,
  id_layanan INTEGER NOT NULL REFERENCES layanan(id_layanan)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  perkiraan_jumlah NUMERIC(8,2),
  catatan TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Baru',
  id_pesanan INTEGER UNIQUE REFERENCES pesanan(id_pesanan)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  diproses_oleh INTEGER REFERENCES pengguna(id_pengguna)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT ck_permintaan_nama CHECK (length(trim(nama)) > 0),
  CONSTRAINT ck_permintaan_telepon CHECK (no_telepon ~ '^[0-9+]{8,20}$'),
  CONSTRAINT ck_permintaan_jumlah CHECK (perkiraan_jumlah IS NULL OR perkiraan_jumlah > 0),
  CONSTRAINT ck_permintaan_status CHECK (status IN ('Baru','Diproses','Ditolak')),
  -- id_pesanan terisi jika dan hanya jika sudah Diproses
  CONSTRAINT ck_permintaan_pesanan CHECK ((status = 'Diproses') = (id_pesanan IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_permintaan_status ON permintaan_pesanan(status, created_at);
CREATE INDEX IF NOT EXISTS idx_permintaan_telepon ON permintaan_pesanan(no_telepon);

CREATE OR REPLACE FUNCTION fn_cek_permintaan() RETURNS trigger AS $$
DECLARE
  v_jenis VARCHAR(20);
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status <> 'Baru' THEN
      RAISE EXCEPTION 'Permintaan sudah %, tidak dapat diubah lagi', lower(OLD.status)
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status <> 'Baru' THEN
    RAISE EXCEPTION 'Permintaan baru harus berstatus Baru' USING ERRCODE = 'check_violation';
  END IF;

  SELECT jenis_layanan INTO v_jenis FROM layanan WHERE id_layanan = NEW.id_layanan;
  IF v_jenis = 'satuan' AND NEW.perkiraan_jumlah IS NOT NULL
     AND NEW.perkiraan_jumlah <> trunc(NEW.perkiraan_jumlah) THEN
    RAISE EXCEPTION 'Jumlah layanan satuan harus bilangan bulat' USING ERRCODE = 'check_violation';
  END IF;

  -- Kunci per nomor telepon agar dua kiriman serentak tidak melewati batas
  PERFORM pg_advisory_xact_lock(hashtext(NEW.no_telepon));
  IF (SELECT COUNT(*) FROM permintaan_pesanan
      WHERE no_telepon = NEW.no_telepon AND status = 'Baru') >= 3 THEN
    RAISE EXCEPTION 'Nomor ini sudah punya 3 permintaan yang belum diproses'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cek_permintaan ON permintaan_pesanan;
CREATE TRIGGER trg_cek_permintaan BEFORE INSERT OR UPDATE ON permintaan_pesanan
  FOR EACH ROW EXECUTE FUNCTION fn_cek_permintaan();
