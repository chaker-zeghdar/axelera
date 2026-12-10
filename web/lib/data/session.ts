import type { TablesUpdate } from "@/lib/database.types";
import type { Profile, Viewer } from "@/lib/types";
import { demoRead, demoWrite } from "@/lib/demo/store";
import { DEMO_EMAIL } from "@/lib/demo/seller";
import { DataError, isDemoMode, requireUserId, row, sb } from "./core";

/**
 * Whether this browser holds a Supabase session (read locally, no network call).
 * Demo mode has no auth, so the landing page always shows the signed-out actions.
 */
export async function hasSession(): Promise<boolean> {
  if (isDemoMode) return false;
  const { data } = await sb().auth.getSession();
  return data.session !== null;
}

/** The signed-in user and their profile, or null when signed out. */
export async function getViewer(): Promise<Viewer | null> {
  if (isDemoMode) {
    return demoRead((db) => ({ id: db.profile.id, email: DEMO_EMAIL, profile: db.profile }));
  }
  const { data, error } = await sb().auth.getUser();
  if (error || !data.user) return null;
  const profile = row<Profile>(
    await sb().from("profiles").select("*").eq("id", data.user.id).maybeSingle(),
    "Profile",
  );
  return { id: data.user.id, email: data.user.email ?? null, profile };
}

/** Fields a seller may change on their own profile (role/plan/budget are protected by a trigger). */
export type ProfileUpdate = Pick<
  TablesUpdate<"profiles">,
  "full_name" | "language" | "home_wilaya_id" | "category_ids" | "onboarded"
>;

export async function updateProfile(changes: ProfileUpdate): Promise<Profile> {
  if (isDemoMode) {
    return demoWrite((db) => {
      db.profile = { ...db.profile, ...changes, updated_at: new Date().toISOString() } as Profile;
      return db.profile;
    });
  }
  const id = await requireUserId();
  return row<Profile>(
    await sb().from("profiles").update(changes).eq("id", id).select("*").single(),
    "Profile",
  );
}

/** Admin: display names for user ids (RLS lets admins read every profile). */
export async function getProfileNames(ids: string[]): Promise<Record<string, string | null>> {
  if (ids.length === 0) return {};
  if (isDemoMode) {
    return demoRead((db) =>
      Object.fromEntries(
        ids.filter((id) => id === db.profile.id).map((id) => [id, db.profile.full_name]),
      ),
    );
  }
  const list = row<Pick<Profile, "id" | "full_name">[]>(
    await sb().from("profiles").select("id, full_name").in("id", ids),
    "Profiles",
  );
  return Object.fromEntries(list.map((p) => [p.id, p.full_name]));
}

export async function signOut(): Promise<void> {
  if (isDemoMode) return;
  const { error } = await sb().auth.signOut();
  if (error) throw new DataError("Could not sign out. Please try again.");
}
