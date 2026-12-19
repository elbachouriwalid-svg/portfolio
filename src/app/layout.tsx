import type { Metadata, Viewport } from "next";
import { Inter, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { IndustrialLoader } from "@/components/loader/IndustrialLoader";
import { PageTransition } from "@/components/layout/PageTransition";
import { IndustrialBackdrop } from "@/components/three/backdrop/IndustrialBackdrop";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/* Display face: condensed industrial grotesque (signage / nameplate feel) */
const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
});

/* Technical mono for labels, readouts and the boot sequence */
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#07090C",
};

export const metadata: Metadata = {
  title: {
    default: "Walid El Bachouri — Technicien Électromécanique Industriel",
    template: "%s | Walid El Bachouri",
  },
  description:
    "Plateforme d'identité industrielle numérique de Walid El Bachouri — Technicien Électromécanique Industriel spécialisé en Maintenance, Automatisation et Industrie 4.0.",
  keywords: [
    "technicien électromécanique",
    "maintenance industrielle",
    "automatisation",
    "Industrie 4.0",
    "réseaux industriels",
    "troubleshooting",
    "Walid El Bachouri",
    "Maroc",
  ],
  authors: [{ name: "Walid El Bachouri" }],
  creator: "Walid El Bachouri",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    title: "Walid El Bachouri — Technicien Électromécanique Industriel",
    description:
      "Plateforme d'identité industrielle numérique — Maintenance · Automatisation · Industrie 4.0",
    siteName: "Walid El Bachouri Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Walid El Bachouri — Technicien Électromécanique Industriel",
    description: "Maintenance · Automatisation · Industrie 4.0",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} ${barlow.variable} ${jetbrains.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="antialiased">
        <IndustrialLoader />
        {/* Site-wide decorative 3D environment (fixed, behind content, hidden on /admin) */}
        <IndustrialBackdrop />
        <div id="main-content">
          <Navbar />
          <PageTransition>
            <main>{children}</main>
          </PageTransition>
          <Footer />
        </div>
      </body>
    </html>
  );
}
