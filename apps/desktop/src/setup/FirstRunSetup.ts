// @effect-diagnostics-next-line nodeBuiltinImport:off -- FileSystem.access has no execute check.
import * as NodeFSP from "node:fs/promises";

import type {
  DesktopFirstRunInstallResult,
  DesktopFirstRunSetupState,
} from "@t3tools/contracts";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import * as DesktopEnvironment from "../app/DesktopEnvironment.ts";
import { makeComponentLogger } from "../app/DesktopObservability.ts";

const { logInfo, logWarning } = makeComponentLogger("desktop-first-run-setup");

export class FirstRunSetupError extends Schema.TaggedError<FirstRunSetupError>()(
  "FirstRunSetupError",
  { message: Schema.String },
) {}

/** Output kept for the setup screen: enough to diagnose, bounded for IPC. */
const OUTPUT_TAIL_LIMIT = 4000;
const INSTALL_TIMEOUT = "5 minutes";

export interface FirstRunSetupPaths {
  readonly opencodeUserBinary: string;
  readonly bridgeWrapper: string;
  readonly bridgeConfig: string;
  readonly bridgeRelay: string;
}

export function firstRunSetupPaths(homeDir: string): FirstRunSetupPaths {
  return {
    opencodeUserBinary: `${homeDir}/.opencode/bin/opencode`,
    bridgeWrapper: `${homeDir}/.local/bin/opencode-muse-t3`,
    bridgeConfig: `${homeDir}/.local/share/opencode-tor/tor.json`,
    bridgeRelay: `${homeDir}/.local/share/opencode-tor/relay.js`,
  };
}

/** Where the packaged bridge installer may live, most specific first. */
export function bridgeSourceCandidates(input: {
  readonly envDir: string | undefined;
  readonly resourcesPath: string;
  readonly cwd: string;
  readonly moduleDir: string;
}): ReadonlyArray<string> {
  const candidates: Array<string> = [];
  if (input.envDir !== undefined && input.envDir !== "") candidates.push(input.envDir);
  candidates.push(`${input.resourcesPath}/muse-bridge`);
  candidates.push(`${input.cwd}/scripts/muse-bridge`);
  candidates.push(`${input.moduleDir}/../../../../scripts/muse-bridge`);
  candidates.push(`${input.moduleDir}/../../../scripts/muse-bridge`);
  return candidates;
}

export interface ResolveFirstRunStateInput {
  readonly homeDir: string;
  readonly pathDirs: ReadonlyArray<string>;
  readonly bridgeSourceAvailable: boolean;
  readonly isExecutable: (target: string) => Effect.Effect<boolean>;
  readonly exists: (target: string) => Effect.Effect<boolean>;
}

export const resolveFirstRunState = Effect.fn("FirstRunSetup.resolveState")(function* (
  input: ResolveFirstRunStateInput,
) {
  const paths = firstRunSetupPaths(input.homeDir);
  let opencodeInstalled = yield* input.isExecutable(paths.opencodeUserBinary);
  if (!opencodeInstalled) {
    for (const directory of input.pathDirs) {
      if (yield* input.isExecutable(`${directory}/opencode`)) {
        opencodeInstalled = true;
        break;
      }
    }
  }
  const bridgeInstalled =
    (yield* input.isExecutable(paths.bridgeWrapper)) &&
    (yield* input.exists(paths.bridgeConfig)) &&
    (yield* input.exists(paths.bridgeRelay));
  return {
    opencodeInstalled,
    bridgeInstalled,
    bridgeSourceAvailable: input.bridgeSourceAvailable,
  };
});

const tailOutput = (text: string): string =>
  text.length <= OUTPUT_TAIL_LIMIT ? text : text.slice(-OUTPUT_TAIL_LIMIT);

export class FirstRunSetup extends Context.Service<
  FirstRunSetup,
  {
    readonly getState: Effect.Effect<DesktopFirstRunSetupState, FirstRunSetupError>;
    readonly installOpencode: Effect.Effect<DesktopFirstRunInstallResult, FirstRunSetupError>;
    readonly installBridge: Effect.Effect<DesktopFirstRunInstallResult, FirstRunSetupError>;
  }
>()("@t3tools/desktop/setup/FirstRunSetup") {}

