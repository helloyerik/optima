export const parsePriority = (input: string): number => {
    const lower = input.toLowerCase().trim();
    if (['h', 'high', '3'].includes(lower)) return 3;
    if (['m', 'medium', 'med', '2'].includes(lower)) return 2;
    if (['l', 'low', '1'].includes(lower)) return 1;
    return 0; // Default/None
};

export const parseDeadline = (input: string): Date | null => {
    const trimmed = input.trim();
    if (!trimmed) return null;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    // Case 1: "DD" (10) -> 10th of current month
    if (/^\d{1,2}$/.test(trimmed)) {
        const day = parseInt(trimmed, 10);
        // Valid day check basic
        if (day < 1 || day > 31) return null;

        const date = new Date(currentYear, currentMonth, day);

        // If today is past this date, maybe user meant next month? 
        // For now, let's stick to strict "this month" unless specified
        // Logic: If entering "5" on the 20th, probably means next month? 
        // User spec: "10 means 10th of this month" -> Stick to literal interpretation for now.

        return date;
    }

    // Case 2: "DD/MM" (10/12) -> 10th of Dec this year
    if (/^\d{1,2}\/\d{1,2}$/.test(trimmed)) {
        const [day, month] = trimmed.split('/').map(n => parseInt(n, 10));
        if (month < 1 || month > 12 || day < 1 || day > 31) return null;
        return new Date(currentYear, month - 1, day);
    }

    // Case 3: "DD/MM/YYYY"
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
        const [day, month, year] = trimmed.split('/').map(n => parseInt(n, 10));
        if (month < 1 || month > 12 || day < 1 || day > 31) return null;
        return new Date(year, month - 1, day);
    }

    // Attempt standard parse last resort
    const standard = Date.parse(trimmed);
    if (!isNaN(standard)) return new Date(standard);

    return null;
};

export const parseRecurrence = (input: string): string | null => {
    const lower = input.toLowerCase().trim();
    if (['n', 'no', 'none', ''].includes(lower)) return null;

    // Shortcuts
    if (lower === 'd' || lower === 'daily') return 'FREQ=DAILY';
    if (lower === 'w' || lower === 'weekly') return 'FREQ=WEEKLY';
    if (lower === 'm' || lower === 'monthly') return 'FREQ=MONTHLY';
    if (lower === 'y' || lower === 'yearly') return 'FREQ=YEARLY';

    // If user typed actual RRULE, just return it uppercased
    if (lower.startsWith('freq=')) return input.toUpperCase();

    return null;
};
