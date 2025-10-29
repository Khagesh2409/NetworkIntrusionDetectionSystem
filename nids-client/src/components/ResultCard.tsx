import type { PredictResponse, SimulateResponse } from '../types'

export default function ResultCard({ data, threshold }: { data: PredictResponse | SimulateResponse | null, threshold?: number }) {
    if (!data) return null
    const isAttack = data.label === 1
    const uiAttack = typeof threshold === 'number' ? data.prob_attack >= threshold : isAttack
    return (
        <div className={`p-4 rounded-xl border-2 transition-all duration-300 overflow-hidden ${uiAttack ? 'border-red-400 bg-gradient-to-br from-red-50 via-red-50 to-red-100 dark:from-red-950/40 dark:via-red-950/30 dark:to-red-900/20 shadow-lg shadow-red-500/10' : 'border-emerald-400 bg-gradient-to-br from-emerald-50 via-emerald-50 to-emerald-100 dark:from-emerald-950/40 dark:via-emerald-950/30 dark:to-emerald-900/20 shadow-lg shadow-emerald-500/10'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-lg font-semibold">Result</h3>
                <div className="flex items-center gap-2 flex-nowrap">
                    <span className={`px-3 py-1 rounded-lg text-sm font-semibold shadow-md transition-all w-[132px] sm:w-[140px] text-center whitespace-nowrap ${isAttack ? 'bg-gradient-to-br from-red-600 to-red-700 text-white' : 'bg-gradient-to-br from-emerald-600 to-emerald-700 text-white'}`}>Model: {isAttack ? 'Attack' : 'Normal'}</span>
                    {typeof threshold === 'number' && (
                        <span className={`px-3 py-1 rounded-lg text-sm font-semibold shadow-md transition-all w-[132px] sm:w-[140px] text-center whitespace-nowrap ${uiAttack ? 'bg-gradient-to-br from-red-600 to-red-700 text-white' : 'bg-gradient-to-br from-emerald-600 to-emerald-700 text-white'}`}>Decision: {uiAttack ? 'Attack' : 'Normal'}</span>
                    )}
                </div>
            </div>
            {'type' in (data as any) && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 capitalize">Simulation type: <span className="font-semibold">{(data as SimulateResponse).type}</span></p>
            )}
            <p className="mt-3 text-sm flex items-baseline gap-2">
                <span>Probability of attack:</span>
                <span className="text-2xl font-bold">{(data.prob_attack * 100).toFixed(2)}%</span>
                {typeof threshold === 'number' && (<span className="text-xs text-zinc-500 ml-1">(threshold {(threshold * 100).toFixed(0)}%)</span>)}
            </p>
        </div>
    )
}
