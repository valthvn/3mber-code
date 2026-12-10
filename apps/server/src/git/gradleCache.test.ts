import { describe, expect, it } from "@effect/vitest";

import { parseGradleUserHomeProperty, sharedGradleCacheWarning } from "./gradleCache.ts";

const base = {
  worktreePath: "/repos/app-worktrees/feature-a",
  worktreeCount: 2,
  hasGradleBuild: true,
  gradleUserHome: null,
  homeDir: "/home/dev",
} as const;

describe("sharedGradleCacheWarning", () => {
  it("stays quiet outside Gradle projects", () => {
    expect(sharedGradleCacheWarning({ ...base, hasGradleBuild: false })).toBeNull();
  });

  it("stays quiet while only one worktree exists", () => {
    expect(sharedGradleCacheWarning({ ...base, worktreeCount: 1 })).toBeNull();
  });

  it("warns when several worktrees fall back to ~/.gradle", () => {
    const warning = sharedGradleCacheWarning(base);
    expect(warning).toContain("2 worktrees");
    expect(warning).toContain("/home/dev/.gradle");
    expect(warning).toContain("GRADLE_USER_HOME");
  });

  it("warns when GRADLE_USER_HOME is shared outside the worktree", () => {
    const warning = sharedGradleCacheWarning({ ...base, gradleUserHome: "/mnt/caches/gradle" });
    expect(warning).toContain("/mnt/caches/gradle");
  });

  it("parses org.gradle.user.home from gradle.properties", () => {
    expect(parseGradleUserHomeProperty("org.gradle.daemon=true\n")).toBeNull();
    expect(
      parseGradleUserHomeProperty("org.gradle.user.home = ./.gradle-user-home \n"),
    ).toBe("./.gradle-user-home");
    expect(parseGradleUserHomeProperty("# org.gradle.user.home=/nope\n")).toBeNull();
  });

  it("stays quiet when GRADLE_USER_HOME lives inside the worktree", () => {
    const warning = sharedGradleCacheWarning({
      ...base,
      gradleUserHome: `${base.worktreePath}/.gradle-user-home`,
    });
    expect(warning).toBeNull();
  });
});
