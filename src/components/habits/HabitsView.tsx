"use client";

import { useState, useEffect, useCallback } from "react";
import { HabitList } from "./HabitList";
import { HabitHeatmap } from "./HabitHeatmap";
import { HabitCreateModal } from "./HabitCreateModal";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { getHabitsWithStatus, getCompletionLogs, type HabitWithStatus, type CompletionLog } from "@/actions/habits";

/**
 * Main habits view with list, heatmap, and create functionality.
 */
export function HabitsView() {
    const [habits, setHabits] = useState<HabitWithStatus[]>([]);
    const [completionLogs, setCompletionLogs] = useState<CompletionLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const [habitsResult, logsResult] = await Promise.all([
            getHabitsWithStatus(),
            getCompletionLogs(365),
        ]);

        if (habitsResult.success && habitsResult.data) {
            setHabits(habitsResult.data);
            // Select first habit by default if none selected
            if (!selectedHabitId && habitsResult.data.length > 0) {
                setSelectedHabitId(habitsResult.data[0].id);
            }
        }
        if (logsResult.success && logsResult.data) {
            setCompletionLogs(logsResult.data);
        }
        setIsLoading(false);
    }, [selectedHabitId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Global keyboard shortcut: N to create new habit
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Don't trigger if typing in an input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }
            if (e.key === "n" || e.key === "N") {
                e.preventDefault();
                setIsCreateOpen(true);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleCreated = useCallback(() => {
        fetchData();
    }, [fetchData]);

    // Get completion dates for the selected habit
    const selectedHabit = habits.find((h) => h.id === selectedHabitId);
    const selectedHabitLogs = completionLogs
        .filter((log) => log.task_id === selectedHabitId)
        .map((log) => log.completed_at);

    // All completion dates for overview heatmap
    const allCompletedDates = completionLogs.map((log) => log.completed_at);

    return (
        <div className="h-full flex flex-col gap-[2ch]">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="text-xs text-[var(--color-fg-muted)]">
                    Press [N] to create new habit
                </div>
                <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                    + New Habit
                </Button>
            </div>

            {/* Main content */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-[2ch] min-h-0">
                {/* Habits List */}
                <Panel title="HABITS" variant="active" className="overflow-auto">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8 text-[var(--color-fg-muted)]">
                            Loading...
                        </div>
                    ) : (
                        <HabitList initialHabits={habits} />
                    )}
                </Panel>

                {/* Stats & Heatmap */}
                <div className="flex flex-col gap-[2ch] overflow-auto">
                    {/* Overall Stats */}
                    <Panel title="STATS">
                        <div className="grid grid-cols-2 gap-4 text-center">
                            <div>
                                <div className="text-2xl font-bold text-[var(--color-fg-accent)]">
                                    {habits.length}
                                </div>
                                <div className="text-[10px] text-[var(--color-fg-muted)] uppercase">
                                    Total Habits
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-[var(--color-fg-accent)]">
                                    {habits.filter((h) => h.isDueToday && h.isCompletedToday).length}/
                                    {habits.filter((h) => h.isDueToday).length}
                                </div>
                                <div className="text-[10px] text-[var(--color-fg-muted)] uppercase">
                                    Today
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-[var(--color-fg-accent)]">
                                    {Math.max(...habits.map((h) => h.streak.current), 0)}
                                </div>
                                <div className="text-[10px] text-[var(--color-fg-muted)] uppercase">
                                    Best Streak
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-[var(--color-fg-warning)]">
                                    {habits.filter((h) => h.streak.atRisk).length}
                                </div>
                                <div className="text-[10px] text-[var(--color-fg-muted)] uppercase">
                                    At Risk
                                </div>
                            </div>
                        </div>
                    </Panel>

                    {/* Heatmap */}
                    <Panel title={selectedHabit ? `HEATMAP: ${selectedHabit.title}` : "ACTIVITY"}>
                        {habits.length > 1 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                                <button
                                    onClick={() => setSelectedHabitId(null)}
                                    className={`px-2 py-0.5 text-[10px] rounded-sm ${
                                        !selectedHabitId
                                            ? "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)]"
                                            : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg-primary)]"
                                    }`}
                                >
                                    All
                                </button>
                                {habits.map((h) => (
                                    <button
                                        key={h.id}
                                        onClick={() => setSelectedHabitId(h.id)}
                                        className={`px-2 py-0.5 text-[10px] rounded-sm truncate max-w-[100px] ${
                                            selectedHabitId === h.id
                                                ? "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)]"
                                                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg-primary)]"
                                        }`}
                                        title={h.title}
                                    >
                                        {h.title}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="overflow-x-auto">
                            <HabitHeatmap
                                completedDates={selectedHabitId ? selectedHabitLogs : allCompletedDates}
                                weeks={26}
                                habitId={selectedHabitId || "all"}
                            />
                        </div>
                    </Panel>
                </div>
            </div>

            {/* Create Modal */}
            <HabitCreateModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                onCreated={handleCreated}
            />
        </div>
    );
}
