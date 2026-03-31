import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "CHDV — Quản lý cho thuê phòng & căn hộ dịch vụ",
  description:
    "Quản lý tòa nhà, phòng, khách thuê, hợp đồng và thanh toán",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8fafc",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        className={`${inter.variable} font-sans antialiased touch-manipulation`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
