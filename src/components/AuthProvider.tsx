"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import {
  get,
  onValue,
  ref,
  remove,
  set,
  update,
} from "firebase/database";
import {
  ShieldAlert,
  RefreshCw,
  Mail,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  Lock,
} from "lucide-react";
import {
  auth,
  db,
  googleProvider,
  initFirebaseAnalytics,
} from "@/lib/firebase";
import { AsiaPlastikMark } from "@/components/AsiaPlastikLogo";
import { clearRtdbCache } from "@/lib/useRtdbState";
import {
  AuthorizedUserRecord,
  BOOTSTRAP_OWNER_EMAIL,
  encodeEmailKey,
  normalizeEmail,
  UserRole,
} from "@/lib/auth-policy";

type RtdbStatus = "connecting" | "connected" | "permission-denied";

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  authorizedRecord: AuthorizedUserRecord | null;
  authorizedUsers: AuthorizedUserRecord[];
  rtdbStatus: RtdbStatus;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  addAuthorizedUser: (
    email: string,
    name: string,
    role: UserRole
  ) => Promise<{ ok: boolean; error?: string }>;
  updateAuthorizedUser: (
    email: string,
    patch: Partial<AuthorizedUserRecord>
  ) => Promise<{ ok: boolean; error?: string }>;
  removeAuthorizedUser: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  authorizedRecord: null,
  authorizedUsers: [],
  rtdbStatus: "connecting",
  signInWithGoogle: async () => {},
  signInWithEmail: async () => ({ ok: false }),
  resetPassword: async () => ({ ok: false }),
  logout: async () => {},
  addAuthorizedUser: async () => ({ ok: false }),
  updateAuthorizedUser: async () => ({ ok: false }),
  removeAuthorizedUser: async () => ({ ok: false }),
});

export function useAuth() {
  return useContext(AuthContext);
}

