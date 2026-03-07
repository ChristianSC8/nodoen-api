import { Databases } from 'node-appwrite'
import { VAULT_STATES, type VaultState } from '@modules/vault/vault.types'
import type { AppModule } from '@shared/constants'
import type {
    SummaryResponse,
    StateDistribution,
    VaultMetricsResponse,
    RecentWord,
    StagnantWord,
    ActivityMetricsResponse,
    ActivityPeriod,
    DailyActivity,
    ModuleActivity,
    AccuracyMetricsResponse,
    ModuleAccuracy,
    ErrorTypeCount,
    ProgressMetricsResponse,
    TransitionEntry,
    WeeklyProgress,
    WordsRankingResponse,
    HardestWord,
    MostPracticedWord,
    HeatmapResponse,
    HeatmapCell,
    StateHistoryResponse,
    StateSnapshot,
    GrowthResponse,
    GrowthEntry,
} from './dashboard.types'
import * as repo from './dashboard.repository'

// ── Helpers ──

const toDateString = (iso: string): string => iso.slice(0, 10)

const daysAgo = (days: number): string => {
    const d = new Date()
    d.setDate(d.getDate() - days)
    return d.toISOString()
}

const daysBetween = (a: string, b: string): number => {
    const msPerDay = 86_400_000
    return Math.floor(
        (new Date(b).getTime() - new Date(a).getTime()) / msPerDay
    )
}

const periodToDays = (period: ActivityPeriod): number => {
    switch (period) {
        case '7d': return 7
        case '30d': return 30
        case '90d': return 90
    }
}

const buildStateDistribution = (terms: any[]): StateDistribution => {
    const dist: StateDistribution = {
        New: 0,
        Receptive: 0,
        Emerging: 0,
        Active: 0,
        Acquired: 0,
    }
    for (const t of terms) {
        const state = t.state as VaultState
        if (state in dist) dist[state]++
    }
    return dist
}

const computeStreak = (events: any[]): number => {
    if (events.length === 0) return 0

    const uniqueDays = new Set<string>()
    for (const e of events) {
        uniqueDays.add(toDateString(e.$createdAt))
    }

    const sortedDays = [...uniqueDays].sort().reverse()
    const today = toDateString(new Date().toISOString())
    const yesterday = toDateString(daysAgo(1))

    if (sortedDays[0] !== today && sortedDays[0] !== yesterday) return 0

    let streak = 1
    for (let i = 1; i < sortedDays.length; i++) {
        const diff = daysBetween(sortedDays[i], sortedDays[i - 1])
        if (diff === 1) {
            streak++
        } else {
            break
        }
    }

    return streak
}

// ── Summary ──

export const getSummary = async (
    databases: Databases,
    userId: string
): Promise<SummaryResponse> => {
    const [terms, allEvents] = await Promise.all([
        repo.findAllVaultTerms(databases, userId),
        repo.findAllEvents(databases, userId),
    ])

    const dist = buildStateDistribution(terms)
    const total = terms.length

    const productions = allEvents.filter(e => e.type === 'production')
    const encounters = allEvents.filter(e => e.type === 'encounter')
    const correctProductions = productions.filter(e => e.is_correct === true)

    const today = toDateString(new Date().toISOString())
    const activeToday = allEvents.some(e => toDateString(e.$createdAt) === today)

    return {
        total_words: total,
        state_distribution: dist,
        acquisition_rate: total > 0 ? Math.round((dist.Acquired / total) * 100) : 0,
        accuracy_rate: productions.length > 0
            ? Math.round((correctProductions.length / productions.length) * 100)
            : 0,
        total_encounters: encounters.length,
        total_productions: productions.length,
        streak_days: computeStreak(allEvents),
        active_today: activeToday,
    }
}

// ── Vault metrics ──

