import "./globals.css";
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppProvider } from "@/context/AppContext";
import AppHeader from "@/components/layout/AppHeader";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "YÖK Tercih Asistanı",
  description:
    "YÖK Atlas verileriyle üniversite programlarını karşılaştırın ve tercih listenizi hazırlayın.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="tr"
      className={`h-full ${bricolage.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-full bg-[var(--bg-base)] text-[var(--text-primary)] antialiased">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <AppHeader />
            <div className="flex-1">{children}</div>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
