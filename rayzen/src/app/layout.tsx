import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import Navbar from "./components/Navbar";
import "./globals.css";
import ToastProvider from "./components/ToastProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Rayzen - AI-Powered X-Ray Analysis",
  description: "Advanced X-ray image classification for medical professionals",
};

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        {googleClientId && (
          <script src="https://accounts.google.com/gsi/client" async defer />
        )}
      </head>

      <body className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {/* Navbar */}
        <Navbar />

        <main className="flex-1">{children}</main>

        {/* Toast Provider */}
        <ToastProvider />

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
              <div className="md:col-span-2">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-500/20">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    </svg>
                  </div>
                  <span className="text-xl font-bold text-slate-800 tracking-tight">
                    Rayzen
                  </span>
                </div>
                <p className="text-slate-500 text-sm max-w-sm mb-6 leading-relaxed">
                  AI-powered X-ray analysis tool for medical professionals.
                  Enhance your diagnostic capabilities with advanced AI
                  assistance.
                </p>
                <div className="flex items-center gap-2">
                  <a
                    href="#"
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                    aria-label="Twitter"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.428-2.291.524-.649.375-1.824.765-2.814 1.12.638 1.971 2.405 3.418 4.527 3.463-1.892 1.473-4.373 2.012-6.665 1.75 2.189 1.393 4.775 2.422 6.673 2.422 2.018 0 3.85-.571 5.304-1.577 1.456.443 3.201.685 5.015.696 5.098 0 8.727-2.686 10.147-6.44.412.886.649 1.822.649 2.835 0 2.105-1.726 3.855-4.088 4.114.346.105.686.166 1.04.166 2.138 0 3.892-1.384 4.656-2.672.868 1.447 2.455 2.318 4.109 2.318-.733.576-1.607 1.073-2.572 1.318 1.77 1.135 3.868 1.795 6.128 1.795 7.36 0 11.376-6.093 11.376-11.376-.008-.17-.001-.338-.001-.507z" />
                    </svg>
                  </a>
                  <a
                    href="#"
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                    aria-label="GitHub"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.221-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.983-.403 3.003-.403 1.02 0 2.043.136 3.003.403 2.291-1.552 3.297-1.23 3.297-1.23.645 1.653.24 2.873.12 3.176.765.841 1.23 1.911 1.23 3.221 0 4.609-2.807 5.628-5.476 5.922.42.372.823 1.102.823 2.222v3.293c0 .315.19.691.797.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                    </svg>
                  </a>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-5">Product</h4>
                <ul className="space-y-3 text-sm">
                  <li>
                    <Link
                      href="/about"
                      className="text-slate-500 hover:text-emerald-600 font-medium transition-colors"
                    >
                      About
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard"
                      className="text-slate-500 hover:text-emerald-600 font-medium transition-colors"
                    >
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <span className="text-slate-400">Features</span>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-5">Legal</h4>
                <ul className="space-y-3 text-sm">
                  <li>
                    <a
                      href="#"
                      className="text-slate-500 hover:text-emerald-600 font-medium transition-colors"
                    >
                      Privacy Policy
                    </a>
                  </li>
                  <li>
                    <a
                      href="#"
                      className="text-slate-500 hover:text-emerald-600 font-medium transition-colors"
                    >
                      Terms of Service
                    </a>
                  </li>
                  <li>
                    <span className="text-slate-400">MIT Licensed</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-400">
              <p>
                &copy; {new Date().getFullYear()} Rayzen. All rights reserved.
              </p>
              <p className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-emerald-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                For medical assistance only. Not a substitute for professional
                diagnosis.
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
