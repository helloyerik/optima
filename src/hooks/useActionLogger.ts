"use client";

import { useState, useCallback, useRef } from "react";

export type LogEntry = {
    id: string;
    message: string;
    status: "pending" | "success" | "error";
    timestamp: number;
};

export type ActionLoggerState = {
    logs: LogEntry[];
    isProcessing: boolean;
};

/**
 * Hook for managing the sequential action logging system.
 * Provides a "Living Terminal" feedback loop for all user actions.
 */
export function useActionLogger(maxLogs: number = 10) {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const idCounter = useRef(0);

    const addLog = useCallback((message: string, status: LogEntry["status"] = "pending"): string => {
        const id = `log-${Date.now()}-${idCounter.current++}`;
        const entry: LogEntry = {
            id,
            message,
            status,
            timestamp: Date.now(),
        };

        setLogs((prev) => {
            const newLogs = [entry, ...prev];
            return newLogs.slice(0, maxLogs);
        });

        return id;
    }, [maxLogs]);

    const updateLog = useCallback((id: string, message: string, status: LogEntry["status"]) => {
        setLogs((prev) =>
            prev.map((log) =>
                log.id === id ? { ...log, message, status } : log
            )
        );
    }, []);

    const clearLogs = useCallback(() => {
        setLogs([]);
    }, []);

    /**
     * Executes an async action with automatic logging.
     * Shows spinner while pending, then success/error state.
     */
    const executeWithLog = useCallback(
        async <T>(
            pendingMessage: string,
            action: () => Promise<{ success: boolean; log: string; data?: T; error?: string }>
        ): Promise<{ success: boolean; data?: T; error?: string }> => {
            setIsProcessing(true);
            const logId = addLog(pendingMessage, "pending");

            try {
                const result = await action();

                updateLog(
                    logId,
                    result.log,
                    result.success ? "success" : "error"
                );

                setIsProcessing(false);
                return result;
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "Unknown error";
                updateLog(logId, errorMessage, "error");
                setIsProcessing(false);
                return { success: false, error: errorMessage };
            }
        },
        [addLog, updateLog]
    );

    return {
        logs,
        isProcessing,
        addLog,
        updateLog,
        clearLogs,
        executeWithLog,
    };
}
