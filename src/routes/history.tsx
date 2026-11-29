import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Clock3, Loader2 } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { getSafeResumePath, getStudyHistory, type StudyHistoryEntry } from "@/lib/study-history";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "My learning — ShikshaVerse" },
      {
        name: "description",
        content: "Continue where you left off and review your ShikshaVerse study history.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [entries, setEntries] = useState<StudyHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setError("Account history is unavailable until Supabase authentication is configured.");
      setLoading(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (sessionError) {
          setError(sessionError.message);
          setLoading(false);
          return;
        }
        setUserId(data.session?.user.id ?? null);
        setLoading(false);
      })
      .catch((sessionError: unknown) => {
        setError(sessionError instanceof Error ? sessionError.message : String(sessionError));
        setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) {
      setEntries([]);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");
    getStudyHistory()
      .then((history) => {
        if (active) setEntries(history);
      })
      .catch((historyError: unknown) => {
        if (active)
          setError(historyError instanceof Error ? historyError.message : String(historyError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="min-h-screen">
      <SiteHeader nav={false} />
      <main className="mx-auto max-w-4xl px-5 py-10">
        <p className="text-sm font-semibold text-primary">Your account</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">My learning</h1>
        <p className="mt-2 text-muted-foreground">
          Pick up where you left off or review what you have studied.
        </p>

        {loading && (
          <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading your history…
          </div>
        )}
        {!loading && error && (
          <p
            role="alert"
            className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {!loading && !error && !userId && (
          <div className="mt-6 rounded-xl border bg-card p-6">
            <p className="font-semibold">Log in to see your learning history.</p>
            <Link
              to="/auth"
              className="mt-3 inline-block font-semibold text-primary hover:underline"
            >
              Log in or create an account
            </Link>
          </div>
        )}
        {!loading && !error && userId && entries.length === 0 && (
          <div className="mt-6 rounded-xl border bg-card p-6">
            <BookOpen className="h-6 w-6 text-primary" />
            <p className="mt-3 font-semibold">Your study history will appear here.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Open a chapter, lesson, or quiz while signed in to save your progress.
            </p>
          </div>
        )}

        {entries.length > 0 && (
          <ol className="mt-6 space-y-3">
            {entries.map((entry) => (
              <li key={entry.id} className="rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {entry.course} · {entry.subject}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold">{entry.title}</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock3 className="h-3.5 w-3.5" />
                      Last studied {new Date(entry.last_accessed_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${entry.status === "completed" ? "bg-success/15 text-success" : "bg-accent text-accent-foreground"}`}
                  >
                    {entry.status === "completed" ? "Completed" : "In progress"}
                  </span>
                </div>
                <a
                  href={getSafeResumePath(entry.resume_path)}
                  className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Continue learning
                </a>
              </li>
            ))}
          </ol>
        )}
      </main>
    </div>
  );
}
