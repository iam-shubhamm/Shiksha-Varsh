import { describe, expect, it } from "vitest";
import {
  getAvatarFileValidationError,
  isAvatarStorageSetupError,
  MAX_AVATAR_FILE_SIZE,
} from "@/lib/profile";

describe("profile photo validation", () => {
  it("allows supported image files up to and including 3 MB", () => {
    expect(
      getAvatarFileValidationError({ type: "image/png", size: MAX_AVATAR_FILE_SIZE }),
    ).toBeNull();
  });

  it("rejects images larger than 3 MB", () => {
    expect(
      getAvatarFileValidationError({ type: "image/jpeg", size: MAX_AVATAR_FILE_SIZE + 1 }),
    ).toBe("too-large");
  });

  it("rejects unsupported image types", () => {
    expect(getAvatarFileValidationError({ type: "image/gif", size: 100 })).toBe("unsupported-type");
  });

  it("recognizes missing avatar bucket and storage policies", () => {
    expect(isAvatarStorageSetupError("Bucket not found")).toBe(true);
    expect(isAvatarStorageSetupError("new row violates row-level security policy")).toBe(true);
    expect(isAvatarStorageSetupError("The uploaded image is too large")).toBe(false);
  });
});
