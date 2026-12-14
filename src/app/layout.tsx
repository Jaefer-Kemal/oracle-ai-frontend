import type { Metadata } from "next";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/literata";
import SecurityProvider from "@/components/providers/SecurityProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oracle AI — answers from your company's documents",
  description:
    "Upload your company's documents and get a chat assistant that answers customers from them, in their language. Built by Jaefer Kemal.",
};

// Applies the saved light/dark choice before the first paint, so pages don't flash.
const themeScript = `try{if(localStorage.getItem("oracle_theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="h-full bg-background text-on-background" suppressHydrationWarning>
        <SecurityProvider>{children}</SecurityProvider>
      </body>
    </html>
  );
}
