import Link from "next/link";
import { Trash2, ArrowLeft, Film, Mail, CheckCircle2, ShieldAlert } from "lucide-react";

export const metadata = {
  title: "User Data Deletion | MoviezWiki",
  description: "Instructions for deleting your MoviezWiki account and associated data.",
};

export default function DataDeletionPage() {
  return (
    <div className="min-h-screen bg-[#070709] text-white font-sans py-14 px-4 sm:px-8 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/3 w-[28rem] h-[28rem] bg-rose-500/[0.06] rounded-full blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 w-[28rem] h-[28rem] bg-[#F5C518]/[0.05] rounded-full blur-[130px]" />
      </div>

      <div className="max-w-3xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-300 hover:text-white px-4 py-2 rounded-full bg-white/[0.05] border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to MoviezWiki</span>
          </Link>

          <div className="inline-flex items-center gap-2 text-sm font-black text-[#F5C518]">
            <Film className="w-4 h-4" />
            <span>MoviezWiki</span>
          </div>
        </div>

        <article className="rounded-3xl bg-[#0f0f15]/90 border border-white/10 backdrop-blur-2xl p-6 sm:p-10 shadow-2xl space-y-8">
          <header className="border-b border-white/10 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-black uppercase tracking-wider mb-4">
              <Trash2 className="w-3.5 h-3.5" />
              <span>User Data Deletion</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
              Data Deletion Instructions
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400">
              How to revoke access and permanently delete your MoviezWiki profile and stored data.
            </p>
          </header>

          <section className="space-y-4 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              Option 1: Instant In-App Account Deletion (Recommended)
            </h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Sign in to your MoviezWiki account and open <Link href="/settings" className="text-[#F5C518] font-bold hover:underline">Settings</Link>.</li>
              <li>Scroll to <strong className="text-white">Data Privacy &amp; System Control</strong> and click <strong className="text-rose-400">Delete Account</strong>.</li>
              <li>Type <strong className="text-white">DELETE</strong> (and verify your identity if prompted) to immediately delete your Firebase Auth ID, public handle, wishlist, and custom lists.</li>
            </ol>
          </section>

          <section className="space-y-4 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              Option 2: Revoke Facebook App Access
            </h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Log in to your Facebook account and navigate to <strong className="text-white">Settings &amp; Privacy → Settings</strong>.</li>
              <li>Click <strong className="text-white">Apps and Websites</strong> in the left menu.</li>
              <li>Locate <strong className="text-white">MoviezWiki</strong> and click <strong className="text-white">Remove</strong>.</li>
            </ol>
          </section>

          <section className="space-y-4 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              Option 3: Request Deletion via Email
            </h2>
            <p>
              To permanently erase your Firebase Authentication record, public profile, Master Wishlist, Custom Lists, comments, and watch history from our servers:
            </p>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F5C518] shrink-0 mt-0.5" />
                <span>
                  Send an email with subject{" "}
                  <strong className="text-white">&ldquo;Delete MoviezWiki Account&rdquo;</strong>{" "}
                  from your registered email address to:
                </span>
              </div>
              <div className="inline-flex items-center gap-2 text-white font-bold bg-black/50 border border-white/10 px-4 py-2.5 rounded-xl">
                <Mail className="w-4 h-4 text-[#F5C518]" />
                <span>wanderhubtrips@gmail.com</span>
              </div>
              <p className="text-xs text-neutral-400 flex items-center gap-2 pt-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                All verified deletion requests are completed permanently within 48 hours.
              </p>
            </div>
          </section>

          <footer className="border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
            <Link href="/privacy-policy" className="text-[#F5C518] font-bold hover:underline">
              View Privacy Policy →
            </Link>
            <Link href="/settings" className="hover:text-white transition-colors">
              Account Settings
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}

