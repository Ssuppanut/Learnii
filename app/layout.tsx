import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import AppShell from "@/components/AppShell";
import ServiceWorker from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: "Learnii — ภาษาอังกฤษเพื่อการทำงาน",
  description: "แอปเรียนภาษาอังกฤษเพื่อสื่อสารในที่ทำงาน สำหรับคนไทยวัยทำงาน — บทสนทนา ฝึกพูดด้วย AI คลังศัพท์ธุรกิจ และติดตามความก้าวหน้า",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Learnii" },
};

export const viewport: Viewport = {
  themeColor: "#0E7A6E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700;800&display=swap"
        />
      </head>
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
