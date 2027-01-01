import type { Metadata } from "next"
import type React from "react"
import { Inter } from "next/font/google"
import { preconnect } from "react-dom"
import { SiteAnalytics } from "@/components/site-analytics"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

const DESCRIPTION = "Tasks, projects and teammates on one board. Try the demo, no sign-up."
const API = process.env.NEXT_PUBLIC_API_URL

export const metadata: Metadata = {
  metadataBase: new URL("https://taskify.rayyanoumlil.com"),
  title: "Taskify",
  description: DESCRIPTION,
  openGraph: { title: "Taskify", description: DESCRIPTION, url: "/", siteName: "Taskify", type: "website" },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Opens the connection to the API while the page is still loading its scripts.
  if (API) preconnect(new URL(API).origin, { crossOrigin: "anonymous" })
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        {process.env.VERCEL && <SiteAnalytics />}
      </body>
    </html>
  )
}
