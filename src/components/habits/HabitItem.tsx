"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { checkInHabit, uncheckInHabit, type HabitWithStatus } from "@/actions/habits";

interface HabitItemProps {
    habit: HabitWithStatus;
    onUpdate: () => void;
}

const PRIORITY_DISPLAY = ["   ", "[!]", "[!!]", "[!!!]"];

/**
 * Single habit item with check-in toggle and streak display.
 */
export function HabitItem({ habit, onUpdate }: HabitItemProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const [isLoading, setIsLoading] = useState(false);

    const handleToggle = useCallback(async () => {
        if (isLoading) return;

        setIsLoading(true);
        const action = habit.isCompletedToday ? "Undoing check-in..." : "Checking in...";
        const logId = addLog(action, "pending");

        try {
            const result = habit.isCompletedToday
                ? await uncheckInHabit(habit.id)
                : await checkInHabit(habit.id);

            if (result.success) {
                updateLog(logId, result.log, "success");
                onUpdate();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed", "error");
        } finally {
            setIsLoading(false);
        }
    }, [habit, isLoading, addLog, updateLog, onUpdate]);

    return (
        <div
            className={cn(
                "flex items-center gap-2 px-2 py-1 font-mono text-sm",
                "hover:bg-[var(--color-bg-selection)]",
                "border-b border-[var(--color-bg-selection)] last:border-b-0",
                !habit.isDueToday && "opacity-60"
            )}
        >
            {/* Check-in button */}
            <button
                onClick={handleToggle}
                disabled={isLoading}
                className={cn(
                    "flex-shrink-0 w-5 h-5 flex items-center justify-center",
                    "border border-[var(--color-fg-muted)] rounded-sm",
                    "hover:border-[var(--color-fg-accent)]",
                    habit.isCompletedToday && "bg-[var(--color-fg-accent)] border-[var(--color-fg-accent)]",
                    isLoading && "opacity-50 cursor-not-allowed"
                )}
                title={habit.isCompletedToday ? "Undo check-in" : "Check in"}
            >
                {habit.isCompletedToday && (
                    <span className="text-[var(--color-bg-main)] text-xs">✓</span>
                )}
            </button>

            {/* Priority */}
            <span
                className={cn(
                    "flex-shrink-0 text-[10px]",
                    habit.priority === 3 && "text-[var(--color-fg-error)]",
                    habit.priority === 2 && "text-[var(--color-fg-warning)]",
                    habit.priority === 1 && "text-[var(--color-fg-accent)]",
                    habit.priority === 0 && "text-[var(--color-fg-muted)]"
                )}
            >
                {PRIORITY_DISPLAY[habit.priority] || "   "}
            </span>

            {/* Title */}
            <span
                className={cn(
                    "flex-1 truncate",
                    habit.isCompletedToday && "line-through text-[var(--color-fg-muted)]"
                )}
            >
                {habit.title}
            </span>

            {/* Schedule label */}
            <span className="flex-shrink-0 text-[10px] text-[var(--color-fg-muted)] hidden sm:block">
                {habit.scheduleLabel}
            </span>

            {/* Streak */}
            <div
                className={cn(
                    "flex-shrink-0 flex items-center gap-1 text-xs",
                    habit.streak.current > 0 && "text-[var(--color-fg-accent)]",
                    habit.streak.atRisk && "text-[var(--color-fg-warning)]"
                )}
                title={`Current: ${habit.streak.current} | Best: ${habit.streak.longest}`}
            >
                {habit.streak.isFrozen && !habit.isCompletedToday && (
                    <span className="text-[var(--color-fg-warning)]" title="Streak at risk!">
                        ⚠
                    </span>
                )}
                <span className="tabular-nums">
                    {habit.streak.current > 0 ? `${habit.streak.current}🔥` : "—"}
                </span>
            </div>
        </div>
    );
}
