"use client";

import { useMemo, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  linkWithCredential,
  OAuthCredential,
  setPersistence,
  inMemoryPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
  deleteUser,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { CodeSlotsStatus } from "@/components/CodeSlots";
import AuthShell, { formatAuthError } from "@/components/auth/AuthShell";
import {
  AuthErrorBanner,
  SocialAuthButtons,
  OtpVerificationView,
} from "@/components/auth/AuthShared";
import {
  checkAuthRateLimit,
  issueAndSendOtp,
} from "@/components/auth/authClientHelpers";

export default function UnifiedAuthPage({
  initialMode,
}: {
  initialMode: "login" | "register";
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  // Shared Form States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);
  const [pendingCred, setPendingCred] = useState<OAuthCredential | null>(null);

  // OTP States
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpStatus, setOtpStatus] = useState<CodeSlotsStatus>("idle");
  const [otpLoading, setOtpLoading] = useState(false);

  const router = useRouter();

  // Instant in-page tab switch without triggering Next.js route loading
  const handleModeChange = (nextMode: "login" | "register") => {
    if (
      nextMode === mode ||
      loading ||
      otpLoading ||
      googleLoading ||
      facebookLoading
    ) {
      return;
    }
    setMode(nextMode);
    setError("");
    setShowOtp(false);
    setOtp("");
    setOtpStatus("idle");
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        nextMode === "login" ? "/login" : "/register"
      );
    }
  };

  // Real-time Password Strength (Register Mode)
  const pwdValid = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[@$!%*?&_#^]/.test(password),
    }),
    [password]
  );

  const passedRulesCount = Object.values(pwdValid).filter(Boolean).length;
  const isPasswordSecure = passedRulesCount === 5;

  const strengthLabel =
    passedRulesCount === 0
      ? "Enter a password"
      : passedRulesCount <= 2
      ? "Weak"
      : passedRulesCount <= 4
      ? "Almost there"
      : "Vault-Grade";

  const strengthColor =
    passedRulesCount <= 2
      ? "bg-rose-500"
      : passedRulesCount <= 4
      ? "bg-amber-400"
      : "bg-emerald-400";

  const ruleItems = [
    { ok: pwdValid.length, label: "8+ characters" },
    { ok: pwdValid.upper, label: "1 uppercase (A–Z)" },
    { ok: pwdValid.lower, label: "1 lowercase (a–z)" },
    { ok: pwdValid.number, label: "1 number (0–9)" },
    { ok: pwdValid.special, label: "1 symbol (@$!%*?&)" },
  ];

  // Login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const isAllowed = await checkAuthRateLimit(email);
      if (!isAllowed) {
        throw new Error(
          "Too many login attempts. Please wait 15 minutes before trying again."
        );
      }

      await setPersistence(auth, inMemoryPersistence);
      await signInWithEmailAndPassword(auth, email, password);

      const sent = await issueAndSendOtp(email);
      if (!sent) {
        throw new Error("Failed to send verification email. Please try again.");
      }

      setOtp("");
      setOtpStatus("idle");
      setShowOtp(true);
    } catch (err: unknown) {
      setError(
        formatAuthError(
          err,
          "Invalid email or password. Please check your credentials."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Register Handler
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordSecure) return;

    setError("");
    setLoading(true);

    try {
      const isAllowed = await checkAuthRateLimit(email);
      if (!isAllowed) {
        throw new Error(
          "Too many attempts. Please try again in 15 minutes."
        );
      }

      await setPersistence(auth, inMemoryPersistence);
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (name.trim()) {
        await updateProfile(userCredential.user, {
          displayName: name.trim(),
        });
      }

      const sent = await issueAndSendOtp(email);
      if (!sent) {
        throw new Error("Failed to send verification email.");
      }

      setOtp("");
      setOtpStatus("idle");
      setShowOtp(true);
    } catch (err: unknown) {
      setError(
        formatAuthError(err, "Failed to create account. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (): Promise<boolean> => {
    setError("");
    try {
      const sent = await issueAndSendOtp(email);
      if (!sent) {
        setError("Failed to resend verification email.");
        return false;
      }
      return true;
    } catch (err: unknown) {
      setError(formatAuthError(err, "Unable to resend OTP code."));
      return false;
    }
  };

  const verifyOtp = async (code: string): Promise<boolean> => {
    setError("");
    setOtpLoading(true);

    try {
      const otpDoc = await getDoc(doc(db, "otps", email));
      if (!otpDoc.exists() || otpDoc.data().code !== code) {
        throw new Error("Invalid or expired OTP code.");
      }

      await signOut(auth);
      await setPersistence(
        auth,
        mode === "register" || rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );
      const userCred = await signInWithEmailAndPassword(auth, email, password);

      if (pendingCred) {
        try {
          await linkWithCredential(userCred.user, pendingCred);
        } catch {
          // Proceed with login even if linking fails
        }
        setPendingCred(null);
      }

      router.push("/");
      return true;
    } catch (err: unknown) {
      setError(formatAuthError(err, "Invalid OTP code."));
      return false;
    } finally {
      setOtpLoading(false);
    }
  };

  const cancelOtp = async () => {
    if (mode === "register" && auth.currentUser) {
      try {
        await deleteUser(auth.currentUser);
      } catch {
        // Ignore deletion errors if session expired
      }
    }
    setOtp("");
    setOtpStatus("idle");
    setError("");
    setShowOtp(false);
  };

  const handleSocialSignIn = async (providerType: "google" | "facebook") => {
    setError("");
    if (providerType === "google") setGoogleLoading(true);
    else setFacebookLoading(true);

    try {
      const provider =
        providerType === "google"
          ? new GoogleAuthProvider()
          : new FacebookAuthProvider();
      if (providerType === "facebook") {
        (provider as FacebookAuthProvider).addScope("email");
      }
      const res = await signInWithPopup(auth, provider);

      // If user previously attempted Facebook login that conflicted with Google, link them now
      if (pendingCred && res.user) {
        try {
          await linkWithCredential(res.user, pendingCred);
        } catch {
          // Already linked or incompatible; ignore and continue login
        }
        setPendingCred(null);
      }

      router.push("/");
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";

      if (code === "auth/account-exists-with-different-credential") {
        try {
          const cred = FacebookAuthProvider.credentialFromError(
            err as Parameters<typeof FacebookAuthProvider.credentialFromError>[0]
          );
          if (cred) setPendingCred(cred);
        } catch {
          // Ignore if credential extraction is unavailable
        }
        const conflictEmail =
          typeof err === "object" &&
          err !== null &&
          "customData" in err &&
          typeof (err as { customData?: { email?: unknown } }).customData
            ?.email === "string"
            ? String(
                (err as { customData?: { email?: unknown } }).customData?.email
              )
            : "";
        if (conflictEmail) {
          setEmail(conflictEmail);
        }
      }

      setError(
        formatAuthError(
          err,
          `Failed to authenticate with ${
            providerType === "google" ? "Google" : "Facebook"
          }. Please try again.`
        )
      );
    } finally {
      setGoogleLoading(false);
      setFacebookLoading(false);
    }
  };

  const title = showOtp
    ? mode === "login"
      ? "Two-Step Verification"
      : "Verify Your Email"
    : mode === "login"
    ? "Welcome Back"
    : "Create Your Account";

  const subtitle = showOtp
    ? mode === "login"
      ? "Complete the quick security check to unlock your cinema vault."
      : "Confirm your email address with the 6-digit code to activate your membership."
    : mode === "login"
    ? "Sign in to access your synced wishlist, custom lists, and watch history."
    : "Join MoviezWiki to save watchlists, customize your taste profile, and share lists.";

  return (
    <AuthShell
      mode={mode}
      onModeChange={handleModeChange}
      title={title}
      subtitle={subtitle}
      disableSwitch={showOtp}
    >
      <AuthErrorBanner error={error} />

      <AnimatePresence mode="wait">
        {showOtp ? (
          <motion.div
            key="otp-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
          >
            <OtpVerificationView
              email={email}
              heading={
                mode === "login" ? "Check Your Inbox" : "Activate Membership"
              }
              otp={otp}
              otpStatus={otpStatus}
              otpLoading={otpLoading}
              cancelLabel={
                mode === "login" ? "Cancel & Return" : "Cancel Registration"
              }
              cancelDanger={mode === "register"}
              onChangeOtp={setOtp}
              onVerifyOtp={verifyOtp}
              onStatusChange={setOtpStatus}
              onResendOtp={handleResendOtp}
              onCancel={cancelOtp}
            />
          </motion.div>
        ) : mode === "login" ? (
          <motion.div
            key="login-tab"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email Input */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-2"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-4 py-3.5 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label
                    htmlFor="login-password"
                    className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[#F5C518] hover:text-amber-300 font-bold hover:underline transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative group">
                  <Lock className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-12 py-3.5 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-500 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe((prev) => !prev)}
                  className="inline-flex items-center gap-2.5 text-xs font-medium text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer select-none"
                >
                  <span
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                      rememberMe
                        ? "bg-[#F5C518] border-[#F5C518] text-black"
                        : "bg-black/40 border-white/20"
                    }`}
                  >
                    {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span>Keep me signed in for 30 days</span>
                </button>
              </div>

              {/* Primary Submit */}
              <button
                type="submit"
                disabled={loading || googleLoading || facebookLoading}
                className="w-full bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3.5 px-4 rounded-xl shadow-[0_8px_30px_rgba(245,197,24,0.28)] hover:shadow-[0_10px_35px_rgba(245,197,24,0.4)] transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 text-sm cursor-pointer mt-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Sending Verification Code...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In &amp; Verify</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>

            <div className="flex items-center gap-3.5 my-6">
              <div className="h-px bg-white/10 flex-1" />
              <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em]">
                Or continue with
              </span>
              <div className="h-px bg-white/10 flex-1" />
            </div>

            <SocialAuthButtons
              googleLabel="Google"
              facebookLabel="Facebook"
              googleLoading={googleLoading}
              facebookLoading={facebookLoading}
              onGoogleClick={() => handleSocialSignIn("google")}
              onFacebookClick={() => handleSocialSignIn("facebook")}
            />

            <p className="text-center text-xs text-neutral-400 pt-6 mt-6 border-t border-white/[0.07]">
              New to MoviezWiki?{" "}
              <button
                type="button"
                onClick={() => handleModeChange("register")}
                className="text-[#F5C518] hover:text-amber-300 font-bold hover:underline ml-1 cursor-pointer"
              >
                Create a free account
              </button>
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="register-tab"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-2"
                >
                  Full Name
                </label>
                <div className="relative group">
                  <User className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-4 py-3 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="Alex Rivera"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-2"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-4 py-3 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="reg-password"
                    className="block text-[11px] font-bold text-neutral-400 uppercase tracking-widest"
                  >
                    Password
                  </label>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      passedRulesCount === 5
                        ? "text-emerald-400"
                        : passedRulesCount >= 3
                        ? "text-amber-400"
                        : "text-neutral-500"
                    }`}
                  >
                    {strengthLabel}
                  </span>
                </div>
                <div className="relative group">
                  <Lock className="w-4 h-4 text-neutral-500 group-focus-within:text-[#F5C518] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 hover:border-white/20 focus:border-[#F5C518]/70 focus:ring-2 focus:ring-[#F5C518]/15 text-white rounded-xl pl-11 pr-12 py-3 text-sm placeholder-neutral-600 focus:outline-none transition-all"
                    placeholder="Create a strong password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-500 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Password Strength Meter & Checklist */}
                <div className="mt-3 p-3.5 rounded-2xl bg-black/40 border border-white/[0.07] space-y-3">
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          i < passedRulesCount ? strengthColor : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px]">
                    {ruleItems.map((rule) => (
                      <div
                        key={rule.label}
                        className={`flex items-center gap-1.5 transition-colors ${
                          rule.ok
                            ? "text-emerald-400 font-semibold"
                            : "text-neutral-500"
                        }`}
                      >
                        {rule.ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  loading ||
                  googleLoading ||
                  facebookLoading ||
                  !isPasswordSecure
                }
                className="w-full bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3.5 px-4 rounded-xl shadow-[0_8px_30px_rgba(245,197,24,0.28)] hover:shadow-[0_10px_35px_rgba(245,197,24,0.4)] transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center gap-2 text-sm cursor-pointer mt-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account &amp; Verify</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>

            <div className="flex items-center gap-3.5 my-5">
              <div className="h-px bg-white/10 flex-1" />
              <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em]">
                Or continue with
              </span>
              <div className="h-px bg-white/10 flex-1" />
            </div>

            <SocialAuthButtons
              googleLabel="Google"
              facebookLabel="Facebook"
              googleLoading={googleLoading}
              facebookLoading={facebookLoading}
              onGoogleClick={() => handleSocialSignIn("google")}
              onFacebookClick={() => handleSocialSignIn("facebook")}
            />

            <p className="text-center text-xs text-neutral-400 pt-5 mt-5 border-t border-white/[0.07]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => handleModeChange("login")}
                className="text-[#F5C518] hover:text-amber-300 font-bold hover:underline ml-1 cursor-pointer"
              >
                Sign In
              </button>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}

