"use client";

import { Terminal } from "@/components/terminal";
import { ActionLoggerProvider } from "@/contexts/ActionLoggerContext";
import { UIProvider } from "@/contexts/UIContext";

interface GlobalLayoutProps {
    children: React.ReactNode;
}

export function GlobalLayout({ children }: GlobalLayoutProps) {
    return (
        <ActionLoggerProvider maxLogs={50}>
            <UIProvider>
                <div className="h-screen flex bg-[var(--color-bg-main)]">
                    {/* Main content area */}
                    <div className="flex-1 overflow-auto">
                        {children}
                    </div>

                    {/* Fixed terminal on the right */}
                    <div className="w-80 flex-shrink-0 hidden md:block">
                        <Terminal />
                    </div>
                </div>
            </UIProvider>
        </ActionLoggerProvider>
    );
}
