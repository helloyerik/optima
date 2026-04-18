"use client";

import { useState, useEffect } from "react";

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const FRAME_INTERVAL = 80; // ms

interface SpinnerProps {
    className?: string;
}

/**
 * Animated ASCII spinner using Braille characters.
 * Used for "Thinking..." states in the Living Terminal.
 */
export function Spinner({ className = "" }: SpinnerProps) {
    const [frameIndex, setFrameIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setFrameIndex((prev) => (prev + 1) % SPINNER_FRAMES.length);
        }, FRAME_INTERVAL);

        return () => clearInterval(interval);
    }, []);

    return (
        <span className={`text-[var(--color-fg-warning)] ${className}`}>
            {SPINNER_FRAMES[frameIndex]}
        </span>
    );
}
