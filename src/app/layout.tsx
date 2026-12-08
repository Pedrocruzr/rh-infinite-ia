import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ClarityScript } from "@/components/clarity-script";

export const metadata: Metadata = {
  metadataBase: new URL("https://app.stackercompany.com.br"),
  title: "Stacker RH",
  description: "Inteligência Organizacional & Gestão Estratégica",
  openGraph: {
    title: "Stacker RH",
    description: "Inteligência Organizacional & Gestão Estratégica",
    url: "https://app.stackercompany.com.br",
    siteName: "Stacker RH",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/brand/og-icon-small.png",
        width: 200,
        height: 200,
        alt: "Stacker RH",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Stacker RH",
    description: "Inteligência Organizacional & Gestão Estratégica",
    images: ["/brand/og-icon-small.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <ClarityScript />
      </body>
    </html>
  );
}