export const make = Effect.gen(function* () {
  const environment = yield* DesktopEnvironment.DesktopEnvironment;
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  // Live PATH, like DesktopCliCommand: shell discovery patches it after startup.
  const env = yield* HostProcess.Environment;
  const path = environment.path;
  const homeDir = environment.homeDirectory;
  const unsupportedPlatform = environment.platform !== "linux";
  const busy = yield* Ref.make(false);

  const fail = (message: string) => new FirstRunSetupError({ message });
  const exists = (target: string): Effect.Effect<boolean> =>
    fs.exists(target).pipe(Effect.orElseSucceed(() => false));
  const isExecutable = (target: string): Effect.Effect<boolean> =>
    Effect.tryPromise({
      try: () => NodeFSP.access(target, NodeFSP.constants.X_OK),
      catch: () => fail(`${target} is not executable.`),
    }).pipe(
      Effect.as(true),
      Effect.orElseSucceed(() => false),
    );

  const bridgeSourceDir = Effect.gen(function* () {
    const candidates = bridgeSourceCandidates({
      envDir: env.T3_MUSE_BRIDGE_DIR,
      resourcesPath: environment.resourcesPath,
      cwd: environment.rootDir,
      moduleDir: environment.dirname,
    });
    for (const candidate of candidates) {
      if (yield* exists(path.join(candidate, "install.sh"))) return candidate;
    }
    return null;
  });

  const computeState: Effect.Effect<DesktopFirstRunSetupState, FirstRunSetupError> = Effect.gen(
    function* () {
      if (unsupportedPlatform) {
        return {
          opencodeInstalled: true,
          bridgeInstalled: true,
          bridgeSourceAvailable: false,
        } satisfies DesktopFirstRunSetupState;
      }
      const sourceDir = yield* bridgeSourceDir;
      return yield* resolveFirstRunState({
        homeDir,
        pathDirs: (env.PATH ?? "").split(":").filter((entry) => entry.length > 0),
        bridgeSourceAvailable: sourceDir !== null,
        isExecutable,
        exists,
      });
    },
  );

  const runCaptured = (command: string, args: ReadonlyArray<string>) =>
    Effect.scoped(
      Effect.gen(function* () {
        const handle = yield* spawner.spawn(
          ChildProcess.make(command, args, { stdin: "ignore", extendEnv: true }),
        );
        const [stdout, stderr, exitCode] = yield* Effect.all(
          [
            handle.stdout.pipe(Stream.decodeText(), Stream.mkString),
            handle.stderr.pipe(Stream.decodeText(), Stream.mkString),
            handle.exitCode,
          ],
          { concurrency: "unbounded" },
        );
        return { exitCode, output: tailOutput(`${stdout}${stderr}`) };
      }),
    ).pipe(Effect.timeout(INSTALL_TIMEOUT));

  const runInstall = (
    step: "opencode" | "bridge",
    command: string,
    args: ReadonlyArray<string>,
  ): Effect.Effect<DesktopFirstRunInstallResult, FirstRunSetupError> =>
    Effect.gen(function* () {
      const claimed = yield* Ref.modify(busy, (current) => [current, true] as const);
      if (claimed) {
        return {
          ok: false,
          output: "",
          error: "Another installation is already in progress.",
          state: yield* computeState,
        } satisfies DesktopFirstRunInstallResult;
      }
      return yield* Effect.gen(function* () {
        const ran = yield* runCaptured(command, args).pipe(
          Effect.map((result) => ({ ...result, failure: null as string | null })),
          Effect.catchCause((cause) =>
            Effect.succeed({
              exitCode: -1,
              output: "",
              failure: `The ${step} installer could not finish (it may have timed out after 5 minutes or failed to start).`,
            }),
          ),
        );
        const state = yield* computeState;
        if (ran.failure !== null) {
          yield* logWarning(`${step} install failed to run`, { error: ran.failure });
          return { ok: false, output: ran.output, error: ran.failure, state };
        }
        const stepDone = step === "opencode" ? state.opencodeInstalled : state.bridgeInstalled;
        const ok = ran.exitCode === 0 && stepDone;
        if (ok) yield* logInfo(`${step} install finished`);
        else yield* logWarning(`${step} install did not complete`, { exitCode: ran.exitCode });
        return {
          ok,
          output: ran.output,
          error: ok
            ? null
            : ran.exitCode !== 0
              ? `The ${step} installer exited with code ${ran.exitCode}. See the output below.`
              : `The installer finished but ${step === "opencode" ? "OpenCode" : "the bridge"} was not detected afterwards. See the output below.`,
          state,
        } satisfies DesktopFirstRunInstallResult;
      }).pipe(Effect.ensuring(Ref.set(busy, false)));
    });

  const installOpencode: Effect.Effect<DesktopFirstRunInstallResult, FirstRunSetupError> =
    Effect.gen(function* () {
      if (unsupportedPlatform) {
        return yield* fail("Guided setup is only available on Linux in this build.");
      }
      // Official OpenCode installer, run only on the user's explicit click.
      return yield* runInstall("opencode", "bash", [
        "-c",
        "curl -fsSL https://opencode.ai/install | bash",
      ]);
    });

  const installBridge: Effect.Effect<DesktopFirstRunInstallResult, FirstRunSetupError> =
    Effect.gen(function* () {
      if (unsupportedPlatform) {
        return yield* fail("Guided setup is only available on Linux in this build.");
      }
      const sourceDir = yield* bridgeSourceDir;
      if (sourceDir === null) {
        return yield* fail(
          "The bridge installer is not included in this build. Run scripts/muse-bridge/install.sh from the repo instead.",
        );
      }
      const appimage = env.APPIMAGE;
      const args =
        appimage !== undefined && appimage !== "" && (yield* exists(appimage))
          ? [path.join(sourceDir, "install.sh"), appimage]
          : [path.join(sourceDir, "install.sh")];
      return yield* runInstall("bridge", "bash", args);
    });

  return {
    getState: computeState,
    installOpencode,
    installBridge,
  };
});

export const layer = Layer.effect(FirstRunSetup, make);
