import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import {
  bridgeSourceCandidates,
  firstRunSetupPaths,
  resolveFirstRunState,
} from "./FirstRunSetup.ts";

const executable = (installed: ReadonlySet<string>) => (target: string) =>
  Effect.succeed(installed.has(target));
const existing = (present: ReadonlySet<string>) => (target: string) =>
  Effect.succeed(present.has(target));
const runState = (input: Parameters<typeof resolveFirstRunState>[0]) =>
  Effect.runPromise(resolveFirstRunState(input));

describe("firstRunSetupPaths", () => {
  it("points inside the user's home, never at the repo", () => {
    const paths = firstRunSetupPaths("/home/dev");
    expect(paths.opencodeUserBinary).toBe("/home/dev/.opencode/bin/opencode");
    expect(paths.bridgeWrapper).toBe("/home/dev/.local/bin/opencode-muse-t3");
    expect(paths.bridgeConfig).toBe("/home/dev/.local/share/opencode-tor/tor.json");
    expect(paths.bridgeRelay).toContain("/home/dev/.local/share/opencode-tor/relay.js");
  });
});

describe("bridgeSourceCandidates", () => {
  it("puts the env override and packaged resources first", () => {
    const candidates = bridgeSourceCandidates({
      envDir: "/opt/bridge",
      resourcesPath: "/app/resources",
      cwd: "/repo",
      moduleDir: "/repo/apps/desktop/dist-electron/setup",
    });
    expect(candidates[0]).toBe("/opt/bridge");
    expect(candidates[1]).toBe("/app/resources/muse-bridge");
    expect(candidates).toContain("/repo/scripts/muse-bridge");
  });

  it("skips an empty env override", () => {
    const candidates = bridgeSourceCandidates({
      envDir: "",
      resourcesPath: "/app/resources",
      cwd: "/repo",
      moduleDir: "/repo/apps/desktop/src/setup",
    });
    expect(candidates[0]).toBe("/app/resources/muse-bridge");
  });
});

describe("resolveFirstRunState", () => {
  const homeDir = "/home/dev";

  it("detects OpenCode at the curl-installer path", async () => {
    const paths = firstRunSetupPaths(homeDir);
    const state = await runState({
      homeDir,
      pathDirs: [],
      bridgeSourceAvailable: false,
      isExecutable: executable(new Set([paths.opencodeUserBinary])),
      exists: existing(new Set()),
    });
    expect(state.opencodeInstalled).toBe(true);
    expect(state.bridgeInstalled).toBe(false);
  });

  it("detects OpenCode on PATH when the user binary is absent", async () => {
    const state = await runState({
      homeDir,
      pathDirs: ["/usr/bin", "/opt/bin"],
      bridgeSourceAvailable: true,
      isExecutable: executable(new Set(["/opt/bin/opencode"])),
      exists: existing(new Set()),
    });
    expect(state.opencodeInstalled).toBe(true);
    expect(state.bridgeSourceAvailable).toBe(true);
  });

  it("requires wrapper, config and relay together for the bridge", async () => {
    const paths = firstRunSetupPaths(homeDir);
    const partial = await runState({
      homeDir,
      pathDirs: [],
      bridgeSourceAvailable: true,
      isExecutable: executable(new Set([paths.bridgeWrapper])),
      exists: existing(new Set([paths.bridgeConfig])),
    });
    expect(partial.bridgeInstalled).toBe(false);

    const full = await runState({
      homeDir,
      pathDirs: [],
      bridgeSourceAvailable: true,
      isExecutable: executable(new Set([paths.bridgeWrapper])),
      exists: existing(new Set([paths.bridgeConfig, paths.bridgeRelay])),
    });
    expect(full.bridgeInstalled).toBe(true);
  });
});
