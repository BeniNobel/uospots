import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "uOSpots",
  description: "Find classrooms with no scheduled class use at uOttawa.",
  icons: {
    icon: { url: "/favicon.png", type: "image/png", sizes: "96x96" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
