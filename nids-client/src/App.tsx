import { useEffect, useRef, useState } from 'react'
import './App.css'
import { apiHealth, simulate } from './api/client'
import Controls from './components/Controls'
import ResultCard from './components/ResultCard'
import StreamControls from './components/StreamControls'
import Modal from './components/Modal'
import type { AttackType, LogEvent, SimulateResponse } from './types'

export default function App() {
  const [health, setHealth] = useState<{ status: string; model_loaded: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<SimulateResponse | null>(null)
  const [log, setLog] = useState<LogEvent[]>([])
  const [intensity, setIntensity] = useState<number>(1)
  const [threshold, setThreshold] = useState<number>(0.5) // UI decision threshold
  const [selected, setSelected] = useState<LogEvent | null>(null)
  const timersRef = useRef<Record<AttackType, number>>({} as Record<AttackType, number>)
  const [running, setRunning] = useState<Record<AttackType, boolean>>({ normal: false, dos: false, probe: false, r2l: false, u2r: false })
  const intensityRef = useRef(intensity)

  useEffect(() => {
    apiHealth().then(h => setHealth(h)).catch(() => setHealth(null))
  }, [])

  useEffect(() => { intensityRef.current = intensity }, [intensity])

  async function handleSimulate(type: AttackType, intensity: number) {
    try {
      setBusy(true)
      const res = await simulate(type, intensity)
      setResult(res)
      const ev: LogEvent = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), type, intensity: res.intensity ?? intensity, res }
      setLog(prev => [ev, ...prev].slice(0, 200))
    } catch (e: any) {
      const ev: LogEvent = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), type, intensity, error: e?.message ?? String(e) }
      setLog(prev => [ev, ...prev].slice(0, 200))
    } finally {
      setBusy(false)
    }
  }

  function startStream(type: AttackType) {
    if (timersRef.current[type]) return
    const id = window.setInterval(async () => {
      try {
        const res = await simulate(type, intensityRef.current)
        setResult(res)
        const ev: LogEvent = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), type, intensity: res.intensity ?? intensityRef.current, res }
        setLog(prev => [ev, ...prev].slice(0, 200))
      } catch (e: any) {
        const ev: LogEvent = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), type, intensity: intensityRef.current, error: e?.message ?? String(e) }
        setLog(prev => [ev, ...prev].slice(0, 200))
      }
    }, 1000)
    timersRef.current[type] = id
    setRunning(prev => ({ ...prev, [type]: true }))
  }

  function stopStream(type: AttackType) {
    const id = timersRef.current[type]
    if (id) {
      window.clearInterval(id)
      delete timersRef.current[type]
    }
    setRunning(prev => ({ ...prev, [type]: false }))
  }

  useEffect(() => {
    return () => {
      // cleanup on unmount
      Object.values(timersRef.current).forEach((id) => window.clearInterval(id))
      timersRef.current = {} as Record<AttackType, number>
    }
  }, [])

  return (
    <div className="h-screen overflow-hidden bg-gradient-to-br from-zinc-50 via-zinc-100 to-zinc-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 text-zinc-900 dark:text-zinc-50">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-lg shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 py-2.5 flex items-center justify-between">
          <h1 className="text-lg font-semibold bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">Network Intrusion Detection & Prevention — Demo</h1>
          <div className="text-xs text-zinc-600 dark:text-zinc-300">
            {health ? (
              <span className={health.model_loaded ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'}>
                API: {health.status} • model: {health.model_loaded ? 'loaded' : 'unavailable'}
              </span>
            ) : (
              <span className="text-amber-600 font-medium">API: unknown</span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 py-4 h-[calc(100vh-52px)] overflow-hidden grid grid-cols-[360px_1.4fr_0.9fr] gap-4">
        <div className="flex flex-col gap-3 overflow-hidden">
          <div className="p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60 shadow-sm">
            <h2 className="text-base font-semibold mb-3">Global settings</h2>
            <div className="mb-4">
              <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Aggressiveness</label>
              <div className="flex items-center gap-3 mt-2">
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.25}
                  value={intensity}
                  onChange={(e) => setIntensity(parseFloat(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <span className="w-14 text-right text-sm font-semibold text-blue-600">{intensity.toFixed(2)}x</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-1.5">Used by both single events and streams.</p>
            </div>
            <div>
              <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Decision threshold</label>
              <div className="flex items-center gap-3 mt-2">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={threshold}
                  onChange={(e) => setThreshold(parseFloat(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <span className="w-14 text-right text-sm font-semibold text-blue-600">{(threshold * 100).toFixed(0)}%</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-1.5">Affects only the UI decision badge.</p>
            </div>
          </div>
          <div className="p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60 shadow-sm">
            <Controls onSimulate={handleSimulate} busy={busy} intensity={intensity} />
          </div>
        </div>

        {/* Center column: Live log */}
        <div className="p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">Live log</h2>
            <button className="text-xs px-3 py-1 rounded-md border hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors font-medium" onClick={() => setLog([])}>Clear</button>
          </div>
          <div className="text-xs font-mono space-y-1 h-[calc(100%-36px)] overflow-auto scrollbar-hide">
            {log.length === 0 ? (
              <p className="text-zinc-500">No events yet.</p>
            ) : (
              log.map((ev) => {
                const time = new Date(ev.ts).toLocaleTimeString()
                const prob = ev.res ? `${(ev.res.prob_attack * 100).toFixed(1)}%` : '—'
                const uiAttack = ev.res ? ev.res.prob_attack >= threshold : undefined
                const label = ev.res ? (uiAttack ? 'Attack' : 'Normal') : 'Error'
                const labelColor = ev.res ? (uiAttack ? 'text-red-500' : 'text-emerald-500') : 'text-amber-500'
                return (
                  <div key={ev.id} className="flex items-center justify-between gap-2 py-1 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/30 rounded px-1 -mx-1 transition-colors">
                    <div className={labelColor}>
                      • <span className="text-zinc-500">{time}</span> → <span className="font-semibold">{ev.type}</span> <span className="text-zinc-400">({ev.intensity.toFixed(2)}x)</span> → {label} {ev.error ? `• ${ev.error}` : ''} {ev.res ? `• prob=${prob}` : ''}
                    </div>
                    <div>
                      {ev.res && (
                        <button className="px-2 py-0.5 rounded border text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors" onClick={() => setSelected(ev)}>View</button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right column: Latest result (top) + Streams (bottom) */}
        <div className="flex flex-col gap-3 overflow-visible">
          <div className="p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60 shadow-sm">
            <h2 className="text-base font-semibold mb-3">Latest result</h2>
            <ResultCard data={result} threshold={threshold} />
            {!result && <p className="text-[11px] text-zinc-500">No results yet. Send an event or start a stream.</p>}
          </div>
          <div className="p-4 rounded-lg border bg-white/70 dark:bg-zinc-900/60 shadow-sm">
            <StreamControls
              running={running}
              onStart={startStream}
              onStop={stopStream}
              onStartAll={() => ['normal', 'dos', 'probe', 'r2l', 'u2r'].forEach(t => startStream(t as any))}
              onStopAll={() => ['normal', 'dos', 'probe', 'r2l', 'u2r'].forEach(t => stopStream(t as any))}
            />
          </div>
        </div>
      </main>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `Event details — ${new Date(selected.ts).toLocaleTimeString()} (${selected.type})` : ''}>
        {selected?.res ? (
          <div className="space-y-4">
            <div className="text-sm">
              <div>Type: <b className="capitalize">{selected.type}</b></div>
              <div>Intensity: <b>{selected.intensity.toFixed(2)}x</b></div>
              <div>Model label: <b>{selected.res.label === 1 ? 'Attack' : 'Normal'}</b></div>
              <div>Probability of attack: <b>{(selected.res.prob_attack * 100).toFixed(2)}%</b></div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Payload features</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                {Object.entries(selected.res.features as Record<string, unknown>).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <span className="text-zinc-600 dark:text-zinc-300">{k}</span>
                    <span className="font-mono">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-red-600">{selected?.error ?? 'No details available'}</div>
        )}
      </Modal>
    </div>
  )
}
