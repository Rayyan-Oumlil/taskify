"use client"

import * as Dialog from "@radix-ui/react-dialog"
import type { ReactNode } from "react"

const SHAPES = {
  center: "inset-x-0 bottom-0 max-h-[92vh] rounded-t-2xl md:bottom-auto md:left-1/2 md:right-auto md:top-1/2 md:w-[520px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl",
  side: "inset-x-0 bottom-0 top-24 rounded-t-2xl md:left-auto md:top-0 md:w-[420px] md:rounded-none",
}

export function Modal({ title, onClose, children, shape = "center" }: {
  title: string
  onClose: () => void
  children: ReactNode
  shape?: keyof typeof SHAPES
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-gray-900/25" />
        <Dialog.Content aria-describedby={undefined} className={`fixed z-40 flex flex-col gap-4 overflow-auto bg-white [overflow-wrap:anywhere] [&>*]:flex-none p-6 text-sm shadow-2xl ${SHAPES[shape]}`}>
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close className="ui-ghost">Close</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1.5 font-medium">{label}{children}</label>
}

export function Actions({ submit, onCancel, busy = false }: { submit: string; onCancel: () => void; busy?: boolean }) {
  return (
    <div className="flex justify-end gap-2">
      <button type="button" className="ui-ghost" onClick={onCancel}>Cancel</button>
      <button type="submit" className="ui-btn" disabled={busy}>{submit}</button>
    </div>
  )
}
