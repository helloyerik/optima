"use client";

import { useState, useEffect, useCallback } from "react";
import { HabitItem } from "./HabitItem";
import { getHabitsWithStatus, type HabitWithStatus } from "@/actions/habits";

interface HabitListProps {
    initialHabits?: HabitWithStatus[];
}

/**
 * Habits list with sections for due today and all habits.
 */
export function HabitList({ initialHabits = [] }: HabitListProps) {
    const [habits, setHabits] = useState<HabitWithStatus[]>(initialHabits);
    const [isLoading, setIsLoading] = useState(!initialHabits.length);

    const fetchHabits = useCallback(async () => {
        const result = await getHabitsWithStatus();
        if (result.success && result.data) {
            setHabits(result.data);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        if (!initialHabits.length) {
            fetchHabits();
        }
    }, [initialHabits.length, fetchHabits]);

    const handleUpdate = useCallback(() => {
        fetchHabits();
    }, [fetchHabits]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-8 text-[var(--color-fg-muted)]">
                Loading habits...
            </div>
        );
    }

    if (habits.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-[var(--color-fg-muted)]">
                <p>No habits yet.</p>
                <p className="text-xs mt-2">Create a habit to start tracking!</p>
            </div>
        );
    }

    // Split into due today and others
    const dueToday = habits.filter((h) => h.isDueToday);
    const notDueToday = habits.filter((h) => !h.isDueToday);

    // Calculate progress
    const completedToday = dueToday.filter((h) => h.isCompletedToday).length;
    const totalToday = dueToday.length;
    const progressPercent = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

    return (
        <div className="space-y-4">
            {/* Today's Progress */}
            {totalToday > 0 && (
                <div className="px-2 py-2 border border-[var(--color-fg-muted)] rounded-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs uppercase text-[var(--color-fg-secondary)]">
                            Today&apos;s Progress
                        </span>
                        <span className="text-xs text-[var(--color-fg-accent)]">
                            {completedToday}/{totalToday} ({progressPercent}%)
                        </span>
                    </div>
                    {/* ASCII Progress Bar */}
                    <div className="font-mono text-xs">
                        <span className="text-[var(--color-fg-muted)]">[</span>
                        <span className="text-[var(--color-fg-accent)]">
                            {"█".repeat(Math.floor(progressPercent / 5))}
                        </span>
                        <span className="text-[var(--color-fg-muted)]">
                            {"░".repeat(20 - Math.floor(progressPercent / 5))}
                        </span>
                        <span className="text-[var(--color-fg-muted)]">]</span>
                    </div>
                </div>
            )}

            {/* Due Today Section */}
            {dueToday.length > 0 && (
                <div>
                    <div className="text-[10px] uppercase text-[var(--color-fg-secondary)] px-2 mb-1">
                        Due Today ({dueToday.length})
                    </div>
                    <div className="border border-[var(--color-fg-muted)] rounded-sm">
                        {dueToday.map((habit) => (
                            <HabitItem key={habit.id} habit={habit} onUpdate={handleUpdate} />
                        ))}
                    </div>
                </div>
            )}

            {/* Other Habits Section */}
            {notDueToday.length > 0 && (
                <div>
                    <div className="text-[10px] uppercase text-[var(--color-fg-secondary)] px-2 mb-1">
                        Not Due Today ({notDueToday.length})
                    </div>
                    <div className="border border-[var(--color-fg-muted)] rounded-sm opacity-60">
                        {notDueToday.map((habit) => (
                            <HabitItem key={habit.id} habit={habit} onUpdate={handleUpdate} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
