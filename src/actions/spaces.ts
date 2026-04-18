"use server";

import { requireUser } from "@/lib/auth";
import {
    validate,
    createSpaceSchema,
    deleteSpaceSchema,
} from "@/lib/validations";
import { ActionResult, actionSuccess, actionOk, actionError } from "@/types/actions";
import { revalidatePath } from "next/cache";

export type Space = {
    id: string;
    name: string;
    color: string | null;
    icon: string | null;
    is_archived: boolean | null;
    created_at: string;
    user_id: string;
};

/**
 * Fetches all active spaces for the current user.
 * @returns ActionResult with array of space objects.
 */
export async function getSpaces(): Promise<ActionResult<Space[]>> {
    try {
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("spaces")
            .select("*")
            .eq("user_id", user.id)
            .eq("is_archived", false)
            .order("created_at", { ascending: true });

        if (error) {
            console.error("Error fetching spaces:", error);
            return actionError("Database error", "Failed to fetch spaces");
        }

        const spaces = (data as Space[]) || [];
        return actionSuccess(spaces, `Loaded ${spaces.length} space${spaces.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to fetch spaces");
    }
}

/**
 * Creates a new space for the current user.
 * @param name - The name of the space.
 * @param color - (Optional) The color name for the space.
 * @returns ActionResult with the created space object.
 */
export async function createSpace(name: string, color?: string): Promise<ActionResult<Space>> {
    try {
        const input = validate(createSpaceSchema, { name, color });
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("spaces")
            .insert({
                user_id: user.id,
                name: input.name,
                color: input.color,
                is_archived: false
            })
            .select()
            .single();

        if (error) {
            console.error("Error creating space:", error);
            return actionError("Database error", "Failed to create space");
        }

        revalidatePath("/");
        return actionSuccess(data as Space, `Created space: ${input.name}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to create space");
    }
}

/**
 * Archives a space (soft delete).
 * @param spaceId - The ID of the space to archive.
 * @returns ActionResult indicating success/failure.
 */
export async function deleteSpace(spaceId: string): Promise<ActionResult<void>> {
    try {
        const input = validate(deleteSpaceSchema, { spaceId });
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("spaces")
            .update({ is_archived: true })
            .eq("id", input.spaceId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error deleting space:", error);
            return actionError("Database error", "Failed to archive space");
        }

        revalidatePath("/");
        return actionOk("Space archived");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to archive space");
    }
}
