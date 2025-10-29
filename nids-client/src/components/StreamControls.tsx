import { useMemo } from 'react'
import type { AttackType } from '../types'

interface Props {
    running: Record<AttackType, boolean>
    onStart: (type: AttackType) => void
    onStop: (type: AttackType) => void
    onStartAll?: () => void
    onStopAll?: () => void
}

const ATTACKS: AttackType[] = ['normal', 'dos', 'probe', 'r2l', 'u2r']

export default function StreamControls({ running, onStart, onStop, onStartAll, onStopAll }: Props) {
    const anyRunning = useMemo(() => ATTACKS.some(a => running[a]), [running])
    return (
        <div className="overflow-visible">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-semibold">Real-time streams</h2>
                <div className="flex items-center gap-2 flex-wrap">
                    {onStartAll && <button className="text-xs px-2.5 py-1 rounded-md border hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/30 transition-all font-medium" onClick={onStartAll}>Start all</button>}
                    {onStopAll && <button className="text-xs px-2.5 py-1 rounded-md border hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/30 transition-all font-medium" onClick={onStopAll}>Stop all</button>}
                    <span className={`text-xs font-medium shrink-0 ${anyRunning ? 'text-emerald-600' : 'text-zinc-500'}`}>{anyRunning ? '● Running' : '○ Stopped'}</span>
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ATTACKS.map((a) => {
                    const isRunning = !!running[a]
                    return (
                        <div key={a} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-lg border px-3 py-2 bg-gradient-to-br from-zinc-50/80 to-zinc-100/50 dark:from-zinc-900/40 dark:to-zinc-800/20">
                            <span className="capitalize text-sm flex items-center gap-2 font-medium min-w-0">
                                <span className={`inline-block w-2 h-2 rounded-full transition-all ${isRunning ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50 animate-pulse' : 'bg-zinc-400'}`} />
                                <span className="truncate">{a}</span>
                            </span>
                            {isRunning ? (
                                <button className="text-xs px-3 py-1 rounded-md bg-gradient-to-br from-red-600 to-red-700 text-white hover:from-red-700 hover:to-red-800 transition-all shadow-sm font-medium shrink-0" onClick={() => onStop(a)}>Stop</button>
                            ) : (
                                <button className="text-xs px-3 py-1 rounded-md bg-gradient-to-br from-emerald-600 to-emerald-700 text-white hover:from-emerald-700 hover:to-emerald-800 transition-all shadow-sm font-medium shrink-0" onClick={() => onStart(a)}>Start</button>
                            )}
                        </div>
                    )
                })}
            </div>
            <p className="text-[11px] text-zinc-500 mt-3">Each stream sends one event per second. Streams use the global aggressiveness value.</p>
        </div>
    )
}
