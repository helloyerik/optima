/**
 * Standard response type for all server actions.
 * Enables the "Living Terminal" feedback loop pattern.
 *
 * @example
 * // Success case
 * { success: true, data: task, log: "Task created: Buy groceries" }
 *
 * // Error case
 * { success: false, error: "Validation error", log: "Failed to create task" }
 */
export type ActionResult<T = void> = {
    /** Whether the action completed successfully */
    success: boolean;
    /** The returned data (only present on success) */
    data?: T;
    /** Human-readable log message for TUI display */
    log: string;
    /** Error message (only present on failure) */
    error?: string;
};

/**
 * Helper to create a successful action result.
 */
export function actionSuccess<T>(data: T, log: string): ActionResult<T> {
    return { success: true, data, log };
}

/**
 * Helper to create a successful action result with no data.
 */
export function actionOk(log: string): ActionResult<void> {
    return { success: true, log };
}

/**
 * Helper to create a failed action result.
 */
export function actionError(error: string, log?: string): ActionResult<never> {
    return { success: false, error, log: log || error };
}
