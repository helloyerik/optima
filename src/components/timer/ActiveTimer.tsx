"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { getActiveTimer, stopTimer, type ActiveTimer as ActiveTimerType } from "@/actions/timer";

interface ActiveTimerProps {
    onTimerChange?: () => void;
}

/**
 * Format seconds as HH:MM:SS or MM:SS
 */
function formatDuration(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hrs > 0) {
        return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Active timer display with live ticking.
 * Shows in header when a task timer is running.
 */
export function ActiveTimer({ onTimerChange }: ActiveTimerProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const [timer, setTimer] = useState<ActiveTimerType | null>(null);
    const [elapsed, setElapsed] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch active timer on mount
    useEffect(() => {
        async function fetchTimer() {
            setIsLoading(true);
            const result = await getActiveTimer();
            if (result.success && result.data) {
                setTimer(result.data);
            } else {
                setTimer(null);
            }
            setIsLoading(false);
        }
        fetchTimer();
    }, []);

    // Update elapsed time every second
    useEffect(() => {
        if (!timer) {
            setElapsed(0);
            return;
        }

        const startTime = new Date(timer.timer_start_at).getTime();

        const updateElapsed = () => {
            const now = Date.now();
            setElapsed(Math.floor((now - startTime) / 1000));
        };

        updateElapsed();
        const interval = setInterval(updateElapsed, 1000);

        return () => clearInterval(interval);
    }, [timer]);

    const handleStop = useCallback(async () => {
        if (!timer) return;

        const logId = addLog("Stopping timer...", "pending");

        try {
            const result = await stopTimer(timer.task_id);
            if (result.success) {
                updateLog(logId, result.log, "success");
                setTimer(null);
                onTimerChange?.();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to stop timer", "error");
        }
    }, [timer, addLog, updateLog, onTimerChange]);

    if (isLoading) {
        return null;
    }

    if (!timer) {
        return null;
    }

    return (
        <div className="flex items-center gap-2 px-2 py-1 bg-[var(--color-bg-overlay)] border border-[var(--color-fg-accent)] rounded-sm font-mono text-xs">
            {/* Pulsing indicator */}
            <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-fg-error)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-fg-error)]"></span>
            </span>

            {/* Task title */}
            <span className="text-[var(--color-fg-primary)] truncate max-w-[120px]" title={timer.task_title}>
                {timer.task_title}
            </span>

            {/* Timer */}
            <span className="text-[var(--color-fg-accent)] tabular-nums">
                {formatDuration(elapsed)}
            </span>

            {/* Stop button */}
            <button
                onClick={handleStop}
                className={cn(
                    "px-1 text-[var(--color-fg-error)]",
                    "hover:bg-[var(--color-fg-error)] hover:text-[var(--color-bg-main)]"
                )}
                title="Stop timer"
            >
                ■
            </button>
        </div>
    );
}

/**
 * Compact timer button for task items.
 */
export function TimerButton({
    taskId,
    taskTitle,
    isActive,
    onStart,
    onStop,
}: {
    taskId: string;
    taskTitle: string;
    isActive: boolean;
    onStart: () => void;
    onStop: () => void;
}) {
    return (
        <button
            onClick={(e) => {
                e.stopPropagation();
                isActive ? onStop() : onStart();
            }}
            className={cn(
                "px-1 text-xs font-mono",
                isActive
                    ? "text-[var(--color-fg-error)] hover:bg-[var(--color-fg-error)] hover:text-[var(--color-bg-main)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg-accent)]"
            )}
            title={isActive ? "Stop timer" : "Start timer"}
        >
            {isActive ? "■" : "▶"}
        </button>
    );
}
