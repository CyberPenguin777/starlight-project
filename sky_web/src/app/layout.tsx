import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://starlight-project.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Starlight : Mapa estelar y cielo nocturno",
    template: "%s : Starlight",
  },
  description:
    "Descubre cómo se veía el cielo en tu fecha especial: estrellas, constelaciones, Vía Láctea, planetas y la Luna con datos reales de la NASA.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Starlight : Mapa estelar y cielo nocturno",
    description:
      "Descubre las estrellas, la Vía Láctea, los planetas y la Luna en cualquier fecha y lugar del mundo.",
    url: SITE_URL,
    type: "website",
    siteName: "Starlight",
    locale: "es_MX",
    images: [
      {
        url: "/og-starlight.png",
        width: 1200,
        height: 630,
        alt: "Starlight : Mapa estelar con datos de la NASA por CyberPenguin",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Starlight : El cielo exacto de tu instante",
    description:
      "Crea mapas del cielo nocturno y explora los planetas en 3D con datos de la NASA.",
    images: ["/og-starlight.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#070913",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col">
        <ServiceWorkerRegistrar />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
