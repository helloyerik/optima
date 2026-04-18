"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
    /** Progress value from 0 to 100 */
    value: number;
    /** Total width in characters (default: 20) */
    width?: number;
    /** Show percentage label (default: true) */
    showLabel?: boolean;
    /** Fill character (default: "█") */
    fillChar?: string;
    /** Empty character (default: "░") */
    emptyChar?: string;
    /** Additional className */
    className?: string;
    /** Color variant */
    variant?: "default" | "success" | "warning" | "error";
}

const VARIANT_COLORS = {
    default: "text-[var(--color-fg-accent)]",
    success: "text-[var(--color-fg-success)]",
    warning: "text-[var(--color-fg-warning)]",
    error: "text-[var(--color-fg-error)]",
};

/**
 * ASCII-based progress bar component.
 * Renders: [████████░░░░] 65%
 */
export function ProgressBar({
    value,
    width = 20,
    showLabel = true,
    fillChar = "█",
    emptyChar = "░",
    className,
    variant = "default",
}: ProgressBarProps) {
    // Clamp value between 0 and 100
    const clampedValue = Math.max(0, Math.min(100, value));
    const filledCount = Math.round((clampedValue / 100) * width);
    const emptyCount = width - filledCount;

    const filled = fillChar.repeat(filledCount);
    const empty = emptyChar.repeat(emptyCount);

    return (
        <div className={cn("font-mono text-sm inline-flex items-center gap-2", className)}>
            <span className="text-[var(--color-fg-muted)]">[</span>
            <span className={VARIANT_COLORS[variant]}>{filled}</span>
            <span className="text-[var(--color-fg-muted)]">{empty}</span>
            <span className="text-[var(--color-fg-muted)]">]</span>
            {showLabel && (
                <span className="text-[var(--color-fg-secondary)] min-w-[4ch] text-right">
                    {Math.round(clampedValue)}%
                </span>
            )}
        </div>
    );
}

/**
 * Animated progress bar that fills over time.
 */
export function AnimatedProgressBar({
    value,
    duration = 500,
    ...props
}: ProgressBarProps & { duration?: number }) {
    const [displayValue, setDisplayValue] = React.useState(0);

    React.useEffect(() => {
        const startTime = Date.now();
        const startValue = displayValue;
        const targetValue = value;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = startValue + (targetValue - startValue) * eased;

            setDisplayValue(current);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }, [value, duration]);

    return <ProgressBar value={displayValue} {...props} />;
}
