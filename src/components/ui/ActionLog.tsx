"use client";

import { useState, useEffect } from "react";
import { Spinner } from "./Spinner";
import { cn } from "@/lib/utils";
import type { LogEntry } from "@/hooks/useActionLogger";

interface ActionLogProps {
    logs: LogEntry[];
    maxVisible?: number;
    className?: string;
    /** Enable typing animation for log messages */
    animated?: boolean;
}

const STATUS_ICONS = {
    pending: null, // Uses Spinner component
    success: "✔",
    error: "✘",
};

const STATUS_COLORS = {
    pending: "text-[var(--color-fg-warning)]",
    success: "text-[var(--color-fg-success)]",
    error: "text-[var(--color-fg-error)]",
};

/**
 * Animated log entry with typewriter effect.
 */
function AnimatedLogMessage({ message, animate }: { message: string; animate: boolean }) {
    const [displayedText, setDisplayedText] = useState(animate ? "" : message);

    useEffect(() => {
        if (!animate) {
            setDisplayedText(message);
            return;
        }

        let index = 0;
        const interval = setInterval(() => {
            if (index < message.length) {
                setDisplayedText(message.slice(0, index + 1));
                index++;
            } else {
                clearInterval(interval);
            }
        }, 20);

        return () => clearInterval(interval);
    }, [message, animate]);

    return <>{displayedText}</>;
}

/**
 * Displays the sequential action log buffer.
 * Shows spinner for pending, checkmark for success, X for error.
 */
export function ActionLog({ logs, maxVisible = 5, className, animated = true }: ActionLogProps) {
    const visibleLogs = logs.slice(0, maxVisible);

    if (visibleLogs.length === 0) {
        return (
            <div className={cn("font-mono text-sm text-[var(--color-fg-muted)]", className)}>
                <span className="text-[var(--color-fg-secondary)]">&gt;</span> Ready for input...
            </div>
        );
    }

    return (
        <div className={cn("font-mono text-sm space-y-1", className)}>
            {visibleLogs.map((log, index) => (
                <div
                    key={log.id}
                    className={cn(
                        "flex items-start gap-2 transition-opacity duration-300",
                        index > 0 && "opacity-60"
                    )}
                >
                    <span className={cn("w-4 flex-shrink-0", STATUS_COLORS[log.status])}>
                        {log.status === "pending" ? (
                            <Spinner />
                        ) : (
                            STATUS_ICONS[log.status]
                        )}
                    </span>
                    <span
                        className={cn(
                            "flex-1",
                            log.status === "error"
                                ? "text-[var(--color-fg-error)]"
                                : "text-[var(--color-fg-primary)]"
                        )}
                    >
                        <AnimatedLogMessage
                            message={log.message}
                            animate={animated && index === 0 && log.status !== "pending"}
                        />
                    </span>
                </div>
            ))}
        </div>
    );
}
