export type AttackType = 'normal' | 'dos' | 'probe' | 'r2l' | 'u2r'

export interface PredictResponse {
    ok: boolean
    label: 0 | 1
    prob_attack: number
}

export interface SimulateResponse extends PredictResponse {
    type: AttackType
    intensity?: number
    features: Record<string, unknown>
}

export interface LogEvent {
    id: string
    ts: number
    type: AttackType
    intensity: number
    res?: SimulateResponse
    error?: string
}
