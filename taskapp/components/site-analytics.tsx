"use client"

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"

/** Counts the page, never the query: it holds the ids of what is open. */
function pageOnly(event: BeforeSendEvent): BeforeSendEvent {
  const { origin, pathname } = new URL(event.url)
  return { ...event, url: `${origin}${pathname}` }
}

export function SiteAnalytics() {
  return <Analytics beforeSend={pageOnly} />
}
