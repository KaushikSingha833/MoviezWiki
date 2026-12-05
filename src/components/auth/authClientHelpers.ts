import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { sendOtpEmail, OtpEmailPurpose } from "@/actions/authActions";

/**
 * Checks and increments the 15-minute auth attempt rate limit for an email.
 */
export async function checkAuthRateLimit(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const rateRef = doc(db, "rate_limits", normalized);
  const rateDoc = await getDoc(rateRef);
  const now = Date.now();

  if (rateDoc.exists()) {
    const data = rateDoc.data();
    if (now - data.lastAttempt > 15 * 60 * 1000) {
      await setDoc(rateRef, { attempts: 1, lastAttempt: now });
      return true;
    }
    if (data.attempts >= 3) {
      return false;
    }
    await setDoc(
      rateRef,
      { attempts: data.attempts + 1, lastAttempt: now },
      { merge: true }
    );
    return true;
  }

  await setDoc(rateRef, { attempts: 1, lastAttempt: now });
  return true;
}

/**
 * Generates a 6-digit OTP, stores it in Firestore, and sends it to the user's email.
 */
export async function issueAndSendOtp(
  email: string,
  purpose: OtpEmailPurpose = "security"
): Promise<boolean> {
  const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
  await setDoc(doc(db, "otps", email), {
    code: generatedCode,
    timestamp: serverTimestamp(),
  });

  const res = await sendOtpEmail(email, generatedCode, purpose);
  return Boolean(res.success);
}

export interface PasswordStrengthResult {
  rules: { ok: boolean; label: string }[];
  passedCount: number;
  isSecure: boolean;
  label: string;
  barColor: string;
  labelColor: string;
}

/**
 * Evaluates a password against MoviezWiki's 5-rule Vault-Grade security criteria.
 */
export function evaluatePasswordStrength(
  password: string
): PasswordStrengthResult {
  const valid = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[@$!%*?&_#^]/.test(password),
  };

  const rules = [
    { ok: valid.length, label: "8+ characters" },
    { ok: valid.upper, label: "1 uppercase (A–Z)" },
    { ok: valid.lower, label: "1 lowercase (a–z)" },
    { ok: valid.number, label: "1 number (0–9)" },
    { ok: valid.special, label: "1 symbol (@$!%*?&)" },
  ];

  const passedCount = Object.values(valid).filter(Boolean).length;
  const isSecure = passedCount === 5;

  const label =
    passedCount === 0
      ? "Enter a password"
      : passedCount <= 2
      ? "Weak"
      : passedCount <= 4
      ? "Almost there"
      : "Vault-Grade";

  const barColor =
    passedCount <= 2
      ? "bg-rose-500"
      : passedCount <= 4
      ? "bg-amber-400"
      : "bg-emerald-400";

  const labelColor =
    passedCount === 5
      ? "text-emerald-400"
      : passedCount >= 3
      ? "text-amber-400"
      : "text-neutral-500";

  return { rules, passedCount, isSecure, label, barColor, labelColor };
}

