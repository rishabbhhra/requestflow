import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RequestFlow — Controlled Request Management",
  description:
    "Role-based request management application with backend-enforced status workflow and Zod validation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
