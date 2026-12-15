import type { Metadata, Viewport } from "next";
import { nunito } from "../fonts";
import "../globals.css";

// The admin is its own root layout: English, not localised, never indexed,
// installable on the owner's home screen.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Jayden's Admin" },
  robots: { index: false, follow: false },
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Jayden Admin", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  // Inputs are 16px+, so iOS does not zoom on focus; no need to block zoom.
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={nunito.variable}>
      <body className="min-h-dvh bg-surface text-ink antialiased">{children}</body>
    </html>
  );
}
