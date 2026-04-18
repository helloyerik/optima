"use client";

import { useEffect, useRef, useState } from "react";
import { useUI } from "@/contexts/UIContext";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { createTask } from "@/actions/tasks";
import { cn } from "@/lib/utils";

/**
 * Global Command Bar (Claude Code style).
 * Activated via "/" or ":" and handles text commands.
 */
export function CommandBar() {
    const { isCommandBarOpen, setCommandBarOpen } = useUI();
    const { addLog, updateLog } = useGlobalActionLogger();
    const [inputValue, setInputValue] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isCommandBarOpen) {
            inputRef.current?.focus();
        }
    }, [isCommandBarOpen]);

    const handleCommand = async (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            const cmd = inputValue.trim();
            if (!cmd) return;

            setCommandBarOpen(false);
            setInputValue("");

            // Basic CLI logic
            if (cmd.startsWith("add ")) {
                const title = cmd.slice(4).trim();
                const logId = addLog(`Adding task: ${title}...`, "pending");
                try {
                    const result = await createTask(title);
                    updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
                } catch {
                    updateLog(logId, "Failed to create task", "error");
                }
            } else {
                addLog(`Unknown command: ${cmd}`, "error");
            }
        } else if (e.key === "Escape") {
            setCommandBarOpen(false);
            setInputValue("");
        }
    };

    if (!isCommandBarOpen) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 z-[100] bg-[var(--color-bg-main)] border-t border-[var(--color-fg-accent)] p-2 animate-in slide-in-from-bottom duration-200">
            <div className="max-w-screen-2xl mx-auto flex items-center gap-2 font-mono text-sm">
                <span className="text-[var(--color-fg-accent)] font-bold">❯</span>
                <input
                    ref={inputRef}
                    className="flex-1 bg-transparent border-none outline-none text-white selection:bg-[var(--color-bg-selection)]"
                    placeholder="Type a command (e.g., add Buy milk) or [Esc] to cancel..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleCommand}
                />
            </div>
        </div>
    );
}
