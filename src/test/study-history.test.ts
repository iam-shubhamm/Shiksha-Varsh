import { afterEach, describe, expect, it } from "vitest";
import { getSafeResumePath, getStudyResumePath } from "@/lib/study-history";

describe("study history navigation", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("keeps resume links on the current site", () => {
    expect(getSafeResumePath("/study/8/cbse/science?chapter=2&step=quiz")).toBe(
      "/study/8/cbse/science?chapter=2&step=quiz",
    );
    expect(getSafeResumePath("//malicious.example/path")).toBe("/");
    expect(getSafeResumePath("/\\\\malicious.example/path")).toBe("/");
  });

  it("preserves route context while adding the saved chapter and step", () => {
    window.history.replaceState(null, "", "/class1?board=cbse&subject=English");

    expect(getStudyResumePath({ chapter: "1", step: "lecture" })).toBe(
      "/class1?board=cbse&subject=English&chapter=1&step=lecture",
    );
  });
});
