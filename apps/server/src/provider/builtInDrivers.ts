import { OpenCodeDriver, type OpenCodeDriverEnv } from "@t3tools/provider-opencode/server";
import type {
  AnyProviderDriver,
  ProviderUsageReaderEnv,
} from "@t3tools/provider-core/server/driver";

// Fork "Muse": seul OpenCode est enregistre. Tous les autres agents/providers
// (Codex, Claude, Cursor/Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, ACP
// generique) ont ete retires du registre runtime.
export type BuiltInDriversEnv = OpenCodeDriverEnv;

export const BUILT_IN_DRIVERS: ReadonlyArray<AnyProviderDriver<BuiltInDriversEnv>> = [
  OpenCodeDriver,
];

export type BuiltInUsageReadersEnv = ProviderUsageReaderEnv<typeof OpenCodeDriver>;

/** Order matters: aggregation keeps the first duplicate record. */
export const BUILT_IN_USAGE_DRIVERS: ReadonlyArray<
  AnyProviderDriver<BuiltInDriversEnv, BuiltInUsageReadersEnv>
> = [OpenCodeDriver];
