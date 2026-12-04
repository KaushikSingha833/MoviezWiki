import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { sendOtpEmail } from "@/actions/authActions";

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
export async function issueAndSendOtp(email: string): Promise<boolean> {
  const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
  await setDoc(doc(db, "otps", email), {
    code: generatedCode,
    timestamp: serverTimestamp(),
  });

  const res = await sendOtpEmail(email, generatedCode);
  return Boolean(res.success);
}

