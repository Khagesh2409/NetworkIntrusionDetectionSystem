import { useState } from 'react'
import type { AttackType } from '../types'

interface Props {
    onSimulate: (type: AttackType, intensity: number) => void
    busy?: boolean
    intensity: number
}

const ATTACKS: AttackType[] = ['normal', 'dos', 'probe', 'r2l', 'u2r']

export default function Controls({ onSimulate, busy, intensity }: Props) {
    const [selected, setSelected] = useState<AttackType>('normal')

    return (
        <div>
            <h2 className="text-base font-semibold mb-3">Single traffic event</h2>
            <div className="flex flex-wrap gap-2">
                {ATTACKS.map(a => (
                    <button
                        key={a}
                        onClick={() => setSelected(a)}
                        className={`px-3 py-1.5 rounded-lg border text-sm capitalize transition-all duration-200 font-medium ${selected === a ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-105' : 'bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:scale-105'}`}
                        disabled={busy}
                    >
                        {a}
                    </button>
                ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
                <button
                    onClick={() => onSimulate(selected, intensity)}
                    disabled={busy}
                    className="px-5 py-2 rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-700 text-white font-medium disabled:opacity-50 hover:from-emerald-700 hover:to-emerald-800 transition-all duration-200 shadow-md hover:shadow-lg capitalize"
                >
                    {busy ? 'Sending…' : `Send ${selected}`}
                </button>
                <span className="text-xs text-zinc-500">using aggressiveness {intensity.toFixed(2)}x</span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-3">Sends one synthesized NSL‑KDD-like event of the selected type.</p>
        </div>
    )
}
