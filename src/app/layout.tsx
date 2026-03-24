import type { Metadata } from "next";
import { Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const notoSerifKR = Noto_Serif_KR({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Inner Tempo — 감정을 읽는 시간",
  description:
    "하루의 감정과 몸 상태, 생각을 정리하고 스스로 회복력을 키우도록 돕는 AI 감정 대시보드",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${notoSerifKR.variable} antialiased`}>{children}</body>
    </html>
  );
}
