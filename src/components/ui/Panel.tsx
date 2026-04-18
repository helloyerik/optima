import { cn } from "@/lib/utils";

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
    title?: string;
    children: React.ReactNode;
    variant?: "default" | "active" | "error";
    headerExtra?: React.ReactNode;
    isFocused?: boolean;
}

export function Panel({ title, children, variant = "default", headerExtra, isFocused, className, ...props }: PanelProps) {
    const borderColor = isFocused
        ? "text-[var(--color-fg-accent)]"
        : {
            default: "text-[var(--color-fg-muted)]",
            active: "text-[var(--color-fg-accent)]",
            error: "text-[var(--color-fg-error)]",
        }[variant];

    return (
        <div className={cn("relative font-mono text-sm leading-none", borderColor, className)} {...props}>
            {/* Top Border */}
            <div className="flex select-none">
                <span>┌──</span>
                {title && <span className="px-2 font-bold uppercase text-[var(--color-fg-primary)]">[{title}]</span>}
                <span className="flex-1">─</span>
                {headerExtra && <span className="px-2">{headerExtra}</span>}
                <span>┐</span>
            </div>

            {/* Middle Content */}
            <div className="flex">
                <span className="select-none">│</span>
                <div className="flex-1 p-[1ch] text-[var(--color-fg-primary)] whitespace-pre-wrap">
                    {children}
                </div>
                <span className="select-none">│</span>
            </div>

            {/* Bottom Border */}
            <div className="flex select-none">
                <span>└──</span>
                <span className="flex-1">─</span>
                <span>┘</span>
            </div>
        </div>
    );
}
