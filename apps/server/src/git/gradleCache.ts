/**
 * Gradle and Loom keep mutable caches (file locks, transformed artifacts, native
 * libraries) in GRADLE_USER_HOME, ~/.gradle by default. Every worktree of a
 * project inherits that same directory, so concurrent builds in several
 * worktrees can corrupt it. Detect that arrangement and warn instead of letting
 * a build fail with an opaque cache error.
 */

/** Files that mark the worktree root as a Gradle build. */
export const GRADLE_BUILD_FILES: ReadonlyArray<string> = [
  "settings.gradle",
  "settings.gradle.kts",
  "build.gradle",
  "build.gradle.kts",
  "gradlew",
];

export interface GradleCacheSharing {
  readonly worktreePath: string;
  /** Distinct worktree paths registered for the app, this one included. */
  readonly worktreeCount: number;
  readonly hasGradleBuild: boolean;
  readonly gradleUserHome: string | null;
  readonly homeDir: string;
}

/** Reads org.gradle.user.home from gradle.properties content, when set. */
export function parseGradleUserHomeProperty(propertiesText: string): string | null {
  const match = /^\s*org\.gradle\.user\.home\s*=\s*(.+?)\s*$/m.exec(propertiesText);
  return match?.[1] !== undefined && match[1] !== "" ? match[1] : null;
}

/** The warning detail for a shared Gradle cache, or null when sharing is safe. */
export function sharedGradleCacheWarning(input: GradleCacheSharing): string | null {
  if (!input.hasGradleBuild || input.worktreeCount < 2) return null;
  const configured = input.gradleUserHome?.trim();
  const cache = configured !== undefined && configured !== "" ? configured : joinHome(input.homeDir);
  if (isInside(input.worktreePath, cache)) return null;
  return `Shared Gradle cache: ${input.worktreeCount} worktrees use ${cache}. Concurrent Gradle/Loom builds can corrupt it; set GRADLE_USER_HOME to a per-worktree directory.`;
}

function joinHome(homeDir: string): string {
  const home = homeDir.replace(/\/+$/, "");
  return home === "" ? ".gradle" : `${home}/.gradle`;
}

function isInside(parent: string, candidate: string): boolean {
  const normalizedParent = parent.replace(/\/+$/, "");
  return candidate === normalizedParent || candidate.startsWith(`${normalizedParent}/`);
}
