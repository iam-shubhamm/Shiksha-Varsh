export const MAX_AVATAR_FILE_SIZE = 3 * 1024 * 1024;

const allowedAvatarTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function getAvatarFileValidationError(
  file: Pick<File, "size" | "type">,
): "unsupported-type" | "too-large" | null {
  if (!allowedAvatarTypes.has(file.type)) return "unsupported-type";
  if (file.size > MAX_AVATAR_FILE_SIZE) return "too-large";
  return null;
}

export function isAvatarStorageSetupError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("bucket not found") ||
    normalized.includes("row-level security") ||
    normalized.includes("permission denied")
  );
}