export const getVaultMetrics = async (
    databases: Databases,
    userId: string
): Promise<VaultMetricsResponse> => {
    const [terms, transitions] = await Promise.all([
        repo.findAllVaultTerms(databases, userId),
        repo.findAllTransitions(databases, userId),
    ])

    const dist = buildStateDistribution(terms)
    const total = terms.length

    const sorted = [...terms].sort(
        (a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime()
    )

    const recentWords: RecentWord[] = sorted.slice(0, 10).map(t => ({
        id: t.$id,
        term: t.term,
        translation: t.translation,
        state: t.state,
        added_at: t.$createdAt,
    }))

    const now = new Date()
    const STAGNANT_DAYS = 14

    const transitionsByVault = new Map<string, string>()
    for (const tr of transitions) {
        if (!transitionsByVault.has(tr.vault_id)) {
            transitionsByVault.set(tr.vault_id, tr.$createdAt)
        }
    }

    const stagnantWords: StagnantWord[] = terms
        .filter(t => t.state !== 'Acquired')
        .map(t => {
            const lastTransition = transitionsByVault.get(t.$id)
            const lastActivity = lastTransition || t.last_encounter || t.last_production || t.$createdAt
            const days = daysBetween(lastActivity, now.toISOString())
            return {
                id: t.$id,
                term: t.term,
                translation: t.translation,
                state: t.state as VaultState,
                days_in_state: days,
                last_activity: lastActivity,
            }
        })
        .filter(w => w.days_in_state >= STAGNANT_DAYS)
        .sort((a, b) => b.days_in_state - a.days_in_state)
        .slice(0, 15)

    const totalEncounters = terms.reduce((s, t) => s + (t.encounter_count || 0), 0)
    const totalProductions = terms.reduce((s, t) => s + (t.production_count || 0), 0)

    return {
        total_words: total,
        state_distribution: dist,
        acquisition_rate: total > 0 ? Math.round((dist.Acquired / total) * 100) : 0,
        recent_words: recentWords,
        stagnant_words: stagnantWords,
        average_encounters_per_word: total > 0 ? Math.round((totalEncounters / total) * 10) / 10 : 0,
        average_productions_per_word: total > 0 ? Math.round((totalProductions / total) * 10) / 10 : 0,
    }
}

// ── Activity metrics ──

export const getActivityMetrics = async (
    databases: Databases,
    userId: string,
    period: ActivityPeriod = '30d'
): Promise<ActivityMetricsResponse> => {
    const days = periodToDays(period)
    const since = daysAgo(days)

    const events = await repo.findEventsSince(databases, userId, since)

    // Daily activity
    const dailyMap = new Map<string, { encounters: number; productions: number }>()

    for (let i = 0; i < days; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const key = toDateString(d.toISOString())
        dailyMap.set(key, { encounters: 0, productions: 0 })
    }

    for (const e of events) {
        const day = toDateString(e.$createdAt)
        const entry = dailyMap.get(day)
        if (entry) {
            if (e.type === 'encounter') entry.encounters++
            else entry.productions++
        }
    }

    const dailyActivity: DailyActivity[] = [...dailyMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({
            date,
            encounters: data.encounters,
            productions: data.productions,
            total: data.encounters + data.productions,
        }))

    // By module
    const moduleMap = new Map<string, { encounters: number; productions: number }>()
    for (const e of events) {
        const mod = e.module as string
        if (!moduleMap.has(mod)) moduleMap.set(mod, { encounters: 0, productions: 0 })
        const entry = moduleMap.get(mod)!
        if (e.type === 'encounter') entry.encounters++
        else entry.productions++
    }

    const byModule: ModuleActivity[] = [...moduleMap.entries()].map(([module, data]) => ({
        module: module as AppModule,
        encounters: data.encounters,
        productions: data.productions,
        total: data.encounters + data.productions,
    }))

    // Most active day
    let mostActiveDay: string | null = null
    let maxEvents = 0
    for (const d of dailyActivity) {
        if (d.total > maxEvents) {
            maxEvents = d.total
            mostActiveDay = d.date
        }
    }

    return {
        period,
        daily_activity: dailyActivity,
        by_module: byModule,
        total_events: events.length,
        streak_days: computeStreak(events),
        most_active_day: maxEvents > 0 ? mostActiveDay : null,
    }
}

// ── Accuracy metrics ──

export const getAccuracyMetrics = async (
    databases: Databases,
    userId: string,
    period: ActivityPeriod = '30d'
): Promise<AccuracyMetricsResponse> => {
    const days = periodToDays(period)
    const since = daysAgo(days)

    const events = await repo.findEventsSince(databases, userId, since)
    const productions = events.filter(e => e.type === 'production')
    const correct = productions.filter(e => e.is_correct === true)
    const incorrect = productions.filter(e => e.is_correct === false)

    // By module
    const moduleMap = new Map<string, { total: number; correct: number; incorrect: number }>()
    for (const p of productions) {
        const mod = p.module as string
        if (!moduleMap.has(mod)) moduleMap.set(mod, { total: 0, correct: 0, incorrect: 0 })
        const entry = moduleMap.get(mod)!
        entry.total++
        if (p.is_correct === true) entry.correct++
        else if (p.is_correct === false) entry.incorrect++
    }

    const byModule: ModuleAccuracy[] = [...moduleMap.entries()].map(([module, data]) => ({
        module: module as AppModule,
        total: data.total,
        correct: data.correct,
        incorrect: data.incorrect,
        accuracy_rate: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
    }))

    // Top error types
    const errorCounts = new Map<string, number>()
    for (const p of incorrect) {
        if (p.error_type) {
            errorCounts.set(p.error_type, (errorCounts.get(p.error_type) || 0) + 1)
        }
    }

    const topErrors: ErrorTypeCount[] = [...errorCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([error_type, count]) => ({ error_type, count }))

    // Daily accuracy trend
    const dailyProd = new Map<string, { correct: number; total: number }>()
    for (const p of productions) {
        const day = toDateString(p.$createdAt)
        if (!dailyProd.has(day)) dailyProd.set(day, { correct: 0, total: 0 })
        const entry = dailyProd.get(day)!
        entry.total++
        if (p.is_correct === true) entry.correct++
    }

    const recentAccuracyTrend = [...dailyProd.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({
            date,
            accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
            total: data.total,
        }))

    return {
        overall_accuracy: productions.length > 0
            ? Math.round((correct.length / productions.length) * 100)
            : 0,
        total_productions: productions.length,
        correct_productions: correct.length,
        by_module: byModule,
        top_errors: topErrors,
        recent_accuracy_trend: recentAccuracyTrend,
    }
}

// ── Progress metrics ──

export const getProgressMetrics = async (
    databases: Databases,
    userId: string
): Promise<ProgressMetricsResponse> => {
    const [terms, transitions, recentTransResult] = await Promise.all([
        repo.findAllVaultTerms(databases, userId),
        repo.findAllTransitions(databases, userId),
        repo.findRecentTransitions(databases, userId, 20),
    ])

    const termMap = new Map<string, any>()
    for (const t of terms) {
        termMap.set(t.$id, t)
    }

    // Recent transitions with term name
    const recentTransitions: TransitionEntry[] = recentTransResult.documents.map(tr => {
        const term = termMap.get(tr.vault_id)
        return {
            id: tr.$id,
            vault_id: tr.vault_id,
            term: term?.term || 'unknown',
            from_state: tr.from_state,
            to_state: tr.to_state,
            created_at: tr.$createdAt,
        }
    })

    // Weekly progress
    const weekMap = new Map<string, { transitions: number; acquired: number; added: number }>()

    const getWeekKey = (iso: string): string => {
        const d = new Date(iso)
        const day = d.getDay()
        const diff = d.getDate() - day + (day === 0 ? -6 : 1)
        const monday = new Date(d.setDate(diff))
        return toDateString(monday.toISOString())
    }

    for (const tr of transitions) {
        const week = getWeekKey(tr.$createdAt)
        if (!weekMap.has(week)) weekMap.set(week, { transitions: 0, acquired: 0, added: 0 })
        const entry = weekMap.get(week)!
        entry.transitions++
        if (tr.to_state === 'Acquired') entry.acquired++
    }

    for (const t of terms) {
        const week = getWeekKey(t.$createdAt)
        if (!weekMap.has(week)) weekMap.set(week, { transitions: 0, acquired: 0, added: 0 })
        weekMap.get(week)!.added++
    }

    const weeklyProgress: WeeklyProgress[] = [...weekMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12)
        .map(([week, data]) => ({
            week,
            transitions: data.transitions,
            words_acquired: data.acquired,
            new_words_added: data.added,
        }))

    // Average days to acquire
    const acquiredTerms = terms.filter(t => t.state === 'Acquired')
    let avgDaysToAcquire: number | null = null

    if (acquiredTerms.length > 0) {
        const acquireTransitions = transitions.filter(tr => tr.to_state === 'Acquired')
        const acquireMap = new Map<string, string>()
        for (const tr of acquireTransitions) {
            acquireMap.set(tr.vault_id, tr.$createdAt)
        }

        let totalDays = 0
        let count = 0
        for (const t of acquiredTerms) {
            const acquiredAt = acquireMap.get(t.$id)
            if (acquiredAt) {
                totalDays += daysBetween(t.$createdAt, acquiredAt)
                count++
            }
        }

        if (count > 0) {
            avgDaysToAcquire = Math.round(totalDays / count)
        }
    }

    // Words in pipeline (not New, not Acquired)
    const inPipeline = terms.filter(
        t => t.state !== 'New' && t.state !== 'Acquired'
    ).length

    return {
        recent_transitions: recentTransitions,
        weekly_progress: weeklyProgress,
        total_transitions: transitions.length,
        avg_days_to_acquire: avgDaysToAcquire,
        words_in_pipeline: inPipeline,
    }
}

// ── Words ranking ──

export const getWordsRanking = async (
    databases: Databases,
    userId: string
): Promise<WordsRankingResponse> => {
    const [terms, allEvents] = await Promise.all([
        repo.findAllVaultTerms(databases, userId),
        repo.findAllEvents(databases, userId),
    ])

    const termMap = new Map<string, any>()
    for (const t of terms) {
        termMap.set(t.$id, t)
    }

    // Hardest words: highest error rate with at least 2 productions
    const prodByVault = new Map<string, { total: number; incorrect: number; errors: Map<string, number> }>()
    for (const e of allEvents) {
        if (e.type !== 'production') continue
        if (!prodByVault.has(e.vault_id)) {
            prodByVault.set(e.vault_id, { total: 0, incorrect: 0, errors: new Map() })
        }
        const entry = prodByVault.get(e.vault_id)!
        entry.total++
        if (e.is_correct === false) {
            entry.incorrect++
            if (e.error_type) {
                entry.errors.set(e.error_type, (entry.errors.get(e.error_type) || 0) + 1)
            }
        }
    }

    const hardestWords: HardestWord[] = [...prodByVault.entries()]
        .filter(([_, data]) => data.total >= 2 && data.incorrect > 0)
        .map(([vaultId, data]) => {
            const term = termMap.get(vaultId)
            const topError = [...data.errors.entries()].sort((a, b) => b[1] - a[1])[0]
            return {
                id: vaultId,
                term: term?.term || 'unknown',
                translation: term?.translation || '',
                state: (term?.state || 'New') as VaultState,
                total_productions: data.total,
                incorrect_productions: data.incorrect,
                error_rate: Math.round((data.incorrect / data.total) * 100),
                most_common_error: topError ? topError[0] : null,
            }
        })
        .sort((a, b) => b.error_rate - a.error_rate)
        .slice(0, 15)

    // Most practiced: highest total interactions
    const interactionsByVault = new Map<string, { encounters: number; productions: number }>()
    for (const e of allEvents) {
        if (!interactionsByVault.has(e.vault_id)) {
            interactionsByVault.set(e.vault_id, { encounters: 0, productions: 0 })
        }
        const entry = interactionsByVault.get(e.vault_id)!
        if (e.type === 'encounter') entry.encounters++
        else entry.productions++
    }

    const mostPracticed: MostPracticedWord[] = [...interactionsByVault.entries()]
        .map(([vaultId, data]) => {
            const term = termMap.get(vaultId)
            return {
                id: vaultId,
                term: term?.term || 'unknown',
                translation: term?.translation || '',
                state: (term?.state || 'New') as VaultState,
                encounters: data.encounters,
                productions: data.productions,
                total_interactions: data.encounters + data.productions,
            }
        })
        .sort((a, b) => b.total_interactions - a.total_interactions)
        .slice(0, 15)

    return { hardest_words: hardestWords, most_practiced: mostPracticed }
}

// ── Heatmap ──

export const getHeatmap = async (
    databases: Databases,
    userId: string
): Promise<HeatmapResponse> => {
    const events = await repo.findAllEvents(databases, userId)

    // 7 days x 24 hours grid
    const grid = new Map<string, number>()
    for (const e of events) {
        const d = new Date(e.$createdAt)
        const day = d.getDay()
        const hour = d.getHours()
        const key = `${day}-${hour}`
        grid.set(key, (grid.get(key) || 0) + 1)
    }

    const heatmap: HeatmapCell[] = []
    const dayTotals = new Array(7).fill(0)
    const hourTotals = new Array(24).fill(0)

    for (let day = 0; day < 7; day++) {
        for (let hour = 0; hour < 24; hour++) {
            const count = grid.get(`${day}-${hour}`) || 0
            heatmap.push({ day, hour, count })
            dayTotals[day] += count
            hourTotals[hour] += count
        }
    }

    let mostActiveDay: number | null = null
    let mostActiveHour: number | null = null
    let maxDay = 0
    let maxHour = 0

    for (let i = 0; i < 7; i++) {
        if (dayTotals[i] > maxDay) { maxDay = dayTotals[i]; mostActiveDay = i }
    }
    for (let i = 0; i < 24; i++) {
        if (hourTotals[i] > maxHour) { maxHour = hourTotals[i]; mostActiveHour = i }
    }

    return {
        heatmap,
        most_active_hour: maxHour > 0 ? mostActiveHour : null,
        most_active_day: maxDay > 0 ? mostActiveDay : null,
        day_labels: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    }
}

// ── State history (for stacked area chart) ──

export const getStateHistory = async (
    databases: Databases,
    userId: string
): Promise<StateHistoryResponse> => {
    const [terms, transitions] = await Promise.all([
        repo.findAllVaultTerms(databases, userId),
        repo.findAllTransitions(databases, userId),
    ])

    if (terms.length === 0) return { snapshots: [] }

    // Build timeline: start from when each word was added as 'New', then apply transitions
    const allDates = new Set<string>()
    for (const t of terms) allDates.add(toDateString(t.$createdAt))
    for (const tr of transitions) allDates.add(toDateString(tr.$createdAt))

    const sortedDates = [...allDates].sort()

    // Track state of each vault term over time
    const termStates = new Map<string, { addedDate: string; state: VaultState }>()
    for (const t of terms) {
        termStates.set(t.$id, { addedDate: toDateString(t.$createdAt), state: 'New' })
    }

    // Sort transitions chronologically
    const sortedTransitions = [...transitions].sort(
        (a, b) => new Date(a.$createdAt).getTime() - new Date(b.$createdAt).getTime()
    )

    const snapshots: StateSnapshot[] = []
    let transIdx = 0

    for (const date of sortedDates) {
        // Apply transitions up to this date
        while (transIdx < sortedTransitions.length && toDateString(sortedTransitions[transIdx].$createdAt) <= date) {
            const tr = sortedTransitions[transIdx]
            const entry = termStates.get(tr.vault_id)
            if (entry) entry.state = tr.to_state
            transIdx++
        }

        // Count states for terms that existed by this date
        const snap: StateSnapshot = { date, New: 0, Receptive: 0, Emerging: 0, Active: 0, Acquired: 0, total: 0 }
        for (const [_, entry] of termStates) {
            if (entry.addedDate <= date) {
                snap[entry.state]++
                snap.total++
            }
        }

        snapshots.push(snap)
    }

    return { snapshots }
}

// ── Growth ──

export const getGrowth = async (
    databases: Databases,
    userId: string
): Promise<GrowthResponse> => {
    const terms = await repo.findAllVaultTerms(databases, userId)

    if (terms.length === 0) {
        return { daily_growth: [], total_words: 0, avg_words_per_week: 0 }
    }

    // Count words added per day
    const dailyMap = new Map<string, number>()
    for (const t of terms) {
        const day = toDateString(t.$createdAt)
        dailyMap.set(day, (dailyMap.get(day) || 0) + 1)
    }

    const sortedDays = [...dailyMap.keys()].sort()
    let cumulative = 0

    const dailyGrowth: GrowthEntry[] = sortedDays.map(date => {
        const added = dailyMap.get(date)!
        cumulative += added
        return { date, words_added: added, cumulative }
    })

    // Average words per week
    const firstDay = new Date(sortedDays[0])
    const lastDay = new Date(sortedDays[sortedDays.length - 1])
    const weeks = Math.max(1, daysBetween(firstDay.toISOString(), lastDay.toISOString()) / 7)
    const avgPerWeek = Math.round((terms.length / weeks) * 10) / 10

    return {
        daily_growth: dailyGrowth,
        total_words: terms.length,
        avg_words_per_week: avgPerWeek,
    }
}
