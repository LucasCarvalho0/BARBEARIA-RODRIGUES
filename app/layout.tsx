import type { Metadata, Viewport } from "next"
import { Manrope } from "next/font/google"
import Script from "next/script"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { PWAInstallPrompt } from "@/components/pwa-install-prompt"
import "./globals.css"

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
})

export const metadata: Metadata = {
  title: "Barbearia Rodrigues | Estilo & Tradicao",
  description:
    "Sistema de agendamento online da Barbearia Rodrigues. Agende seu horario com praticidade e estilo.",
  applicationName: "Barbearia Rodrigues",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Barbearia Rodrigues",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: "#FFD500",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} dark`} suppressHydrationWarning={true}>
      <body className="font-sans antialiased bg-[#050505] text-white" suppressHydrationWarning={true}>
        <div suppressHydrationWarning={true}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange
          >
            <div suppressHydrationWarning={true}>
              {children}
            </div>
            <Toaster richColors position="top-right" />
            <PWAInstallPrompt />
          </ThemeProvider>
        </div>
        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              function registerServiceWorker() {
                navigator.serviceWorker.addEventListener('controllerchange', function() {
                  window.location.reload();
                }, { once: true });

                navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function(registration) {
                  registration.update();
                }).catch(function(error) {
                  console.error('Falha ao registrar o service worker:', error);
                });
              }

              if (document.readyState === 'complete') {
                registerServiceWorker();
              } else {
                window.addEventListener('load', registerServiceWorker, { once: true });
              }
            }
          `}
        </Script>
      </body>
    </html>
  )
}
