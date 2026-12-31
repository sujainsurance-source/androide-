import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orbit OS — DroidCloud",
  description: "A mobile-first personal cloud operating system experience.",
  applicationName: "Orbit OS",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Orbit OS", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#101326",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
