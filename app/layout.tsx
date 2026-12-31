import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "DroidCloud — Virtual Android", description: "Secure cloud-hosted Android device dashboard." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
