"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

export type PanelType = "tasks" | "sidebar" | "command" | "log" | "calendar";

interface UIContextType {
    activePanel: PanelType;
    setActivePanel: (panel: PanelType) => void;
    isCommandBarOpen: boolean;
    setCommandBarOpen: (open: boolean) => void;
}

const UIContext = createContext<UIContextType | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
    const [activePanel, setActivePanel] = useState<PanelType>("tasks");
    const [isCommandBarOpen, setCommandBarOpen] = useState(false);

    // Global keyboard listener for panel switching
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if typing in an input (unless it's a specific global hotkey)
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                if (e.key === "Escape") {
                    setCommandBarOpen(false);
                }
                return;
            }

            const key = e.key.toLowerCase();

            // Panel switching: Alt + Number (Common in terminal multiplexers like tmux/screen)
            if (e.altKey) {
                if (key === "1") setActivePanel("tasks");
                if (key === "2") setActivePanel("calendar");
                if (key === "3") setActivePanel("sidebar");
                if (key === "4") setActivePanel("log");
                return;
            }

            // Command bar toggle: / or :
            if ((key === "/" || key === ":") && !isCommandBarOpen) {
                e.preventDefault();
                setCommandBarOpen(true);
                return;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isCommandBarOpen]);

    return (
        <UIContext.Provider value={{
            activePanel,
            setActivePanel,
            isCommandBarOpen,
            setCommandBarOpen
        }}>
            {children}
        </UIContext.Provider>
    );
}

export function useUI() {
    const context = useContext(UIContext);
    if (!context) {
        throw new Error("useUI must be used within UIProvider");
    }
    return context;
}
