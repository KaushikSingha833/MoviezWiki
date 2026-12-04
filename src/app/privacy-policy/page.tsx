import Link from "next/link";
import { ShieldCheck, ArrowLeft, Film, Mail, Lock, Trash2 } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | MoviezWiki",
  description: "Privacy Policy and data handling practices for MoviezWiki.",
};

export default function PrivacyPolicyPage() {
  const lastUpdated = "December 4, 2026";

  return (
    <div className="min-h-screen bg-[#070709] text-white font-sans py-14 px-4 sm:px-8 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/4 w-[28rem] h-[28rem] bg-[#F5C518]/[0.05] rounded-full blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 w-[28rem] h-[28rem] bg-indigo-500/[0.06] rounded-full blur-[130px]" />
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/30 text-[#F5C518] text-[11px] font-black uppercase tracking-wider mb-4">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy Policy</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
              MoviezWiki Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400">
              Last Updated: {lastUpdated}
            </p>
          </header>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">1. Overview</h2>
            <p>
              MoviezWiki (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) respects your privacy and is committed to protecting the personal information you share when using our web application, Progressive Web App (PWA), and Android companion app.
            </p>
          </section>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-neutral-300">
              <li>
                <strong className="text-white">Account &amp; Authentication Data:</strong>{" "}
                When you sign up or log in using Email/Password, Google Sign-In, or Facebook Login via Firebase Authentication, we receive your name, email address, profile photo URL (if provided by your OAuth provider), and unique user ID (UID).
              </li>
              <li>
                <strong className="text-white">User-Curated Content:</strong>{" "}
                Movies, TV series, actors saved to your Wishlist, custom collections, comments/reviews, follower connections, and viewing history stored in Cloud Firestore.
              </li>
              <li>
                <strong className="text-white">Preferences &amp; Cookies:</strong>{" "}
                Optional regional filters, child mode toggle, and recommendation preferences stored locally or in cookies when permitted.
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              3. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Authenticate your account securely (including 2-step email OTP verification).</li>
              <li>Synchronize your wishlist, custom lists, profile, and watch history across devices.</li>
              <li>Provide personalized movie and series recommendations based on your selected preferences.</li>
              <li>Never sell, rent, or trade your personal data to third-party advertisers.</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              4. Third-Party Services
            </h2>
            <p>
              MoviezWiki integrates with Firebase (Google LLC) for authentication and database hosting, TMDB API for public film/TV metadata, and optional OAuth providers (Google and Facebook) strictly for login verification.
            </p>
          </section>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed">
            <h2 className="text-lg font-black text-white">
              5. Security &amp; Data Retention
            </h2>
            <p className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#F5C518] shrink-0 mt-1" />
              <span>
                Your account data is protected using Firebase Authentication and Firestore security rules. You retain control over whether your Master Wishlist and Custom Lists are public or private.
              </span>
            </p>
          </section>

          <section className="space-y-3 text-sm text-neutral-300 leading-relaxed border-t border-white/10 pt-6">
            <h2 className="text-lg font-black text-white">
              6. Data Deletion &amp; Contact
            </h2>
            <p>
              You may request deletion of your account and all associated data at any time by visiting our{" "}
              <Link
                href="/data-deletion"
                className="text-[#F5C518] font-bold hover:underline inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                User Data Deletion Instructions
              </Link>{" "}
              page or emailing us directly:
            </p>
            <p className="inline-flex items-center gap-2 text-white font-bold bg-white/[0.04] border border-white/10 px-4 py-2 rounded-xl">
              <Mail className="w-4 h-4 text-[#F5C518]" />
              <span>wanderhubtrips@gmail.com</span>
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}

