import "./globals.css";

export const metadata = {
  title: "PD-108 Printing Project Checklist",
  description: "PD-108 Ver 1.3 PRINTING PROJECT CHECKLIST (Eff. 6 Jul 2026)",
  icons: { icon: "/icon.svg" },
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
