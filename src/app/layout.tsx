import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { WishlistProvider } from "@/context/WishlistContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { TasteProvider } from "@/context/TasteContext";
import Navbar from "@/components/Navbar";
import AuthWarningModal from "@/components/AuthWarningModal";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import Footer from "@/components/Footer";
import PWARegistration from "@/components/PWARegistration";
import NativeAppHandler from "@/components/NativeAppHandler";

const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "500", "700", "900"] });

export const metadata: Metadata = {
  title: "MoviezWiki",
  description: "Your dynamic destination for movies and shows",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#050505",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
      </head>
      <body suppressHydrationWarning className={`${outfit.className} antialiased bg-[#050505] selection:bg-purple-500/30 selection:text-white relative`}>
        {/* Register Service Worker for PWA */}
        <PWARegistration />
        {/* Native Android Capacitor App Shell Handler */}
        <NativeAppHandler />
        {/* Global Ambient Aurora Background (Zero-blur CSS radial gradients for 120fps scroll) */}
        <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            className="absolute top-[-20%] left-[-10%] w-[55%] h-[55%]"
            style={{ background: "radial-gradient(circle, rgba(79,70,229,0.11) 0%, transparent 65%)" }}
          />
          <div
            className="absolute top-[15%] right-[-10%] w-[45%] h-[60%]"
            style={{ background: "radial-gradient(circle, rgba(147,51,234,0.1) 0%, transparent 65%)" }}
          />
          <div
            className="absolute bottom-[-20%] left-[20%] w-[60%] h-[55%]"
            style={{ background: "radial-gradient(circle, rgba(37,99,235,0.1) 0%, transparent 65%)" }}
          />
        </div>
        
        <SettingsProvider>
          <WishlistProvider>
            <TasteProvider>
              <Navbar />
              {children}
              <Footer />
              <AuthWarningModal />
              <CookieConsentBanner />
            </TasteProvider>
          </WishlistProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}