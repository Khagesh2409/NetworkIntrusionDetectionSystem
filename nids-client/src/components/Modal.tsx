import { useEffect } from 'react'
import type { ReactNode } from 'react'

export default function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
    useEffect(() => {
        function onEsc(e: KeyboardEvent) {
            if (e.key === 'Escape') onClose()
        }
        if (open) document.addEventListener('keydown', onEsc)
        return () => document.removeEventListener('keydown', onEsc)
    }, [open, onClose])

    if (!open) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-zinc-900 rounded-xl border shadow-2xl max-w-3xl w-[92vw] max-h-[80vh] overflow-auto p-5 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <button className="text-sm px-3 py-1.5 rounded-md border hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors font-medium" onClick={onClose}>Close</button>
                </div>
                {children}
            </div>
        </div>
    )
}
