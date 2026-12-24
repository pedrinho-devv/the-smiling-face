import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { AppProvider } from "@/components/app-provider";
import { BottomNav } from "@/components/bottom-nav";
import { LenisProvider } from "@/components/lenis-provider";
import { StoryProvider } from "@/components/story-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jakarta",
});

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: "the smiling face",
  description:
    "Rede social de versos: solte no varal, guarde na gaveta e sorria junto.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${jakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <meta property="og:title" content="the smiling face" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="min-h-full">
        <TooltipProvider>
          <LenisProvider>
            <AppProvider>
              <StoryProvider>
                <div className="mx-auto min-h-dvh w-full max-w-[440px] px-4 pb-36 pt-6 md:max-w-[560px]">
                  {children}
                </div>
                <BottomNav />
              </StoryProvider>
            </AppProvider>
          </LenisProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
