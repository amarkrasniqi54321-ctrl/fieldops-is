import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "FieldOps",
  description: "Pregledna obravnava okvar opreme.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="sl">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