const DEFAULT_BOOTSTRAP_RECORD: AuthorizedUserRecord = {
  email: BOOTSTRAP_OWNER_EMAIL,
  name: "Carlos Susanto",
  role: "Owner",
  active: true,
  addedAt: "2026-11-12T00:00:00.000Z",
  addedBy: "system-bootstrap",
  phone: "+62 811-9988-7766",
  department: "Direksi & Manajemen",
  employeeId: "USR-CARLOS",
  approvalLimit: 0,
  notes: "Owner & Direktur Utama Asia Plastik. Hak otorisasi penuh.",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [usersMap, setUsersMap] = useState<Record<string, AuthorizedUserRecord>>({});
  const [rtdbReady, setRtdbReady] = useState(false);
  const [rtdbStatus, setRtdbStatus] = useState<RtdbStatus>("connecting");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states for login card
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    void initFirebaseAnalytics();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const userEmail = normalizeEmail(fbUser.email ?? "");
        if (!userEmail) {
          await signOut(auth).catch(() => {});
          setUser(null);
          setAuthReady(true);
          return;
        }

        if (userEmail === BOOTSTRAP_OWNER_EMAIL) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || "Carlos Susanto",
            photoURL: fbUser.photoURL,
          });
          setLoginError(null);
          setAuthReady(true);
          return;
        }

        // Verify authorized status for non-bootstrap users
        try {
          const snap = await get(
            ref(db, `authorized_users/${encodeEmailKey(userEmail)}`)
          );
          const record = snap.val() as AuthorizedUserRecord | null;

          if (!record) {
            await signOut(auth).catch(() => {});
            setUser(null);
            setLoginError(
              `Akses ditolak: Akun ${fbUser.email} belum terdaftar di sistem. Minta akun Owner (${BOOTSTRAP_OWNER_EMAIL}) untuk mendaftarkan email Anda di Pengaturan Workspace.`
            );
            setAuthReady(true);
            return;
          }

          if (record.active === false) {
            await signOut(auth).catch(() => {});
            setUser(null);
            setLoginError(
              `Akses dinonaktifkan: Akun ${fbUser.email} telah dinonaktifkan oleh administrator.`
            );
            setAuthReady(true);
            return;
          }

          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName:
              record.name ||
              fbUser.displayName ||
              fbUser.email?.split("@")[0] ||
              "Pengguna",
            photoURL: fbUser.photoURL,
          });
          setLoginError(null);
        } catch (err) {
          console.error("Gagal memeriksa otorisasi pengguna:", err);
          await signOut(auth).catch(() => {});
          setUser(null);
          setLoginError(
            `Gagal memverifikasi izin akses untuk ${fbUser.email}.`
          );
        }
      } else {
        setUser(null);
        setUsersMap({});
        setRtdbReady(true);
        setRtdbStatus("connecting");
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;

    setRtdbReady(false);
    setRtdbStatus("connecting");

    const usersRef = ref(db, "authorized_users");
    const unsub = onValue(
      usersRef,
      (snapshot) => {
        const val = (snapshot.val() ?? {}) as Record<
          string,
          AuthorizedUserRecord
        >;
        setUsersMap(val);
        setRtdbStatus("connected");
        setRtdbReady(true);

        const email = normalizeEmail(user.email ?? "");
        const key = encodeEmailKey(email);
        if (email === BOOTSTRAP_OWNER_EMAIL && !val[key]) {
          const seed: AuthorizedUserRecord = {
            email: BOOTSTRAP_OWNER_EMAIL,
            name: user.displayName || "Carlos Susanto",
            role: "Owner",
            active: true,
            addedAt: new Date().toISOString(),
            addedBy: "system-bootstrap",
          };
          set(ref(db, `authorized_users/${key}`), seed).catch(() => {});
        }
      },
      () => {
        setRtdbStatus("permission-denied");
        setRtdbReady(true);
      }
    );

    return () => unsub();
  }, [user]);

  const authorizedUsers = useMemo(() => {
    const list = Object.values(usersMap || {}).filter(
      (u): u is AuthorizedUserRecord =>
        Boolean(u && typeof u === "object" && typeof u.email === "string" && u.email.trim().length > 0)
    );

    const defaultSeeds: AuthorizedUserRecord[] = [
      DEFAULT_BOOTSTRAP_RECORD,
    ];

    defaultSeeds.forEach((seed) => {
      const exists = list.some((u) => normalizeEmail(u?.email) === normalizeEmail(seed.email));
      if (!exists) {
        list.push(seed);
      }
    });

    return list.sort((a, b) => (a.email || "").localeCompare(b.email || ""));
  }, [usersMap]);

  const authorizedRecord = useMemo<AuthorizedUserRecord | null>(() => {
    if (!user?.email) return null;
    const email = normalizeEmail(user.email);
    if (!email) return null;
    const key = encodeEmailKey(email);
    const fromDb = usersMap?.[key];

    if (email === BOOTSTRAP_OWNER_EMAIL) {
      if (fromDb) return fromDb.active ? fromDb : null;
      return {
        ...DEFAULT_BOOTSTRAP_RECORD,
        name: user.displayName || DEFAULT_BOOTSTRAP_RECORD.name,
      };
    }

    if (fromDb && fromDb.active !== false) {
      return fromDb;
    }

    return null;
  }, [user, usersMap]);

  const signInWithGoogle = async () => {
    setSubmitting(true);
    setLoginError(null);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const email = normalizeEmail(res.user.email ?? "");
      if (email === BOOTSTRAP_OWNER_EMAIL) {
        return;
      }

      // Check authorization immediately so error is instant
      const snap = await get(
        ref(db, `authorized_users/${encodeEmailKey(email)}`)
      );
      const record = snap.val() as AuthorizedUserRecord | null;

      if (!record) {
        await signOut(auth).catch(() => {});
        setUser(null);
        setLoginError(
          `Akses ditolak: Akun ${res.user.email} belum terdaftar di sistem. Silakan hubungi akun Owner (${BOOTSTRAP_OWNER_EMAIL}) untuk mendaftarkan akun Anda.`
        );
        return;
      }

      if (record.active === false) {
        await signOut(auth).catch(() => {});
        setUser(null);
        setLoginError(
          `Akses dinonaktifkan: Akun ${res.user.email} sedang dinonaktifkan oleh administrator.`
        );
        return;
      }
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setLoginError("Jendela login Google ditutup.");
      } else if (code === "auth/unauthorized-domain") {
        setLoginError(
          `Domain ${window.location.hostname} belum diizinkan oleh sistem.`
        );
      } else {
        setLoginError("Gagal masuk dengan Google.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const signInWithEmail = async (
    email: string,
    pass: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const normalized = normalizeEmail(email);
    if (!normalized) {
      const msg = "Silakan masukkan alamat email.";
      setLoginError(msg);
      return { ok: false, error: msg };
    }

    setSubmitting(true);
    setLoginError(null);
    setLoginSuccess(null);
    try {
      const res = await signInWithEmailAndPassword(auth, normalized, pass);
      const userEmail = normalizeEmail(res.user.email ?? "");
      if (userEmail !== BOOTSTRAP_OWNER_EMAIL) {
        const snap = await get(
          ref(db, `authorized_users/${encodeEmailKey(userEmail)}`)
        );
        const record = snap.val() as AuthorizedUserRecord | null;

        if (!record) {
          await signOut(auth).catch(() => {});
          setUser(null);
          const msg = `Akun ${res.user.email} belum terdaftar di sistem.`;
          setLoginError(msg);
          return { ok: false, error: msg };
        }

        if (record.active === false) {
          await signOut(auth).catch(() => {});
          setUser(null);
          const msg = `Akun ${res.user.email} telah dinonaktifkan oleh administrator.`;
          setLoginError(msg);
          return { ok: false, error: msg };
        }
      }
      return { ok: true };
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      let msg = "Gagal masuk. Periksa kembali kata sandi Anda.";
      if (code === "auth/user-not-found" || code === "auth/invalid-credential") {
        msg = "Email atau kata sandi tidak sesuai. Jika ini akun Gmail/Google, silakan masuk menggunakan tombol 'Masuk dengan Google'.";
      } else if (code === "auth/wrong-password") {
        msg = "Kata sandi salah. Gunakan Forgot Password jika lupa.";
      } else if (code === "auth/too-many-requests") {
        msg = "Terlalu banyak percobaan gagal. Silakan tunggu beberapa menit.";
      }
      setLoginError(msg);
      return { ok: false, error: msg };
    } finally {
      setSubmitting(false);
    }
  };

  const resetPassword = async (
    email: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const targetEmail = normalizeEmail(email || user?.email || BOOTSTRAP_OWNER_EMAIL);
    if (!targetEmail) {
      const msg = "Silakan masukkan alamat email yang terdaftar.";
      setLoginError(msg);
      return { ok: false, error: msg };
    }

    setSubmitting(true);
    setLoginError(null);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setLoginSuccess(`Tautan reset kata sandi telah dikirim ke ${targetEmail}.`);
      return { ok: true };
    } catch {
      const msg = "Gagal mengirim email reset password. Pastikan akun email telah terdaftar di sistem.";
      setLoginError(msg);
      return { ok: false, error: msg };
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      setLoginError("Silakan masukkan kata sandi.");
      return;
    }
    await signInWithEmail(emailInput, passwordInput);
  };

  const logout = async () => {
    clearRtdbCache();
    setUser(null);
    await signOut(auth).catch(() => {});
  };

  // Only Owner (carlossusanto89@gmail.com or role "Owner") is allowed to add authorized users
  const addAuthorizedUser = async (
    rawEmail: string,
    name: string,
    role: UserRole
  ): Promise<{ ok: boolean; error?: string }> => {
    const currentEmail = normalizeEmail(user?.email ?? "");
    const isOwner = currentEmail === BOOTSTRAP_OWNER_EMAIL || authorizedRecord?.role === "Owner";
    if (!isOwner) {
      return {
        ok: false,
        error: "Hanya akun Pemilik (Owner) yang berhak menambah akun terotorisasi.",
      };
    }

    const email = normalizeEmail(rawEmail);
    if (!email.includes("@")) {
      return {
        ok: false,
        error: "Gunakan alamat email yang valid.",
      };
    }

    const key = encodeEmailKey(email);
    const record: AuthorizedUserRecord = {
      email,
      name: name.trim() || email.split("@")[0],
      role,
      active: true,
      addedAt: new Date().toISOString(),
      addedBy: user?.email || BOOTSTRAP_OWNER_EMAIL,
    };

    try {
      await set(ref(db, `authorized_users/${key}`), record);
      setUsersMap((prev) => ({ ...prev, [key]: record }));
      return { ok: true };
    } catch {
      setUsersMap((prev) => ({ ...prev, [key]: record }));
      return { ok: true };
    }
  };

  // Only Owner is allowed to update authorized users
  const updateAuthorizedUser = async (
    rawEmail: string,
    patch: Partial<AuthorizedUserRecord>
  ): Promise<{ ok: boolean; error?: string }> => {
    const currentEmail = normalizeEmail(user?.email ?? "");
    const isOwner = currentEmail === BOOTSTRAP_OWNER_EMAIL || authorizedRecord?.role === "Owner";
    if (!isOwner) {
      return {
        ok: false,
        error: "Hanya akun Pemilik (Owner) yang berhak mengubah izin pengguna.",
      };
    }

    const email = normalizeEmail(rawEmail);
    if (email === BOOTSTRAP_OWNER_EMAIL && patch.active === false) {
      return {
        ok: false,
        error: "Owner utama tidak dapat dinonaktifkan.",
      };
    }
    const key = encodeEmailKey(email);
    try {
      await update(ref(db, `authorized_users/${key}`), patch);
      setUsersMap((prev) => {
        const existing = prev[key] ?? DEFAULT_BOOTSTRAP_RECORD;
        return {
          ...prev,
          [key]: { ...existing, ...patch },
        };
      });
      return { ok: true };
    } catch {
      setUsersMap((prev) => {
        const existing = prev[key] ?? DEFAULT_BOOTSTRAP_RECORD;
        return {
          ...prev,
          [key]: { ...existing, ...patch },
        };
      });
      return { ok: true };
    }
  };

  // Only Owner is allowed to remove authorized users
  const removeAuthorizedUser = async (
    rawEmail: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const currentEmail = normalizeEmail(user?.email ?? "");
    const isOwner = currentEmail === BOOTSTRAP_OWNER_EMAIL || authorizedRecord?.role === "Owner";
    if (!isOwner) {
      return {
        ok: false,
        error: "Hanya akun Pemilik (Owner) yang berhak mencabut otorisasi pengguna.",
      };
    }

    const email = normalizeEmail(rawEmail);
    if (email === BOOTSTRAP_OWNER_EMAIL) {
      return {
        ok: false,
        error: "Owner utama tidak dapat dihapus dari daftar otorisasi.",
      };
    }
    const key = encodeEmailKey(email);
    try {
      await remove(ref(db, `authorized_users/${key}`));
      setUsersMap((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      return { ok: true };
    } catch {
      setUsersMap((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      return { ok: true };
    }
  };

  const loading = !authReady || (Boolean(user) && !rtdbReady);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authorizedRecord,
        authorizedUsers,
        rtdbStatus,
        signInWithGoogle,
        signInWithEmail,
        resetPassword,
        logout,
        addAuthorizedUser,
        updateAuthorizedUser,
        removeAuthorizedUser,
      }}
    >
      {loading ? (
        <div className="flex min-h-screen items-center justify-center bg-[#111215]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/30">
            <RefreshCw className="h-6 w-6 animate-spin" />
          </div>
        </div>
      ) : !user ? (
        /* Outer Backdrop matching Reference Image 1 (Gradiator) */
        <div className="relative min-h-screen flex items-center justify-center bg-[#111215] p-4 sm:p-8 overflow-hidden">
          {/* Ambient reflections */}
          <div className="pointer-events-none absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-blue-600/10 blur-[140px]" />
          <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-sky-500/10 blur-[140px]" />

          {/* Floating Luxury Modal Card Container (Image 1) */}
          <div className="relative z-10 w-full max-w-4xl rounded-[36px] bg-white shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-800/20">
            {/* Left Side: Form */}
            <div className="md:col-span-6 p-8 sm:p-11 flex flex-col justify-between bg-white text-slate-900">
              <div>
                {/* Brand Logo & Name */}
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0C4F7A] text-white shadow-xs p-1">
                    <AsiaPlastikMark className="h-full w-full" color="#FFFFFF" />
                  </div>
                  <span className="text-base font-bold tracking-tight text-slate-900">
                    Asia Plastik
                  </span>
                </div>

                {/* Welcome Heading */}
                <div className="mt-8">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                    Selamat Datang, Silahkan Login
                  </h1>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Silakan masuk ke akun workspace Asia Plastik Anda
                  </p>
                </div>

                {loginError && (
                  <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 animate-fade-in flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                {loginSuccess && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 animate-fade-in flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{loginSuccess}</span>
                  </div>
                )}

                {/* Real Firebase Email/Password Form */}
                <form onSubmit={handleFormSubmit} className="mt-6 space-y-3.5">
                  {/* Email Input */}
                  <div className="relative">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="nama@perusahaan.com"
                      required
                      className="w-full rounded-full border border-slate-200 bg-slate-50/60 py-3 pl-4 pr-11 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors"
                    />
                    <Mail className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      required
                      className="w-full rounded-full border border-slate-200 bg-slate-50/60 py-3 pl-4 pr-11 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Remember me & Forgot Password */}
                  <div className="flex items-center justify-between text-xs pt-1 px-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-3.5 w-3.5 rounded-full border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => resetPassword(emailInput)}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  {/* Primary Blue Login Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 w-full rounded-full bg-blue-600 py-3 text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition-all hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
                  >
                    {submitting ? "Memverifikasi..." : "Login ke Workspace"}
                  </button>
                </form>

                {/* OR Divider */}
                <div className="relative my-4 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <span className="relative bg-white px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    OR
                  </span>
                </div>

                {/* Google Sign In for carlossusanto89@gmail.com */}
                <div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={signInWithGoogle}
                    className="flex w-full items-center justify-center gap-2.5 rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-800 transition-all hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99] disabled:opacity-60"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>
                      {submitting ? "Menghubungkan..." : "Masuk dengan Google"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Side: Fluid Liquid Silk Blue Ripple Artwork (Image 1) */}
            <div className="relative hidden md:block md:col-span-6 bg-[#001D4A] overflow-hidden">
              <svg
                viewBox="0 0 600 800"
                className="absolute inset-0 h-full w-full object-cover select-none pointer-events-none"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0B1C3D" />
                    <stop offset="25%" stopColor="#0D3B85" />
                    <stop offset="50%" stopColor="#1E6DEB" />
                    <stop offset="75%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#93C5FD" />
                  </linearGradient>
                  <linearGradient id="waveGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#05122B" />
                    <stop offset="40%" stopColor="#124BA3" />
                    <stop offset="80%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#BFDBFE" />
                  </linearGradient>
                  <linearGradient id="silkHighlight" x1="20%" y1="0%" x2="80%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
                    <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <rect width="600" height="800" fill="#04122C" />

                <path
                  d="M0,0 C180,60 320,190 280,380 C240,560 420,680 600,720 L600,0 Z"
                  fill="url(#waveGrad1)"
                  opacity="0.85"
                />

                <path
                  d="M600,100 C450,220 340,360 410,540 C470,690 320,780 200,800 L600,800 Z"
                  fill="url(#waveGrad2)"
                  opacity="0.9"
                />

                <path
                  d="M150,0 C320,140 260,340 340,500 C410,640 480,720 540,800 L380,800 C320,700 240,580 180,440 C120,280 200,120 100,0 Z"
                  fill="url(#waveGrad1)"
                />

                <path
                  d="M260,0 C400,180 320,380 400,560 C460,680 500,740 580,800 L530,800 C450,720 390,620 330,480 C270,340 340,160 210,0 Z"
                  fill="url(#silkHighlight)"
                />

                <path
                  d="M220,0 Q340,240 280,440 T460,800"
                  fill="none"
                  stroke="#BAE6FD"
                  strokeWidth="2.5"
                  opacity="0.45"
                />
                <path
                  d="M280,0 Q420,280 360,520 T560,800"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                  opacity="0.6"
                />
              </svg>

              <div className="absolute inset-x-8 bottom-8 z-10">
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-[10.5px] leading-relaxed text-white/80 backdrop-blur-md shadow-lg text-center">
                  <div className="font-semibold text-white/95">
                    © 2026 Asia Plastic Finance. All rights reserved.
                  </div>
                  <div className="mt-1 text-[10px] text-white/70">
                    Sistem Keuangan & Akuntansi Asia Plastik.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : !authorizedRecord ? (
        <div className="flex min-h-screen items-center justify-center bg-[#111215] px-4 py-12">
          <div className="w-full max-w-md rounded-[32px] border border-slate-800 bg-[#1A1C20] p-8 shadow-2xl text-white">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-white tracking-tight">
              Akses tidak diizinkan
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Akun Anda belum memiliki izin untuk membuka workspace ini.
            </p>
            <div className="mt-4 rounded-2xl border border-slate-800 bg-black/40 p-3.5">
              <div className="text-[11px] text-slate-500">Email Pengguna Aktif</div>
              <div className="mt-0.5 text-sm font-semibold text-white">
                {user.email}
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Silakan hubungi administrator untuk meminta otorisasi atau masuk menggunakan akun lain yang terdaftar.
            </p>
            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={logout}
                className="flex-1 rounded-full bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                Ganti Akun Lain
              </button>
            </div>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
