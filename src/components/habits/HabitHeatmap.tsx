"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface HabitHeatmapProps {
    /** Completion dates as YYYY-MM-DD strings */
    completedDates: string[];
    /** Number of weeks to display (default: 52) */
    weeks?: number;
    /** Habit ID for unique keys */
    habitId?: string;
}

/**
 * GitHub-style contribution heatmap for habit tracking.
 */
export function HabitHeatmap({
    completedDates,
    weeks = 52,
    habitId = "default",
}: HabitHeatmapProps) {
    const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

    // Generate dates grid (weeks x 7 days)
    const grid = useMemo(() => {
        const today = new Date();
        const result: { date: string; dayOfWeek: number; isCompleted: boolean; isFuture: boolean }[][] = [];

        // Start from weeks ago, aligned to Sunday
        const startDate = new Date(today);
        startDate.setDate(startDate.getDate() - (weeks * 7) + (7 - today.getDay()));

        for (let week = 0; week < weeks; week++) {
            const weekDays: typeof result[0] = [];

            for (let day = 0; day < 7; day++) {
                const date = new Date(startDate);
                date.setDate(date.getDate() + week * 7 + day);

                const dateStr = date.toISOString().split("T")[0];
                const isFuture = date > today;
                const isCompleted = completedSet.has(dateStr);

                weekDays.push({
                    date: dateStr,
                    dayOfWeek: day,
                    isCompleted,
                    isFuture,
                });
            }

            result.push(weekDays);
        }

        return result;
    }, [completedSet, weeks]);

    // Month labels
    const monthLabels = useMemo(() => {
        const labels: { label: string; weekIndex: number }[] = [];
        let lastMonth = -1;

        grid.forEach((week, weekIndex) => {
            const firstDay = week[0];
            const date = new Date(firstDay.date);
            const month = date.getMonth();

            if (month !== lastMonth) {
                labels.push({
                    label: date.toLocaleDateString("en-US", { month: "short" }),
                    weekIndex,
                });
                lastMonth = month;
            }
        });

        return labels;
    }, [grid]);

    const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

    return (
        <div className="font-mono text-[10px]">
            {/* Month labels */}
            <div className="flex ml-4 mb-1">
                {monthLabels.map((m, i) => (
                    <div
                        key={`${habitId}-month-${i}`}
                        className="text-[var(--color-fg-muted)]"
                        style={{
                            position: "relative",
                            left: `${m.weekIndex * 10}px`,
                            marginRight: i < monthLabels.length - 1 ? "-10px" : 0,
                        }}
                    >
                        {m.label}
                    </div>
                ))}
            </div>

            <div className="flex gap-0.5">
                {/* Day labels */}
                <div className="flex flex-col gap-0.5 mr-1">
                    {dayLabels.map((label, i) => (
                        <div
                            key={`${habitId}-day-${i}`}
                            className={cn(
                                "w-2 h-2 flex items-center justify-center",
                                "text-[var(--color-fg-muted)]",
                                i % 2 === 1 && "invisible" // Only show Mon, Wed, Fri, Sun
                            )}
                        >
                            {label}
                        </div>
                    ))}
                </div>

                {/* Grid */}
                <div className="flex gap-0.5 overflow-x-auto">
                    {grid.map((week, weekIndex) => (
                        <div key={`${habitId}-week-${weekIndex}`} className="flex flex-col gap-0.5">
                            {week.map((day) => (
                                <div
                                    key={`${habitId}-${day.date}`}
                                    className={cn(
                                        "w-2 h-2 rounded-[1px]",
                                        day.isFuture && "bg-[var(--color-bg-selection)]",
                                        !day.isFuture && !day.isCompleted && "bg-[var(--color-fg-muted)] opacity-20",
                                        !day.isFuture && day.isCompleted && "bg-[var(--color-fg-accent)]"
                                    )}
                                    title={`${day.date}: ${day.isFuture ? "Future" : day.isCompleted ? "Completed" : "Missed"}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-2 mt-2 ml-4">
                <span className="text-[var(--color-fg-muted)]">Less</span>
                <div className="flex gap-0.5">
                    <div className="w-2 h-2 rounded-[1px] bg-[var(--color-fg-muted)] opacity-20" />
                    <div className="w-2 h-2 rounded-[1px] bg-[var(--color-fg-accent)] opacity-40" />
                    <div className="w-2 h-2 rounded-[1px] bg-[var(--color-fg-accent)] opacity-70" />
                    <div className="w-2 h-2 rounded-[1px] bg-[var(--color-fg-accent)]" />
                </div>
                <span className="text-[var(--color-fg-muted)]">More</span>
            </div>
        </div>
    );
}

/**
 * Compact heatmap for showing in habit item hover/detail.
 */
export function MiniHeatmap({
    completedDates,
    weeks = 12,
    habitId = "mini",
}: HabitHeatmapProps) {
    const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

    const grid = useMemo(() => {
        const today = new Date();
        const result: { date: string; isCompleted: boolean; isFuture: boolean }[] = [];

        for (let i = weeks * 7 - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);

            const dateStr = date.toISOString().split("T")[0];
            const isFuture = date > today;

            result.push({
                date: dateStr,
                isCompleted: completedSet.has(dateStr),
                isFuture,
            });
        }

        return result;
    }, [completedSet, weeks]);

    return (
        <div className="flex gap-px flex-wrap" style={{ maxWidth: `${weeks * 8}px` }}>
            {grid.map((day) => (
                <div
                    key={`${habitId}-mini-${day.date}`}
                    className={cn(
                        "w-1.5 h-1.5 rounded-[1px]",
                        day.isFuture && "bg-[var(--color-bg-selection)]",
                        !day.isFuture && !day.isCompleted && "bg-[var(--color-fg-muted)] opacity-20",
                        !day.isFuture && day.isCompleted && "bg-[var(--color-fg-accent)]"
                    )}
                    title={day.date}
                />
            ))}
        </div>
    );
}
