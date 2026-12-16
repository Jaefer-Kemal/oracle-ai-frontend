import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/noto-sans-ethiopic";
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
        {/* Only the icons the app uses (about 10 KB instead of the 1 MB full set). Add a name here when you use a new icon. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=account_circle,add,arrow_back,chat,check_circle,chevron_left,chevron_right,close,content_copy,dark_mode,delete,delete_forever,description,error,expand_less,expand_more,format_quote,forum,help,home,info,light_mode,login,logout,menu,menu_book,note_add,notifications,notifications_none,person,public,refresh,restore_from_trash,search,search_off,send,settings,space_dashboard,tune,visibility,warning&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="h-full bg-background text-on-background" suppressHydrationWarning>
        <SecurityProvider>{children}</SecurityProvider>
      </body>
    </html>
  );
}
