import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  ShieldCheck,
  Factory,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to sign in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">

      {/* Left Branding Panel */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#101D35] p-12 text-white lg:flex">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-32 h-[500px] w-[500px] rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B9A6]">
            <Boxes size={30} strokeWidth={2.2} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              ORDER <span className="text-[#16B9A6]">TO AUDIT</span>
            </h1>
            <p className="mt-1 text-[10px] tracking-[0.28em] text-slate-400">
              MANUFACTURING ERP
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-4 py-2 text-xs font-medium text-teal-300">
            <ShieldCheck size={15} />
            Integrated Business Management
          </div>

          <h2 className="text-5xl font-extrabold leading-tight tracking-tight">
            From Order Processing to{" "}
            <span className="text-[#16B9A6]">
              Complete Business Traceability.
            </span>
          </h2>

          <p className="mt-7 max-w-lg text-base leading-8 text-slate-400">
            Connect sales, inventory, procurement, production,
            financial operations and audit reporting through
            one unified manufacturing platform.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4">

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <Factory className="mb-4 text-[#16B9A6]" size={25} />
              <h3 className="font-semibold">Production Control</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Monitor materials, batches and production performance.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <ShieldCheck className="mb-4 text-[#16B9A6]" size={25} />
              <h3 className="font-semibold">Audit Readiness</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Maintain transaction history and business traceability.
              </p>
            </div>

          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500">
          <span>ORDER TO AUDIT · VERSION 1.0.0</span>
          <span>Enterprise Workspace</span>
        </div>
      </section>

      {/* Right Login Panel */}
      <section className="flex min-h-screen w-full items-center justify-center bg-[#F5F7FB] px-6 py-12 lg:w-1/2">

        <div className="w-full max-w-md">

          <div className="mb-10 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#16B9A6] text-white">
                <Boxes size={26} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold text-[#14213D]">
                  ORDER <span className="text-[#16B9A6]">TO AUDIT</span>
                </h1>
                <p className="text-[9px] tracking-[0.25em] text-slate-500">
                  MANUFACTURING ERP
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-200/50 sm:p-10">

            <div className="mb-8">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <LockKeyhole size={24} />
              </div>

              <p className="mb-2 text-sm font-semibold text-teal-600">
                Welcome to your workspace
              </p>

              <h2 className="text-3xl font-extrabold tracking-tight text-[#14213D]">
                Sign in
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter your credentials to access your
                manufacturing management workspace.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700">
                    Password
                  </label>
                </div>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#14213D] py-4 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#1C3156] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign In to Workspace
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

            </form>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-teal-600" />
                Secure access protected by role-based authentication
              </div>
            </div>

          </div>

          <p className="mt-7 text-center text-xs text-slate-400">
            © 2026 ORDER TO AUDIT · All rights reserved.
          </p>

        </div>
      </section>

    </div>
  );
}