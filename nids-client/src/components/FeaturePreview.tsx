import type { SimulateResponse } from '../types'

export default function FeaturePreview({ data }: { data: SimulateResponse | null }) {
    if (!data?.features) return null
    const features = data.features as Record<string, unknown>

    // Order a few interesting keys first for readability
    const priority = ['protocol_type', 'service', 'flag', 'count', 'srv_count', 'same_srv_rate', 'diff_srv_rate', 'serror_rate', 'srv_serror_rate']
    const ordered = Object.keys(features).sort((a, b) => {
        const ia = priority.indexOf(a)
        const ib = priority.indexOf(b)
        if (ia !== -1 && ib !== -1) return ia - ib
        if (ia !== -1) return -1
        if (ib !== -1) return 1
        return a.localeCompare(b)
    })

    return (
        <div className="mt-4 p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Features sent to model</h3>
                <span className="text-xs text-zinc-500">type: {data.type}</span>
            </div>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                {ordered.map((k) => (
                    <div key={k} className="flex justify-between gap-4">
                        <span className="text-zinc-600 dark:text-zinc-300">{k}</span>
                        <span className="font-mono">{String((features as any)[k])}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}
