import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Libre_Caslon_Condensed } from "next/font/google";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import "./globals.css";

const serif = Libre_Caslon_Condensed({ subsets: ["latin", "latin-ext"], variable: "--font-serif-face", display: "swap" });
const sans = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans-face", display: "swap" });

const NAME = "African AI policy tracker";
const DESCRIPTION = "Which African countries have a national AI policy, what each one says and commits to, and the source for every status.";

export const metadata: Metadata = {
  metadataBase: new URL("https://ai-policy-adoption-in-africa-tracke.vercel.app"),
  title: { default: NAME, template: `%s | ${NAME}` },
  description: DESCRIPTION,
  openGraph: { title: NAME, description: DESCRIPTION, siteName: NAME, type: "website" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0c1130" }],
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} scroll-pt-24 scheme-light-dark motion-safe:scroll-smooth`} data-scroll-behavior="smooth">
      <body className="bg-page font-sans text-base/relaxed text-ink antialiased">
        <a href="#content" className="absolute -left-[9999px] z-50 rounded-lg bg-white px-4 py-3 text-[#10163a] focus:top-4 focus:left-4">Skip to the content</a>
        <Header />
        <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
