import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import { BridgeProvider } from "@/components/bridge-provider";
import { SyncKeeper } from "@/components/sync-keeper";
import { Toaster } from "@/components/ui/sonner";
import { ModeProvider } from "@/components/mode-provider";
import { AppChrome } from "@/components/app-chrome";
import { GmProvider } from "@/components/gm-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { CharacterProvider } from "@/components/character-provider";

const appName = "Roll & Rune";

export const metadata: Metadata = {
  title: appName,
  description: appName,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={cn("font-sans")}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#F2F4F0" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'system' || !theme) {
                    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  if (theme === 'dark') {
                    document.documentElement.setAttribute('data-theme', 'dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-dvh bg-background">
        <BridgeProvider />
        <SyncKeeper />
        <ThemeProvider>
          <CharacterProvider>
            <ModeProvider>
              <GmProvider>
                <AppChrome>{children}</AppChrome>
              </GmProvider>
            </ModeProvider>
          </CharacterProvider>
        </ThemeProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
