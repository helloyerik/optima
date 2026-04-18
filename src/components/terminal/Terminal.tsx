"use client";

import { useState, useRef, useEffect } from "react";
import { createTask } from "@/actions/tasks";

interface TerminalLine {
    id: string;
    type: "input" | "output" | "error" | "success";
    content: string;
    timestamp: Date;
}

export function Terminal() {
    const [lines, setLines] = useState<TerminalLine[]>([
        { id: "welcome", type: "output", content: "Optima v0.1.0", timestamp: new Date() },
        { id: "hint", type: "output", content: "Type 'help' for commands", timestamp: new Date() },
    ]);
    const [input, setInput] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
    }, [lines]);

    const addLine = (type: TerminalLine["type"], content: string) => {
        setLines(prev => [...prev, {
            id: crypto.randomUUID(),
            type,
            content,
            timestamp: new Date(),
        }]);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cmd = input.trim();
        if (!cmd || isProcessing) return;

        addLine("input", `> ${cmd}`);
        setInput("");
        setIsProcessing(true);

        try {
            await processCommand(cmd);
        } finally {
            setIsProcessing(false);
        }
    };

    const processCommand = async (cmd: string) => {
        const parts = cmd.split(" ");
        const command = parts[0].toLowerCase();
        const args = parts.slice(1).join(" ");

        switch (command) {
            case "help":
                addLine("output", "Commands:");
                addLine("output", "  add <title>    Add a new task");
                addLine("output", "  clear          Clear terminal");
                addLine("output", "  help           Show this help");
                break;

            case "add":
                if (!args) {
                    addLine("error", "Usage: add <task title>");
                    return;
                }
                addLine("output", `Creating task...`);
                const result = await createTask(args);
                if (result.success) {
                    addLine("success", result.log);
                } else {
                    addLine("error", result.error || "Failed to create task");
                }
                break;

            case "clear":
                setLines([]);
                break;

            default:
                addLine("error", `Unknown command: ${command}`);
                addLine("output", "Type 'help' for available commands");
        }
    };

    const getLineColor = (type: TerminalLine["type"]) => {
        switch (type) {
            case "input": return "text-[var(--color-fg-accent)]";
            case "error": return "text-[var(--color-fg-error)]";
            case "success": return "text-[var(--color-fg-success)]";
            default: return "text-[var(--color-fg-secondary)]";
        }
    };

    return (
        <div
            className="h-full flex flex-col bg-[var(--color-bg-main)] border-l border-[var(--color-fg-muted)]/20"
            onClick={() => inputRef.current?.focus()}
        >
            {/* Terminal output */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-relaxed"
            >
                {lines.map(line => (
                    <div key={line.id} className={getLineColor(line.type)}>
                        {line.content}
                    </div>
                ))}
                {isProcessing && (
                    <div className="text-[var(--color-fg-muted)] animate-pulse">...</div>
                )}
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="border-t border-[var(--color-fg-muted)]/20 p-3">
                <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-[var(--color-fg-accent)]">&gt;</span>
                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="flex-1 bg-transparent outline-none text-[var(--color-fg-primary)] placeholder:text-[var(--color-fg-muted)]"
                        placeholder="Enter command..."
                        disabled={isProcessing}
                        autoFocus
                    />
                </div>
            </form>
        </div>
    );
}
