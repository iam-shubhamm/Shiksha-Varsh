import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  GraduationCap,
  Globe,
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  X,
  History,
  UserRound,
  Pencil,
  LifeBuoy,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LANGS, useT, type Lang } from "@/lib/i18n";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { useHelpWidget } from "@/components/HelpWidgetContext";

type HeaderAccount = {
  userId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};

export function LangSelect() {
  const { lang, setLang, t } = useT();
  return (
    <label className="relative flex h-8 items-center gap-1.5 rounded-full border border-white/40 bg-white pl-2.5 pr-7 text-xs font-medium text-foreground">
      <Globe className="h-3.5 w-3.5 text-primary" />
      <span className="sr-only">{t("language")}</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="cursor-pointer appearance-none bg-transparent outline-none"
      >
        {Object.entries(LANGS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted-foreground" />
    </label>
  );
}

function AuthButton() {
  const { t } = useT();
  const { setOpen: setHelpOpen } = useHelpWidget();
  const [account, setAccount] = useState<HeaderAccount | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) return;

    let active = true;
    function syncAccount(session: Session | null) {
      if (!session) {
        setAccount(null);
        return;
      }

      const { user } = session;
      const metadata = user.user_metadata;
      const name = typeof metadata["full_name"] === "string" ? metadata["full_name"] : "";
      const avatarPath = metadata["avatar_path"];
      setAccount({ userId: user.id, email: user.email ?? "", name, avatarUrl: null });

      if (typeof avatarPath !== "string") return;
      window.setTimeout(() => {
        void supabase.storage
          .from("avatars")
          .createSignedUrl(avatarPath, 60 * 60 * 24)
          .then(({ data: avatar, error }) => {
            if (!active) return;
            if (error) {
              console.error("Could not load profile photo.", error);
              return;
            }
            setAccount((current) =>
              current?.userId === user.id ? { ...current, avatarUrl: avatar.signedUrl } : current,
            );
          })
          .catch((error: unknown) => {
            if (active) console.error("Could not load profile photo.", error);
          });
      }, 0);
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active) syncAccount(data.session);
      })
      .catch((error: unknown) => {
        if (active) console.error("Could not read the signed-in account.", error);
      });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => syncAccount(session));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [configured]);
  if (account)
    return (
      <>
        <Link
          to="/history"
          title="My learning"
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">My learning</span>
        </Link>
        <div
          className="relative"
          onMouseEnter={() => setProfileMenuOpen(true)}
          onMouseLeave={() => setProfileMenuOpen(false)}
          onFocus={() => setProfileMenuOpen(true)}
          onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
              setProfileMenuOpen(false);
            }
          }}
        >
          <button
            type="button"
            title={account.email}
            aria-label={t("navProfile")}
            aria-expanded={profileMenuOpen}
            aria-controls="profile-actions"
            onClick={() => setProfileMenuOpen(true)}
            className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-white/70 bg-white/15 text-sm font-bold text-white transition duration-200 hover:bg-white/25 hover:brightness-110 hover:shadow-lg motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Avatar className="h-full w-full">
              {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" />}
              <AvatarFallback className="bg-white/15 text-white">
                {account.name.trim().slice(0, 1).toUpperCase() || <UserRound className="h-4 w-4" />}
              </AvatarFallback>
            </Avatar>
          </button>
          <div
            id="profile-actions"
            aria-label={t("navProfile")}
            className={`absolute right-0 top-full z-50 w-max min-w-40 pt-2 transition-all duration-150 ease-out motion-reduce:transition-none ${
              profileMenuOpen
                ? "visible translate-y-0 opacity-100"
                : "pointer-events-none invisible translate-y-1 opacity-0"
            }`}
          >
            <div className="rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
              <Link
                to="/profile"
                onClick={() => setProfileMenuOpen(false)}
                className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
              >
                <Pencil className="h-4 w-4" />
                {t("profileEdit")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setHelpOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
              >
                <LifeBuoy className="h-4 w-4" />
                {t("navHelp")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  void supabase.auth
                    .signOut()
                    .then(({ error }) => {
                      if (error) console.error("Could not sign out.", error);
                    })
                    .catch((error: unknown) => console.error("Could not sign out.", error));
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
              >
                <LogOut className="h-4 w-4" />
                {t("logout")}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  return (
    <Link
      to="/auth"
      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-primary hover:bg-white/90"
    >
      <LogIn className="h-3.5 w-3.5" /> {t("login")}
    </Link>
  );
}

export function SiteHeader({ nav = true }: { nav?: boolean }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const items = [
    ["top", t("navHome")],
    ["courses", t("navCourses")],
    ["features", t("navFeatures")],
    ["material", t("navMaterial")],
    ["how", t("navHow")],
  ] as const;
  useEffect(() => {
    if (nav) return;

    const selector = "[data-reveal]";
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer =
      !prefersReducedMotion && "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries, intersectionObserver) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                intersectionObserver.unobserve(entry.target);
              });
            },
            { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
          )
        : null;

    const reveal = (element: HTMLElement) => {
      if (!observer) {
        element.classList.add("is-visible");
        return;
      }
      if (element.classList.contains("scroll-reveal")) return;
      element.classList.add("scroll-reveal");
      observer.observe(element);
    };
    const discover = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.matches(selector)) reveal(node);
      node.querySelectorAll<HTMLElement>(selector).forEach(reveal);
    };

    discover(document.body);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach(discover));
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [nav]);

  return (
    <header className="sticky top-0 z-40 border-b border-primary/30 bg-primary text-primary-foreground shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline">ShikshaVerse</span>
        </Link>
        {nav && (
          <nav className="hidden items-center gap-5 text-sm font-medium text-white/85 lg:flex">
            {items.map(([id, l]) => (
              <a key={id} href={`/#${id}`} className="transition hover:text-white">
                {l}
              </a>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2">
          <LangSelect />
          {nav && (
            <button
              onClick={() => setOpen(!open)}
              aria-label="Menu"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/40 text-white lg:hidden"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
          <AuthButton />
        </div>
      </div>
      {nav && open && (
        <nav className="animate-rise border-t border-primary/20 bg-background px-5 py-3 text-foreground lg:hidden">
          {items.map(([id, l]) => (
            <a
              key={id}
              href={`/#${id}`}
              onClick={() => setOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              {l}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
