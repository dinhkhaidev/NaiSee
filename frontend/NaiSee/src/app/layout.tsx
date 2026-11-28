import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Inter, JetBrains_Mono, Oswald, Roboto } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { CivicHeader } from "@/components/navigation/CivicHeader";
import { CivicFooter } from "@/components/navigation/CivicFooter";
import { CitizenBottomNav } from "@/components/navigation/CitizenBottomNav";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const civicBody = Inter({ variable: "--font-civic-body", subsets: ["latin", "vietnamese"], display: "swap", preload: false });
const civicNav = Roboto({ variable: "--font-civic-nav", subsets: ["latin", "vietnamese"], display: "swap", preload: false });
const civicHeading = Oswald({ variable: "--font-civic-heading", subsets: ["latin", "vietnamese"], weight: "600", display: "swap", preload: false });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "NaiSee — Nền Tảng Phản Ánh Hiện Trường Đô Thị Thông Minh",
  description:
    "Một chạm kết nối cộng đồng. Một thay đổi cho khu phố. Nền tảng phản ánh hiện trường, phân loại AI và giám sát minh bạch tại Tỉnh Đồng Nai & Phường Trấn Biên.",
  keywords: [
    "NaiSee",
    "Smart City",
    "Trấn Biên",
    "Đồng Nai",
    "Civic Tech",
    "Phản ánh hiện trường",
    "Đô thị thông minh",
  ],
  authors: [{ name: "NaiSee Civic Tech Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${jetbrainsMono.variable} ${civicBody.variable} ${civicNav.variable} ${civicHeading.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">
        <ThemeProvider>
          <AuthProvider>
            <CivicHeader />
            {children}
            <CivicFooter />
            <CitizenBottomNav />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
