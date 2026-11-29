import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { ArrowLeft, Camera, Loader2, Save, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SiteHeader } from "@/components/SiteHeader";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { getAvatarFileValidationError, isAvatarStorageSetupError } from "@/lib/profile";
import { useT } from "@/lib/i18n";

type ProfileFields = {
  fullName: string;
  role: string;
  institution: string;
  location: string;
  bio: string;
};

const emptyProfile: ProfileFields = {
  fullName: "",
  role: "",
  institution: "",
  location: "",
  bio: "",
};

const fieldClass =
  "w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My profile — ShikshaVerse" },
      { name: "description", content: "View and update your ShikshaVerse profile." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useT();
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fields, setFields] = useState<ProfileFields>(emptyProfile);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!isSupabaseConfigured()) {
        setError("Profile is unavailable because authentication is not configured.");
        setLoading(false);
        return;
      }

      try {
        const { data, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!data.user) {
          await navigate({ to: "/auth" });
          return;
        }

        if (!active) return;
        setUserId(data.user.id);
        setEmail(data.user.email ?? "");
        const metadata = data.user.user_metadata;
        setFields({
          fullName: typeof metadata["full_name"] === "string" ? metadata["full_name"] : "",
          role:
            typeof metadata["professional_role"] === "string" ? metadata["professional_role"] : "",
          institution: typeof metadata["institution"] === "string" ? metadata["institution"] : "",
          location: typeof metadata["location"] === "string" ? metadata["location"] : "",
          bio: typeof metadata["bio"] === "string" ? metadata["bio"] : "",
        });

        const avatarPath = metadata["avatar_path"];
        if (typeof avatarPath === "string") {
          const { data: avatar, error: avatarError } = await supabase.storage
            .from("avatars")
            .createSignedUrl(avatarPath, 60 * 60);
          if (avatarError) throw avatarError;
          if (active) setAvatarUrl(avatar.signedUrl);
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [navigate]);

  function updateField(key: keyof ProfileFields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;

    setError("");
    setNotice("");
    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: fields.fullName.trim(),
          professional_role: fields.role.trim(),
          institution: fields.institution.trim(),
          location: fields.location.trim(),
          bio: fields.bio.trim(),
        },
      });
      if (updateError) throw updateError;
      setNotice(t("profileSaved"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    const validationError = getAvatarFileValidationError(file);
    if (validationError) {
      setError(t(validationError === "too-large" ? "profilePhotoTooLarge" : "profilePhotoType"));
      setNotice("");
      return;
    }
    if (!userId) return;

    setError("");
    setNotice("");
    setUploading(true);
    const path = `${userId}/avatar`;
    try {
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: true,
      });
      if (uploadError) throw uploadError;

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_path: path },
      });
      if (metadataError) throw metadataError;

      const { data: avatar, error: urlError } = await supabase.storage
        .from("avatars")
        .createSignedUrl(path, 60 * 60);
      if (urlError) throw urlError;
      setAvatarUrl(avatar.signedUrl);
      setNotice(t("profilePhotoUpdated"));
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : String(uploadError);
      setError(
        isAvatarStorageSetupError(message)
          ? `${t("profilePhotoStorageSetup")} Details: ${message}`
          : message,
      );
    } finally {
      setUploading(false);
    }
  }

  const initials = fields.fullName.trim().slice(0, 1).toUpperCase() || (
    <UserRound className="h-7 w-7" />
  );

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {t("navHome")}
        </Link>
        <section className="mt-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold text-primary">{t("profileEyebrow")}</p>
            <h1 className="mt-1 text-2xl font-bold">{t("profileTitle")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t("profileDescription")}</p>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("profileLoading")}
            </div>
          ) : !userId ? (
            <div className="mt-6 space-y-3">
              <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                {error || t("profileAuthUnavailable")}
              </p>
              <Link
                to="/auth"
                className="inline-flex text-sm font-semibold text-primary hover:underline"
              >
                {t("authLogin")}
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-7 flex flex-wrap items-center gap-4 border-b pb-6">
                <Avatar className="h-20 w-20 border">
                  {avatarUrl && <AvatarImage src={avatarUrl} alt={t("profilePhotoAlt")} />}
                  <AvatarFallback className="bg-primary/10 text-xl font-semibold text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{t("profilePhoto")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("profilePhotoHelp")}</p>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:bg-muted">
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                    {uploading ? t("profileUploading") : t("profileChangePhoto")}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploading}
                      onChange={uploadAvatar}
                    />
                  </label>
                  {error && (
                    <p
                      role="alert"
                      className="mt-2 max-w-xl rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                    >
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p
                      role="status"
                      className="mt-2 max-w-xl rounded-lg bg-secondary/10 p-3 text-sm text-secondary"
                    >
                      {notice}
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={saveProfile} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("fullName")}
                    <input
                      className={fieldClass}
                      value={fields.fullName}
                      maxLength={100}
                      required
                      onChange={(event) => updateField("fullName", event.target.value)}
                      autoComplete="name"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("profileEmail")}
                    <input className={fieldClass} value={email} readOnly />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("profileRole")}
                    <input
                      className={fieldClass}
                      value={fields.role}
                      maxLength={100}
                      onChange={(event) => updateField("role", event.target.value)}
                      autoComplete="organization-title"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">
                    {t("profileInstitution")}
                    <input
                      className={fieldClass}
                      value={fields.institution}
                      maxLength={150}
                      onChange={(event) => updateField("institution", event.target.value)}
                      autoComplete="organization"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                    {t("profileLocation")}
                    <input
                      className={fieldClass}
                      value={fields.location}
                      maxLength={120}
                      onChange={(event) => updateField("location", event.target.value)}
                      autoComplete="address-level2"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                    {t("profileBio")}
                    <textarea
                      className={`${fieldClass} min-h-24 resize-y`}
                      value={fields.bio}
                      maxLength={500}
                      onChange={(event) => updateField("bio", event.target.value)}
                    />
                  </label>
                </div>

                <div className="flex justify-end border-t pt-4">
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {saving ? t("profileSaving") : t("profileSave")}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
