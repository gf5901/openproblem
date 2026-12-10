import { createContext, type ReactNode, useContext } from 'react'

export type ToastTone = 'success' | 'error' | 'info'
export type ToastInput = { title: ReactNode; description?: ReactNode; tone?: ToastTone }

export const ToastContext = createContext<((t: ToastInput) => void) | null>(null)

/** Returns `toast({ title, description?, tone? })`. Needs a <ToastProvider> above. */
export function useToast() {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast needs a <ToastProvider> above it')
  return toast
}
