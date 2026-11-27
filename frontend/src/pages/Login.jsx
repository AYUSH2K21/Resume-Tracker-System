import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import api from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("auth/login/", {
        email: email.trim(),
        password,
      });
      localStorage.setItem("access", response.data.access);
      localStorage.setItem("refresh", response.data.refresh);
      navigate("/dashboard");
    } catch {
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setLoading(true);
    try {
      const response = await api.post("auth/google/", {
        credential: credentialResponse.credential,
      });
      localStorage.setItem("access", response.data.access);
      localStorage.setItem("refresh", response.data.refresh);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Google sign-in failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex justify-center items-center font-sans text-[#0F172A] px-4 py-8">
      <div className="w-full max-w-5xl min-h-[580px] grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-xl">
        {/* Left Panel: Charcoal & Orange Brand Showcase */}
        <div className="lg:col-span-5 p-8 lg:p-11 flex flex-col justify-between relative bg-[#0F172A] text-white overflow-hidden">
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-[#F97316]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-[#F97316]/10 rounded-full blur-3xl pointer-events-none" />

          <Link to="/" className="flex items-center gap-2.5 relative z-10 w-fit">
            <div className="w-9 h-9 rounded-xl bg-[#F97316] text-white flex items-center justify-center font-bold text-sm shadow-sm">
              R
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              Resume<span className="text-[#F97316]">Tracker</span>
            </span>
          </Link>

          <div className="my-auto py-10 space-y-6 relative z-10">
            <div className="space-y-2.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-[#F97316]/15 text-[#F97316] rounded-md border border-[#F97316]/25">
                Workspace Login
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
                Accelerate your career with{" "}
                <span className="text-[#F97316]">AI precision</span>.
              </h2>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-full bg-[#F97316]/20 text-[#F97316] flex items-center justify-center font-bold text-[10px]">
                  ✓
                </div>
                <span>Real-time ATS resume optimization & scoring</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-full bg-[#F97316]/20 text-[#F97316] flex items-center justify-center font-bold text-[10px]">
                  ✓
                </div>
                <span>Smart job application tracking pipeline</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-full bg-[#F97316]/20 text-[#F97316] flex items-center justify-center font-bold text-[10px]">
                  ✓
                </div>
                <span>AI cover letter & interview prep generator</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400 relative z-10">
            © 2026 ResumeTracker Workspace • Secure Access
          </div>
        </div>

        {/* Right Panel: Clean White Login Form */}
        <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                Welcome back
              </h1>
              <p className="text-xs text-slate-500">
                Please enter your details to sign in.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            {/* Google Sign-In Button */}
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() =>
                  setError("Google sign-in was cancelled or failed.")
                }
                text="signin_with"
                shape="rectangular"
                theme="outline"
                size="large"
                width="380"
              />
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative px-3 bg-white text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                or sign in with email
              </span>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F7F7F8] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#F7F7F8] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all pr-14"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                <div className="flex justify-end mt-1.5">
                  <Link
                    to="/forgot-password"
                    className="text-xs text-[#F97316] hover:underline font-medium"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-1 font-semibold text-sm justify-center flex items-center bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="text-center pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="text-[#F97316] font-semibold hover:underline"
                >
                  Sign up for free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}