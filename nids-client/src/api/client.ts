import type { AttackType, PredictResponse, SimulateResponse } from '../types'

const API_BASE = '' // use Vite proxy for /api

export async function apiHealth(): Promise<{ status: string; model_loaded: boolean }> {
    const res = await fetch(`${API_BASE}/api/health`)
    if (!res.ok) throw new Error(`Health check failed: ${res.status}`)
    return res.json()
}

export async function predict(features: Record<string, unknown>): Promise<PredictResponse> {
    const res = await fetch(`${API_BASE}/api/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(features),
    })
    if (!res.ok) throw new Error(`Predict failed: ${res.status}`)
    return res.json()
}

export async function simulate(type: AttackType, intensity?: number): Promise<SimulateResponse> {
    const res = await fetch(`${API_BASE}/api/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, intensity }),
    })
    if (!res.ok) throw new Error(`Simulate failed: ${res.status}`)
    return res.json()
}
