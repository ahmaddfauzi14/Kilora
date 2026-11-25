'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/components/AuthProvider';
import { CleanGlassBackdrop } from '@/components/CleanGlassBackdrop';
import { useFormAria } from '@/lib/useFormAria';
import { useToast } from '@/components/Toast';
import { ThemeToggleButton } from '@/components/ThemeProvider';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const toast = useToast();
  const formRef = useRef(null);
  const { validateBeforeSubmit } = useFormAria(formRef);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validateBeforeSubmit()) return;

    setSubmitting(true);
    try {
      const data = await apiClient.post('/api/auth/login', {
        username: username.trim(),
        password,
      });
      setUser(data.user);
      toast.success(`Selamat datang, ${data.user.nama_lengkap}`);
      router.replace('/dashboard');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <CleanGlassBackdrop />
      <div className="relative z-10 mb-4 flex w-full max-w-md items-center justify-between gap-2">
        <LiquidButton asChild size="sm" variant="default" className="text-xs font-semibold">
          <Link href="/">← Kembali ke Beranda</Link>
        </LiquidButton>
        <ThemeToggleButton size="sm" className="text-xs font-semibold" />
      </div>

      <section className="glass-panel relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Image
            src="/kilora-icon.png"
            alt="Logo Kilora Laundry"
            width={44}
            height={44}
            priority
            className="h-11 w-11 shrink-0 rounded-xl object-contain drop-shadow-[0_4px_10px_rgba(35,93,223,0.3)]"
          />
          <div>
            <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">Masuk ke Kilora Laundry</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">Untuk petugas dan admin</p>
          </div>
        </div>

        {apiError ? (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/50 bg-red-100/80 px-3.5 py-2.5 text-sm font-medium text-red-800 dark:border-red-400/40 dark:bg-red-950/60 dark:text-red-200"
          >
            {apiError}
          </div>
        ) : null}

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div className="flex flex-col">
            <label htmlFor="login-username" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Username <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              data-error="login-username-err"
              className="field-input glass-input mt-1.5 rounded-xl border border-slate-900/15 px-3.5 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
            <span id="login-username-err" className="field-error">
              Username wajib diisi.
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Kata Sandi <span aria-hidden="true" className="text-red-500 dark:text-red-400">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="tombol tombol-aksen px-2.5 py-1 text-xs font-semibold"
              >
                {showPassword ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              enterKeyHint="done"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              data-error="login-password-err"
              className="field-input glass-input mt-1.5 rounded-xl border border-slate-900/15 px-3.5 py-2 text-slate-900 dark:border-white/20 dark:text-slate-100"
            />
            <span id="login-password-err" className="field-error">
              Kata sandi wajib diisi.
            </span>
          </div>

          <LiquidButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="min-h-12 w-full font-bold"
          >
            {submitting ? 'Memeriksa...' : 'Masuk'}
          </LiquidButton>
        </form>

        <details className="mt-5 text-xs text-slate-600 dark:text-slate-300">
          <summary className="cursor-pointer font-medium">Akun demo</summary>
          <p className="mt-2">
            Admin: <code className="font-mono font-semibold">admin</code> /{' '}
            <code className="font-mono font-semibold">admin123</code>
          </p>
          <p className="mt-0.5">
            Petugas: <code className="font-mono font-semibold">petugas</code> /{' '}
            <code className="font-mono font-semibold">petugas123</code>
          </p>
        </details>
      </section>
    </div>
  );
}
