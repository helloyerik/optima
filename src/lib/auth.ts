import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database.types";
import { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Ensures the user is authenticated and returns the supabase client and user object.
 * Throws an error if not authenticated.
 */
export async function requireUser(): Promise<{
    supabase: SupabaseClient<Database>;
    user: User;
}> {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("Not authenticated");
    }

    return { supabase, user };
}
