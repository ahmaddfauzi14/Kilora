import { query } from '@/lib/db';
import { hashPassword, signSessionToken, verifyPassword } from '@/lib/auth';
import { httpError } from '@/lib/http';
import { validateLoginInput, validatePenggunaInput } from '@/lib/validators';

export async function loginPengguna(body) {
  const { username, password } = validateLoginInput(body);
  const { rows } = await query(
    `SELECT id_pengguna, username, nama_lengkap, password_hash, role, is_active
     FROM pengguna
     WHERE username = $1`,
    [username]
  );

  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw httpError(401, 'Username atau kata sandi salah');
  }
  if (!user.is_active) {
    throw httpError(403, 'Akun Anda sedang dinonaktifkan oleh Admin');
  }

  const safeUser = {
    id_pengguna: user.id_pengguna,
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    role: user.role,
  };
  const token = signSessionToken(safeUser);
  return { user: safeUser, token };
}

export async function daftarPengguna() {
  const { rows } = await query(
    `SELECT id_pengguna, username, nama_lengkap, role, is_active, created_at
     FROM pengguna
     ORDER BY id_pengguna ASC`
  );
  return rows;
}

export async function buatPengguna(body) {
  const { username, nama_lengkap, password, role } = validatePenggunaInput(body);
  const password_hash = hashPassword(password);

  const { rows } = await query(
    `INSERT INTO pengguna (username, nama_lengkap, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id_pengguna, username, nama_lengkap, role, is_active, created_at`,
    [username, nama_lengkap, password_hash, role]
  );
  return rows[0];
}

export async function ubahStatusPengguna(id_pengguna, is_active, currentUserId) {
  if (typeof is_active !== 'boolean') {
    throw httpError(400, 'Field is_active harus berupa boolean');
  }
  if (id_pengguna === currentUserId && !is_active) {
    throw httpError(422, 'Tidak dapat menonaktifkan akun yang sedang login');
  }
  const { rows } = await query(
    `UPDATE pengguna
     SET is_active = $2
     WHERE id_pengguna = $1
     RETURNING id_pengguna, username, nama_lengkap, role, is_active, created_at`,
    [id_pengguna, is_active]
  );
  if (rows.length === 0) {
    throw httpError(404, 'Pengguna tidak ditemukan');
  }
  return rows[0];
}
