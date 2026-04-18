import type { Config } from "tailwindcss";

export default {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "#0d1117", // GitHub Dimmed Black
                foreground: "#c9d1d9", // GitHub Dimmed White
                panel: "#0d1117",
                overlay: "#161b22",

                // ANSI Palette
                ansi: {
                    black: "#484f58",
                    red: "#ff7b72",
                    green: "#3fb950",
                    yellow: "#d29922",
                    blue: "#58a6ff",
                    magenta: "#bc8cff",
                    cyan: "#39c5cf",
                    white: "#b1bac4",
                    brightBlack: "#6e7681",
                }
            },
            fontFamily: {
                mono: ["var(--font-jetbrains-mono)", "monospace"],
            },
            spacing: {
                // Character-based spacing approximation (assuming ~9px char width)
                'char': '1ch',
                'line': '1.2em',
            }
        },
    },
    plugins: [],
} satisfies Config;
