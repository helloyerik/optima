/**
 * Habit utilities: RRULE parsing and streak calculation.
 * Uses the "Never Miss Twice" algorithm for lenient streak tracking.
 */

import { RRule } from "rrule";

/**
 * Parse an RRULE string into an RRule object.
 * Returns null if parsing fails.
 */
export function parseRRule(rruleString: string): RRule | null {
    try {
        // Handle both full RRULE strings and just the rule part
        const rule = rruleString.startsWith("RRULE:")
            ? rruleString.slice(6)
            : rruleString;
        return RRule.fromString(rule);
    } catch (error) {
        console.error("Failed to parse RRULE:", rruleString, error);
        return null;
    }
}

/**
 * Get scheduled dates for a habit within a date range.
 */
export function getScheduledDates(
    rruleString: string,
    startDate: Date,
    endDate: Date
): Date[] {
    const rule = parseRRule(rruleString);
    if (!rule) return [];

    try {
        // Clone the rule with our date range
        const ruleWithDates = new RRule({
            ...rule.origOptions,
            dtstart: startDate,
        });
        return ruleWithDates.between(startDate, endDate, true);
    } catch (error) {
        console.error("Failed to get scheduled dates:", error);
        return [];
    }
}

/**
 * Check if a habit is scheduled for a specific date.
 */
export function isScheduledForDate(rruleString: string, date: Date): boolean {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const scheduledDates = getScheduledDates(rruleString, startOfDay, endOfDay);
    return scheduledDates.length > 0;
}

/**
 * Check if a habit is due today.
 */
export function isDueToday(rruleString: string): boolean {
    return isScheduledForDate(rruleString, new Date());
}

/**
 * Get the next scheduled date for a habit.
 */
export function getNextScheduledDate(
    rruleString: string,
    afterDate: Date = new Date()
): Date | null {
    const rule = parseRRule(rruleString);
    if (!rule) return null;

    try {
        const ruleWithDates = new RRule({
            ...rule.origOptions,
            dtstart: afterDate,
        });
        return ruleWithDates.after(afterDate, false);
    } catch (error) {
        console.error("Failed to get next scheduled date:", error);
        return null;
    }
}

/**
 * Human-readable description of the recurrence rule.
 */
export function describeRRule(rruleString: string): string {
    const rule = parseRRule(rruleString);
    if (!rule) return "Invalid rule";

    try {
        return rule.toText();
    } catch (error) {
        return "Custom schedule";
    }
}

/**
 * Completion status for a single day.
 */
export type DayStatus = "completed" | "missed" | "not_scheduled" | "future";

/**
 * Get the status of a habit for a specific date.
 */
export function getDayStatus(
    rruleString: string,
    completedDates: Set<string>,
    date: Date
): DayStatus {
    const dateStr = formatDateKey(date);
    const today = formatDateKey(new Date());

    // Future dates
    if (dateStr > today) {
        return "future";
    }

    // Check if scheduled
    if (!isScheduledForDate(rruleString, date)) {
        return "not_scheduled";
    }

    // Check if completed
    if (completedDates.has(dateStr)) {
        return "completed";
    }

    return "missed";
}

/**
 * Format a date as YYYY-MM-DD for consistent comparison.
 */
export function formatDateKey(date: Date): string {
    return date.toISOString().split("T")[0];
}

/**
 * Streak calculation result.
 */
export type StreakInfo = {
    /** Current active streak count */
    current: number;
    /** Longest streak ever achieved */
    longest: number;
    /** Whether the streak is "frozen" (missed one day, can still recover) */
    isFrozen: boolean;
    /** Whether the habit is at risk of reset (already missed once) */
    atRisk: boolean;
    /** Days until streak resets (0 = must complete today, 1 = can skip today) */
    daysUntilReset: number;
    /** Last completed date */
    lastCompleted: string | null;
};

