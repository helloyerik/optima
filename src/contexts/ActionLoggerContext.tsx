"use client";

import { createContext, useContext, ReactNode } from "react";
import { useActionLogger, LogEntry } from "@/hooks/useActionLogger";

type ActionLoggerContextType = {
    logs: LogEntry[];
    isProcessing: boolean;
    addLog: (message: string, status?: LogEntry["status"]) => string;
    updateLog: (id: string, message: string, status: LogEntry["status"]) => void;
    clearLogs: () => void;
    executeWithLog: <T>(
        pendingMessage: string,
        action: () => Promise<{ success: boolean; log: string; data?: T; error?: string }>
    ) => Promise<{ success: boolean; data?: T; error?: string }>;
};

const ActionLoggerContext = createContext<ActionLoggerContextType | null>(null);

interface ActionLoggerProviderProps {
    children: ReactNode;
    maxLogs?: number;
}

/**
 * Provider for the global action logging system.
 * Wrap your app with this to enable sequential feedback across all components.
 */
export function ActionLoggerProvider({ children, maxLogs = 10 }: ActionLoggerProviderProps) {
    const logger = useActionLogger(maxLogs);

    return (
        <ActionLoggerContext.Provider value={logger}>
            {children}
        </ActionLoggerContext.Provider>
    );
}

/**
 * Hook to access the global action logger.
 * Must be used within ActionLoggerProvider.
 */
export function useGlobalActionLogger() {
    const context = useContext(ActionLoggerContext);
    if (!context) {
        throw new Error("useGlobalActionLogger must be used within ActionLoggerProvider");
    }
    return context;
}
