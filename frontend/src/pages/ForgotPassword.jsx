import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1: Email, 2: Verify OTP, 3: Reset Password, 4: Success
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const inputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];

  const maskedEmail = (emailStr) => {
    if (!emailStr || !emailStr.includes("@")) return emailStr;
    const [name, domain] = emailStr.split("@");
    const maskedName =
      name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : `${name[0]}***`;
    return `${maskedName}@${domain}`;
  };

  const fullOtp = otpDigits.join("");

  // Step 1: Send OTP
  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      const response = await api.post("auth/send-otp/", { email: cleanEmail });
      setInfoMessage(
        response.data.message || "Verification code sent to your email."
      );
      setOtpDigits(["", "", "", "", "", ""]);
      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Failed to send verification code. Please check your email and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // OTP digit handling
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otpDigits];
    if (value.length > 1) {
      const pasted = value.slice(0, 6).split("");
      for (let i = 0; i < 6; i++) {
        newOtp[i] = pasted[i] || "";
      }
      setOtpDigits(newOtp);
      inputRefs[Math.min(pasted.length - 1, 5)].current?.focus();
      return;
    }

    newOtp[index] = value;
    setOtpDigits(newOtp);

    if (value && index < 5) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit OTP code.");
      return;
    }

    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      await api.post("auth/verify-otp/", {
        email: email.trim(),
        otp: fullOtp,
      });
      setStep(3);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Invalid or expired OTP code."
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      setError("Please fill out both password fields.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await api.post("auth/reset-password/", {
        email: email.trim(),
        otp: fullOtp,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setStep(4);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Failed to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const recoverySteps = [
    { id: 1, title: "Enter your email", desc: "Receive a 6-digit verification code" },
    { id: 2, title: "Verify OTP", desc: "Confirm your identity securely" },
    { id: 3, title: "Set new password", desc: "Regain access to your workspace" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex justify-center items-center font-sans text-[#0F172A] px-4 py-8">
      <div className="w-full max-w-5xl min-h-[580px] grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-xl">
        {/* Left Panel: Charcoal & Orange Recovery Progress */}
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

          <div className="my-auto py-10 space-y-7 relative z-10">
            <div className="space-y-2">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-[#F97316]/15 text-[#F97316] rounded-md border border-[#F97316]/25">
                Account Recovery
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
                Get back into your{" "}
                <span className="text-[#F97316]">workspace</span>.
              </h2>
            </div>

            {/* Step Progress List */}
            <div className="space-y-4">
              {recoverySteps.map((item) => {
                const isDone = step > item.id;
                const isActive = step === item.id;

                return (
                  <div key={item.id} className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-all ${
                        isDone
                          ? "bg-[#F97316] text-white"
                          : isActive
                          ? "bg-white text-[#0F172A] ring-4 ring-[#F97316]/30"
                          : "bg-white/10 text-slate-400 border border-white/15"
                      }`}
                    >
                      {isDone ? "✓" : item.id}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isActive || isDone ? "text-white" : "text-slate-400"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-400">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-slate-400 relative z-10">
            © 2026 ResumeTracker Workspace • Secure Recovery
          </div>
        </div>

        {/* Right Panel: Clean White Recovery Form */}
        <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-6">
            {/* Step Header */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F97316]">
                <span>
                  {step <= 3 ? `Step ${step} of 3` : "Completed"}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                {step === 1 && "Forgot your password?"}
                {step === 2 && "Enter verification code"}
                {step === 3 && "Create a new password"}
                {step === 4 && "Password reset complete"}
              </h1>
              <p className="text-xs text-slate-500 leading-relaxed">
                {step === 1 &&
                  "Enter your registered email address and we'll send you a 6-digit OTP."}
                {step === 2 && (
                  <>
                    We sent a 6-digit verification code to{" "}
                    <span className="font-semibold text-[#0F172A]">
                      {maskedEmail(email)}
                    </span>
                    .
                  </>
                )}
                {step === 3 &&
                  "Choose a strong password with at least 8 characters."}
                {step === 4 &&
                  "Your password has been updated. You can now sign in with your new password."}
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            {infoMessage && step !== 4 && (
              <div className="p-3 bg-orange-50 border border-orange-200 text-orange-700 rounded-xl text-xs font-medium">
                {infoMessage}
              </div>
            )}

            {/* STEP 1: Enter Email */}
            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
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

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 text-sm font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Sending OTP..." : "Send OTP Code"}
                </button>
              </form>
            )}

            {/* STEP 2: Verify OTP */}
            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    6-Digit OTP Code
                  </label>
                  <div className="grid grid-cols-6 gap-2.5">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={inputRefs[idx]}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        className="h-12 text-center font-mono text-lg font-bold bg-[#F7F7F8] border border-slate-200 rounded-xl focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/15 focus:bg-white text-[#0F172A] transition-all"
                        required
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || fullOtp.length !== 6}
                  className="w-full py-3 text-sm font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setInfoMessage("");
                      setStep(1);
                    }}
                    className="text-slate-500 hover:text-[#0F172A] font-medium cursor-pointer"
                  >
                    ← Change email
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendOTP()}
                    disabled={loading}
                    className="text-[#F97316] hover:underline font-semibold cursor-pointer"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Create New Password */}
            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Minimum 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-[#F7F7F8] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all pr-14"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
                    >
                      {showNewPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-[#F7F7F8] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all pr-14"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 text-sm font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Updating Password..." : "Reset Password"}
                </button>
              </form>
            )}

            {/* STEP 4: Success */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-medium flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Your password has been reset successfully.</span>
                </div>

                <Link
                  to="/login"
                  className="w-full py-3 text-sm font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm inline-flex justify-center items-center"
                >
                  Back to Sign In
                </Link>
              </div>
            )}

            {step !== 4 && (
              <div className="text-center pt-4 border-t border-slate-100">
                <Link
                  to="/login"
                  className="text-xs text-slate-500 hover:text-[#0F172A] font-semibold"
                >
                  ← Back to Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}