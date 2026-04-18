"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SearchModal } from "@/components/search/SearchModal";
import { ActiveTimer } from "@/components/timer";

interface AppShellProps {
    children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setIsSearchOpen(true);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleCloseSearch = useCallback(() => {
        setIsSearchOpen(false);
    }, []);

    return (
        <div className="h-full p-4 font-mono text-sm">
            <div className="max-w-4xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-4 text-[var(--color-fg-muted)]">
                    <div className="flex items-center gap-6">
                        <span className="text-[var(--color-fg-primary)]">Tasks</span>
                        <Link href="/calendar" className="hover:text-[var(--color-fg-primary)]">
                            Calendar
                        </Link>
                        <Link href="/habits" className="hover:text-[var(--color-fg-primary)]">
                            Habits
                        </Link>
                    </div>
                    <ActiveTimer />
                </div>

                {/* Content */}
                {children}
            </div>

            <SearchModal isOpen={isSearchOpen} onClose={handleCloseSearch} />
        </div>
    );
}
