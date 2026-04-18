"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface UseTypingEffectOptions {
    /** Characters per second */
    speed?: number;
    /** Delay before starting (ms) */
    startDelay?: number;
    /** Callback when typing completes */
    onComplete?: () => void;
    /** Whether to show cursor */
    showCursor?: boolean;
}

/**
 * Hook for creating typewriter-style text animations.
 * Used for system messages and "Living Terminal" feedback.
 */
export function useTypingEffect(
    text: string,
    options: UseTypingEffectOptions = {}
) {
    const {
        speed = 30,
        startDelay = 0,
        onComplete,
        showCursor = true,
    } = options;

    const [displayedText, setDisplayedText] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isComplete, setIsComplete] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const clearTimers = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }, []);

    const startTyping = useCallback(() => {
        clearTimers();
        setDisplayedText("");
        setIsComplete(false);
        setIsTyping(true);

        const charInterval = 1000 / speed;
        let currentIndex = 0;

        timeoutRef.current = setTimeout(() => {
            intervalRef.current = setInterval(() => {
                if (currentIndex < text.length) {
                    setDisplayedText(text.slice(0, currentIndex + 1));
                    currentIndex++;
                } else {
                    clearTimers();
                    setIsTyping(false);
                    setIsComplete(true);
                    onComplete?.();
                }
            }, charInterval);
        }, startDelay);
    }, [text, speed, startDelay, onComplete, clearTimers]);

    const skipToEnd = useCallback(() => {
        clearTimers();
        setDisplayedText(text);
        setIsTyping(false);
        setIsComplete(true);
        onComplete?.();
    }, [text, onComplete, clearTimers]);

    const reset = useCallback(() => {
        clearTimers();
        setDisplayedText("");
        setIsTyping(false);
        setIsComplete(false);
    }, [clearTimers]);

    // Start typing when text changes
    useEffect(() => {
        if (text) {
            startTyping();
        }
        return clearTimers;
    }, [text, startTyping, clearTimers]);

    return {
        displayedText,
        isTyping,
        isComplete,
        showCursor: showCursor && isTyping,
        skipToEnd,
        reset,
        startTyping,
    };
}

/**
 * Hook for typing multiple lines sequentially.
 */
export function useMultilineTyping(
    lines: string[],
    options: UseTypingEffectOptions = {}
) {
    const [currentLineIndex, setCurrentLineIndex] = useState(0);
    const [completedLines, setCompletedLines] = useState<string[]>([]);
    const [isAllComplete, setIsAllComplete] = useState(false);

    const currentLine = lines[currentLineIndex] || "";

    const handleLineComplete = useCallback(() => {
        setCompletedLines((prev) => [...prev, currentLine]);

        if (currentLineIndex < lines.length - 1) {
            setCurrentLineIndex((prev) => prev + 1);
        } else {
            setIsAllComplete(true);
            options.onComplete?.();
        }
    }, [currentLineIndex, currentLine, lines.length, options]);

    const typing = useTypingEffect(currentLine, {
        ...options,
        onComplete: handleLineComplete,
    });

    const reset = useCallback(() => {
        setCurrentLineIndex(0);
        setCompletedLines([]);
        setIsAllComplete(false);
        typing.reset();
    }, [typing]);

    const skipAll = useCallback(() => {
        setCompletedLines(lines);
        setCurrentLineIndex(lines.length);
        setIsAllComplete(true);
        options.onComplete?.();
    }, [lines, options]);

    return {
        completedLines,
        currentLine: typing.displayedText,
        isTyping: typing.isTyping,
        isAllComplete,
        showCursor: typing.showCursor,
        reset,
        skipAll,
    };
}
