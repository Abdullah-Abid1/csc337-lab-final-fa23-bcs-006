import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: { default: "Campus Study Rooms", template: "%s | Campus Study Rooms" },
  description: "Campus Resource Booking Service - book study rooms (CSC337 Lab Final).",
};

// Shared layout (Server Component). The only client parts are <Providers> and the
// small auth area inside the navbar, so pages can still be static/ISR.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
