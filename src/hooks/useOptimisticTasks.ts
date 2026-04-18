"use client";

import { useOptimistic, useCallback, useTransition } from "react";
import type { Task, ScoredTask } from "@/actions/tasks";

type OptimisticAction =
    | { type: "toggle"; taskId: string; completed: boolean }
    | { type: "delete"; taskId: string }
    | { type: "create"; task: Task }
    | { type: "updatePriority"; taskId: string; priority: number }
    | { type: "updateTitle"; taskId: string; title: string }
    | { type: "reset"; tasks: (Task | ScoredTask)[] };

function tasksReducer(
    state: (Task | ScoredTask)[],
    action: OptimisticAction
): (Task | ScoredTask)[] {
    switch (action.type) {
        case "toggle":
            return state.map((task) =>
                task.id === action.taskId
                    ? { ...task, is_completed: action.completed }
                    : task
            );

        case "delete":
            return state.filter((task) => task.id !== action.taskId);

        case "create":
            return [action.task, ...state];

        case "updatePriority":
            return state.map((task) =>
                task.id === action.taskId
                    ? { ...task, priority: action.priority }
                    : task
            );

        case "updateTitle":
            return state.map((task) =>
                task.id === action.taskId
                    ? { ...task, title: action.title }
                    : task
            );

        case "reset":
            return action.tasks;

        default:
            return state;
    }
}

/**
 * Hook for optimistic task updates.
 * Updates UI immediately, then syncs with server.
 */
export function useOptimisticTasks(initialTasks: (Task | ScoredTask)[]) {
    const [optimisticTasks, addOptimisticUpdate] = useOptimistic(
        initialTasks,
        tasksReducer
    );
    const [isPending, startTransition] = useTransition();

    const optimisticToggle = useCallback(
        (taskId: string, completed: boolean, serverAction: () => Promise<void>) => {
            startTransition(async () => {
                addOptimisticUpdate({ type: "toggle", taskId, completed });
                await serverAction();
            });
        },
        [addOptimisticUpdate]
    );

    const optimisticDelete = useCallback(
        (taskId: string, serverAction: () => Promise<void>) => {
            startTransition(async () => {
                addOptimisticUpdate({ type: "delete", taskId });
                await serverAction();
            });
        },
        [addOptimisticUpdate]
    );

    const optimisticCreate = useCallback(
        (tempTask: Task, serverAction: () => Promise<void>) => {
            startTransition(async () => {
                addOptimisticUpdate({ type: "create", task: tempTask });
                await serverAction();
            });
        },
        [addOptimisticUpdate]
    );

    const optimisticUpdatePriority = useCallback(
        (taskId: string, priority: number, serverAction: () => Promise<void>) => {
            startTransition(async () => {
                addOptimisticUpdate({ type: "updatePriority", taskId, priority });
                await serverAction();
            });
        },
        [addOptimisticUpdate]
    );

    const optimisticUpdateTitle = useCallback(
        (taskId: string, title: string, serverAction: () => Promise<void>) => {
            startTransition(async () => {
                addOptimisticUpdate({ type: "updateTitle", taskId, title });
                await serverAction();
            });
        },
        [addOptimisticUpdate]
    );

    const resetTasks = useCallback(
        (tasks: (Task | ScoredTask)[]) => {
            startTransition(() => {
                addOptimisticUpdate({ type: "reset", tasks });
            });
        },
        [addOptimisticUpdate]
    );

    return {
        tasks: optimisticTasks,
        isPending,
        optimisticToggle,
        optimisticDelete,
        optimisticCreate,
        optimisticUpdatePriority,
        optimisticUpdateTitle,
        resetTasks,
    };
}
