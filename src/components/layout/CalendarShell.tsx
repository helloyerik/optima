"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SearchModal } from "@/components/search/SearchModal";
import { ActiveTimer } from "@/components/timer";

interface CalendarShellProps {
    children: React.ReactNode;
}

export function CalendarShell({ children }: CalendarShellProps) {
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
        <div className="h-full p-4 font-mono text-sm flex flex-col">
            <div className="max-w-6xl flex-1 flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between mb-4 text-[var(--color-fg-muted)]">
                    <div className="flex items-center gap-6">
                        <Link href="/" className="hover:text-[var(--color-fg-primary)]">
                            Tasks
                        </Link>
                        <span className="text-[var(--color-fg-primary)]">Calendar</span>
                        <Link href="/habits" className="hover:text-[var(--color-fg-primary)]">
                            Habits
                        </Link>
                    </div>
                    <ActiveTimer />
                </div>

                {/* Content */}
                <div className="flex-1 min-h-0">
                    {children}
                </div>
            </div>

            <SearchModal isOpen={isSearchOpen} onClose={handleCloseSearch} />
        </div>
    );
}
