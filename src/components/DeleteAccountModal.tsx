"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  deleteUser,
  EmailAuthProvider,
  FacebookAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  User as FirebaseUser,
} from "firebase/auth";
import {
  AlertTriangle,
  Lock,
  ShieldAlert,
  Trash2,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { deleteUserFirestoreData } from "@/lib/profiles";

interface DeleteAccountModalProps {
  open: boolean;
  user: FirebaseUser | null;
  username: string | null;
  onClose: () => void;
  onDeleted: () => void;
}

function getReadableDeleteError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const message =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message?: unknown }).message)
      : "";

  switch (code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect password. Please try again.";
    case "auth/popup-closed-by-user":
      return "Verification popup was closed before completion.";
    case "auth/user-mismatch":
      return "Please sign in with the exact same account you are deleting.";
    case "auth/too-many-requests":
      return "Too many verification attempts. Please wait a moment and try again.";
    default:
      return message || "Unable to delete account right now. Please try again.";
  }
}

export default function DeleteAccountModal({
  open,
  user,
  username,
  onClose,
  onDeleted,
}: DeleteAccountModalProps) {
  const [confirmText, setConfirmText] = useState("");
  const [needsReauth, setNeedsReauth] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!open || !user) return null;

  const providerIds = user.providerData.map((p) => p.providerId);
  const hasPassword = providerIds.includes("password");
  const hasGoogle = providerIds.includes("google.com");
  const hasFacebook = providerIds.includes("facebook.com");

  const resetAndClose = () => {
    if (isDeleting) return;
    setConfirmText("");
    setNeedsReauth(false);
    setPassword("");
    setError("");
    onClose();
  };

  const executePurgeAndDelete = async () => {
    await deleteUserFirestoreData(user.uid, username, user.email);
    await deleteUser(user);
    setConfirmText("");
    setNeedsReauth(false);
    setPassword("");
    setError("");
    onDeleted();
  };

  const handlePrimaryDelete = async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE" || isDeleting) return;
    setError("");

    const lastSignIn = user.metadata?.lastSignInTime;
    const ageMs = lastSignIn ? Date.now() - Date.parse(lastSignIn) : 0;
    const isStaleSession = Number.isFinite(ageMs) && ageMs > 4 * 60 * 1000;

    if (isStaleSession && !needsReauth) {
      setNeedsReauth(true);
      return;
    }

    setIsDeleting(true);
    try {
      await executePurgeAndDelete();
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/requires-recent-login") {
        setNeedsReauth(true);
        setError("For your security, please verify your identity below before permanent deletion.");
      } else {
        setError(getReadableDeleteError(err));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReauthAndDelete = async (
    method: "password" | "google" | "facebook"
  ) => {
    if (isDeleting) return;
    setError("");
    setIsDeleting(true);

    try {
      if (method === "password") {
        if (!user.email || !password) {
          throw new Error("Please enter your current password.");
        }
        const cred = EmailAuthProvider.credential(user.email, password);
        await reauthenticateWithCredential(user, cred);
      } else if (method === "google") {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
      } else {
        const fbProvider = new FacebookAuthProvider();
        fbProvider.addScope("email");
        await reauthenticateWithPopup(user, fbProvider);
      }

      await executePurgeAndDelete();
    } catch (err: unknown) {
      setError(getReadableDeleteError(err));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[10055] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
        onClick={resetAndClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 14 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="relative max-w-md w-full bg-[#111117] border border-red-500/35 rounded-3xl p-6 shadow-[0_0_60px_rgba(239,68,68,0.22)] overflow-hidden"
        >
          <div className="absolute -top-16 -left-16 w-44 h-44 bg-red-500/20 rounded-full blur-[75px] pointer-events-none" />

          <button
            type="button"
            onClick={resetAndClose}
            disabled={isDeleting}
            className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col items-center text-center mb-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/35 text-red-400 flex items-center justify-center mb-3 shadow-[0_0_25px_rgba(239,68,68,0.25)]">
              {needsReauth ? (
                <Lock className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-7 h-7" />
              )}
            </div>

            <span className="text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full bg-red-500/10 border border-red-500/25 text-red-400 mb-2">
              {needsReauth ? "Security Verification" : "Irreversible Action"}
            </span>

            <h3 className="text-xl font-black text-white tracking-tight">
              {needsReauth
                ? "Verify Identity to Delete"
                : "Delete MoviezWiki Account?"}
            </h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Signed in as{" "}
              <strong className="text-white">
                {user.email || user.displayName || user.uid}
              </strong>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300 flex items-start gap-2 relative z-10">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!needsReauth ? (
            <div className="space-y-4 relative z-10">
              <div className="bg-black/50 border border-white/[0.08] rounded-2xl p-3.5 text-xs space-y-1.5 text-neutral-300">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Auth Credentials:</span>
                  <span className="font-bold text-rose-400">Deleted</span>
                </div>
                {username && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Public Handle:</span>
                    <span className="font-bold text-rose-400">
                      @{username} Released
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-neutral-500">Wishlist &amp; Lists:</span>
                  <span className="font-bold text-rose-400">
                    Permanently Wiped
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
                  Type <span className="text-red-400 font-black">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="w-full bg-black/60 border border-white/15 focus:border-red-500 rounded-xl px-4 py-3 text-sm font-mono font-bold text-white placeholder-neutral-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={resetAndClose}
                  disabled={isDeleting}
                  className="py-3 px-4 rounded-xl text-xs font-bold text-neutral-300 bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryDelete}
                  disabled={
                    confirmText.trim().toUpperCase() !== "DELETE" || isDeleting
                  }
                  className="py-3 px-4 rounded-xl text-xs font-black text-white bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:pointer-events-none transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(239,68,68,0.35)]"
                >
                  {isDeleting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Forever</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 relative z-10">
              <p className="text-xs text-neutral-400 text-center leading-relaxed mb-2">
                Re-verify your account once to complete permanent deletion of your ID and data.
              </p>

              {hasPassword && (
                <div className="space-y-2.5 p-3.5 rounded-2xl bg-black/45 border border-white/10">
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full bg-black/60 border border-white/15 focus:border-red-500 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-neutral-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-3 flex items-center text-neutral-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReauthAndDelete("password")}
                    disabled={!password || isDeleting}
                    className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isDeleting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Verify Password &amp; Delete</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {hasGoogle && (
                <button
                  type="button"
                  onClick={() => handleReauthAndDelete("google")}
                  disabled={isDeleting}
                  className="w-full py-3 px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Verify with Google &amp; Delete Account</span>
                </button>
              )}

              {hasFacebook && (
                <button
                  type="button"
                  onClick={() => handleReauthAndDelete("facebook")}
                  disabled={isDeleting}
                  className="w-full py-3 px-4 rounded-xl bg-[#1877F2]/20 hover:bg-[#1877F2]/30 border border-[#1877F2]/45 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Verify with Facebook &amp; Delete Account</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetAndClose}
                disabled={isDeleting}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