/**
 * Calculate streak information using the "Never Miss Twice" algorithm.
 *
 * Rules:
 * 1. Active Streak: Increments for every successful check-in on a scheduled day.
 * 2. Grace Period: If user misses ONE scheduled day, streak is frozen (preserved but not incremented).
 * 3. Reset: If user misses TWO CONSECUTIVE scheduled days, streak resets to zero.
 * 4. Recovery: Checking in after a single miss continues the existing streak.
 */
export function calculateStreak(
    rruleString: string,
    completedDates: string[],
    habitCreatedAt: string
): StreakInfo {
    const completedSet = new Set(completedDates);
    const today = new Date();
    const todayStr = formatDateKey(today);

    // Get all scheduled dates from habit creation to today
    const createdDate = new Date(habitCreatedAt);
    const scheduledDates = getScheduledDates(rruleString, createdDate, today)
        .map((d) => formatDateKey(d))
        .sort();

    if (scheduledDates.length === 0) {
        return {
            current: 0,
            longest: 0,
            isFrozen: false,
            atRisk: false,
            daysUntilReset: 1,
            lastCompleted: null,
        };
    }

    // Calculate streaks
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let consecutiveMisses = 0;
    let lastCompleted: string | null = null;

    // Track completion status for each scheduled date
    for (const dateStr of scheduledDates) {
        if (completedSet.has(dateStr)) {
            // Completed
            if (consecutiveMisses === 1) {
                // Recovery from grace period - continue streak
                tempStreak += 1;
            } else {
                tempStreak += 1;
            }
            consecutiveMisses = 0;
            lastCompleted = dateStr;
        } else if (dateStr < todayStr) {
            // Missed (only count past days as misses)
            consecutiveMisses += 1;
            if (consecutiveMisses >= 2) {
                // Reset streak
                tempStreak = 0;
                consecutiveMisses = 0;
            }
        }

        // Update longest streak
        if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
        }
    }

    // Current streak is temp streak if we haven't had a double miss
    currentStreak = tempStreak;

    // Determine if frozen (missed exactly one day and not yet recovered)
    const isFrozen = consecutiveMisses === 1;

    // Determine if at risk (already missed one, must not miss today)
    const isTodayScheduled = scheduledDates.includes(todayStr);
    const atRisk = isFrozen && isTodayScheduled && !completedSet.has(todayStr);

    // Days until reset
    // If frozen and today is scheduled but not completed, 0 days (must complete today)
    // If frozen and today is not scheduled or already completed, 1 day (grace extends)
    // If not frozen, 1 day (can miss once)
    let daysUntilReset = 1;
    if (isFrozen) {
        if (isTodayScheduled && !completedSet.has(todayStr)) {
            daysUntilReset = 0; // Must complete today or streak resets
        } else {
            daysUntilReset = 1; // Grace period still active
        }
    }

    return {
        current: currentStreak,
        longest: longestStreak,
        isFrozen,
        atRisk,
        daysUntilReset,
        lastCompleted,
    };
}

/**
 * Common RRULE presets for habit creation.
 */
export const RRULE_PRESETS = {
    daily: "FREQ=DAILY",
    weekdays: "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR",
    weekends: "FREQ=DAILY;BYDAY=SA,SU",
    weekly: "FREQ=WEEKLY",
    biweekly: "FREQ=WEEKLY;INTERVAL=2",
    monthly: "FREQ=MONTHLY",
    // Specific days
    monWedFri: "FREQ=DAILY;BYDAY=MO,WE,FR",
    tueThu: "FREQ=DAILY;BYDAY=TU,TH",
} as const;

/**
 * Get the display name for an RRULE preset.
 */
export function getPresetName(rruleString: string): string {
    const presetEntries = Object.entries(RRULE_PRESETS);
    const match = presetEntries.find(([_, rule]) => rule === rruleString);
    if (match) {
        const [key] = match;
        const names: Record<string, string> = {
            daily: "Every day",
            weekdays: "Weekdays",
            weekends: "Weekends",
            weekly: "Weekly",
            biweekly: "Every 2 weeks",
            monthly: "Monthly",
            monWedFri: "Mon, Wed, Fri",
            tueThu: "Tue, Thu",
        };
        return names[key] || key;
    }
    return describeRRule(rruleString);
}
