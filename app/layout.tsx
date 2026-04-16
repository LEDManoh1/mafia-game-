import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SocketProvider } from "@/lib/socket-context";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mafia - Social Deduction Game",
  description: "A full-stack multiplayer Mafia game.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body className={`${inter.className} bg-slate-950 text-slate-100 min-h-screen`}>
        <SocketProvider>
          {children}
          <Toaster position="top-center" />
        </SocketProvider>
      </body>
    </html>
  );
}
