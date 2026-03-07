import type { VaultState } from '@modules/vault/vault.types'
import type { AppModule, EventType } from '@shared/constants'

// ── Summary ──

export type StateDistribution = Record<VaultState, number>

export type SummaryResponse = {
    total_words: number
    state_distribution: StateDistribution
    acquisition_rate: number
    accuracy_rate: number
    total_encounters: number
    total_productions: number
    streak_days: number
    active_today: boolean
}

// ── Vault metrics ──

export type StagnantWord = {
    id: string
    term: string
    translation: string
    state: VaultState
    days_in_state: number
    last_activity: string | null
}

export type RecentWord = {
    id: string
    term: string
    translation: string
    state: VaultState
    added_at: string
}

export type VaultMetricsResponse = {
    total_words: number
    state_distribution: StateDistribution
    acquisition_rate: number
    recent_words: RecentWord[]
    stagnant_words: StagnantWord[]
    average_encounters_per_word: number
    average_productions_per_word: number
}

// ── Activity metrics ──

export type DailyActivity = {
    date: string
    encounters: number
    productions: number
    total: number
}

export type ModuleActivity = {
    module: AppModule
    encounters: number
    productions: number
    total: number
}

export type ActivityPeriod = '7d' | '30d' | '90d'

export type ActivityMetricsResponse = {
    period: ActivityPeriod
    daily_activity: DailyActivity[]
    by_module: ModuleActivity[]
    total_events: number
    streak_days: number
    most_active_day: string | null
}

// ── Accuracy metrics ──

export type ErrorTypeCount = {
    error_type: string
    count: number
}

export type ModuleAccuracy = {
    module: AppModule
    total: number
    correct: number
    incorrect: number
    accuracy_rate: number
}

export type AccuracyMetricsResponse = {
    overall_accuracy: number
    total_productions: number
    correct_productions: number
    by_module: ModuleAccuracy[]
    top_errors: ErrorTypeCount[]
    recent_accuracy_trend: { date: string; accuracy: number; total: number }[]
}

// ── Progress metrics ──

export type TransitionEntry = {
    id: string
    vault_id: string
    term: string
    from_state: VaultState
    to_state: VaultState
    created_at: string
}

export type WeeklyProgress = {
    week: string
    transitions: number
    words_acquired: number
    new_words_added: number
}

export type ProgressMetricsResponse = {
    recent_transitions: TransitionEntry[]
    weekly_progress: WeeklyProgress[]
    total_transitions: number
    avg_days_to_acquire: number | null
    words_in_pipeline: number
}

// ── Words ranking ──

export type HardestWord = {
    id: string
    term: string
    translation: string
    state: VaultState
    total_productions: number
    incorrect_productions: number
    error_rate: number
    most_common_error: string | null
}

export type MostPracticedWord = {
    id: string
    term: string
    translation: string
    state: VaultState
    encounters: number
    productions: number
    total_interactions: number
}

export type WordsRankingResponse = {
    hardest_words: HardestWord[]
    most_practiced: MostPracticedWord[]
}

// ── Heatmap ──

export type HeatmapCell = {
    day: number
    hour: number
    count: number
}

export type HeatmapResponse = {
    heatmap: HeatmapCell[]
    most_active_hour: number | null
    most_active_day: number | null
    day_labels: string[]
}

// ── State history (stacked area) ──

export type StateSnapshot = {
    date: string
    New: number
    Receptive: number
    Emerging: number
    Active: number
    Acquired: number
    total: number
}

export type StateHistoryResponse = {
    snapshots: StateSnapshot[]
}

// ── Growth ──

export type GrowthEntry = {
    date: string
    words_added: number
    cumulative: number
}

export type GrowthResponse = {
    daily_growth: GrowthEntry[]
    total_words: number
    avg_words_per_week: number
}
