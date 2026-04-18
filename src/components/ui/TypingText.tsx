"use client";

import { useTypingEffect, useMultilineTyping } from "@/hooks/useTypingEffect";
import { cn } from "@/lib/utils";

interface TypingTextProps {
    /** Text to type out */
    text: string;
    /** Characters per second (default: 30) */
    speed?: number;
    /** Delay before starting in ms (default: 0) */
    startDelay?: number;
    /** Show blinking cursor (default: true) */
    showCursor?: boolean;
    /** Callback when complete */
    onComplete?: () => void;
    /** Additional CSS classes */
    className?: string;
    /** Click to skip animation */
    skippable?: boolean;
}

/**
 * Text component with typewriter animation.
 * Used for system messages and terminal-style feedback.
 */
export function TypingText({
    text,
    speed = 30,
    startDelay = 0,
    showCursor = true,
    onComplete,
    className,
    skippable = true,
}: TypingTextProps) {
    const { displayedText, isTyping, showCursor: cursorVisible, skipToEnd } = useTypingEffect(text, {
        speed,
        startDelay,
        showCursor,
        onComplete,
    });

    return (
        <span
            className={cn("font-mono", className)}
            onClick={skippable && isTyping ? skipToEnd : undefined}
            style={skippable && isTyping ? { cursor: "pointer" } : undefined}
        >
            {displayedText}
            {cursorVisible && (
                <span className="animate-pulse text-[var(--color-fg-accent)]">█</span>
            )}
        </span>
    );
}

interface TypingLinesProps {
    /** Array of lines to type sequentially */
    lines: string[];
    /** Characters per second (default: 40) */
    speed?: number;
    /** Delay between lines in ms (default: 200) */
    lineDelay?: number;
    /** Prefix for each line (default: "> ") */
    prefix?: string;
    /** Callback when all lines complete */
    onComplete?: () => void;
    /** Additional CSS classes */
    className?: string;
    /** Click to skip animation */
    skippable?: boolean;
}

/**
 * Multi-line typing animation component.
 * Types out lines one at a time, terminal-style.
 */
export function TypingLines({
    lines,
    speed = 40,
    lineDelay = 200,
    prefix = "> ",
    onComplete,
    className,
    skippable = true,
}: TypingLinesProps) {
    const { completedLines, currentLine, isTyping, showCursor, skipAll } = useMultilineTyping(lines, {
        speed,
        startDelay: lineDelay,
        onComplete,
    });

    return (
        <div
            className={cn("font-mono text-sm space-y-1", className)}
            onClick={skippable && isTyping ? skipAll : undefined}
            style={skippable && isTyping ? { cursor: "pointer" } : undefined}
        >
            {/* Completed lines */}
            {completedLines.map((line, index) => (
                <div key={index} className="text-[var(--color-fg-secondary)]">
                    <span className="text-[var(--color-fg-muted)]">{prefix}</span>
                    {line}
                </div>
            ))}

            {/* Currently typing line */}
            {currentLine && (
                <div className="text-[var(--color-fg-primary)]">
                    <span className="text-[var(--color-fg-accent)]">{prefix}</span>
                    {currentLine}
                    {showCursor && (
                        <span className="animate-pulse text-[var(--color-fg-accent)]">█</span>
                    )}
                </div>
            )}
        </div>
    );
}

interface SystemMessageProps {
    /** Message to display */
    message: string;
    /** Message type for styling */
    type?: "info" | "success" | "error" | "warning";
    /** Use typing animation */
    animated?: boolean;
    /** Characters per second */
    speed?: number;
    /** Additional CSS classes */
    className?: string;
}

/**
 * System message with optional typing animation.
 * Styled according to message type.
 */
export function SystemMessage({
    message,
    type = "info",
    animated = true,
    speed = 50,
    className,
}: SystemMessageProps) {
    const prefixes = {
        info: "ℹ",
        success: "✔",
        error: "✘",
        warning: "⚠",
    };

    const colors = {
        info: "text-[var(--color-fg-accent)]",
        success: "text-[var(--color-fg-success)]",
        error: "text-[var(--color-fg-error)]",
        warning: "text-[var(--color-fg-warning)]",
    };

    const prefix = prefixes[type];
    const colorClass = colors[type];

    return (
        <div className={cn("font-mono text-sm flex items-start gap-2", className)}>
            <span className={colorClass}>{prefix}</span>
            {animated ? (
                <TypingText text={message} speed={speed} className={colorClass} />
            ) : (
                <span className={colorClass}>{message}</span>
            )}
        </div>
    );
}
