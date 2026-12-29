import { Suspense, type ReactNode } from "react"
import { Shell } from "@/components/demo/shell"
import { StoreProvider } from "@/components/demo/store"

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <Shell>
        <Suspense>{children}</Suspense>
      </Shell>
    </StoreProvider>
  )
}
