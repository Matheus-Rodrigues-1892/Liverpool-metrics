import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anfield Analytics | Liverpool FC 2026/27",
  description:
    "Estatísticas do time, desempenho individual com mapas de calor e modelo preditivo para o Liverpool FC na temporada 2026/27.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#0B0E11] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
