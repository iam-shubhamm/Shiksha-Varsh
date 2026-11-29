import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type StudyHistoryEntry = Tables<"study_history">;
export type StudyProgress = Omit<
  StudyHistoryEntry,
  "id" | "user_id" | "status" | "last_accessed_at" | "completed_at"
>;

export async function saveStudyProgress(progress: StudyProgress, completed = false): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userData.user;
  if (!user) return;

  const now = new Date().toISOString();
  const { data: existing, error: lookupError } = await supabase
    .from("study_history")
    .select("id")
    .eq("user_id", user.id)
    .eq("activity_key", progress.activity_key)
    .maybeSingle();

  if (lookupError) throw lookupError;

  if (existing) {
    const { error } = await supabase
      .from("study_history")
      .update({
        title: progress.title,
        course: progress.course,
        subject: progress.subject,
        resume_path: progress.resume_path,
        last_accessed_at: now,
        ...(completed ? { status: "completed", completed_at: now } : {}),
      })
      .eq("id", existing.id)
      .eq("user_id", user.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from("study_history").insert({
    ...progress,
    user_id: user.id,
    status: completed ? "completed" : "in_progress",
    last_accessed_at: now,
    completed_at: completed ? now : null,
  });
  if (error) throw error;
}

export async function getStudyHistory(): Promise<StudyHistoryEntry[]> {
  if (!isSupabaseConfigured()) {
    throw new Error("Study history is unavailable because authentication is not configured.");
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from("study_history")
    .select("*")
    .eq("user_id", userData.user.id)
    .order("last_accessed_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return data;
}

export function trackStudyProgress(progress: StudyProgress, completed = false): void {
  void saveStudyProgress(progress, completed).catch((error: unknown) => {
    console.error("Could not save study progress.", error);
  });
}

export function getSafeResumePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  const url = new URL(path, "https://shiksha.invalid");
  if (url.origin !== "https://shiksha.invalid") return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

export function getStudyResumePath(params: Record<string, string | null>): string {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function updateStudyResumeLocation(params: Record<string, string | null>): string {
  const path = getStudyResumePath(params);
  window.history.replaceState(window.history.state, "", path);
  return path;
}
