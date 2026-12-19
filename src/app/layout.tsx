import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "CareBridge | Continuity of Care", description: "A patient-controlled continuity-of-care record demo." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}