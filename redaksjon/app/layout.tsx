import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Balladearkivet · Redaksjon",
    template: "%s · Balladearkivet",
  },
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,450;9..144,650&display=swap"
        />
      </head>
      <body>
        <a className="skip" href="#hovudinnhald">
          Hopp til hovudinnhaldet
        </a>
        <header className="site-header">
          <div className="omslag top-line">
            <a className="brand" href="https://folkedans.net/">
              folkedans.net
            </a>
            <p className="tagline">
              Ufullstendig oversyn over norske folkedansar.
            </p>
            <a className="button" href="https://folkedans.net/">
              ← Tilbake til nettsida
            </a>
          </div>
        </header>
        <div id="hovudinnhald">{children}</div>
      </body>
    </html>
  );
}
