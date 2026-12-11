import {
  ProviderDriverKind,
  type ProviderInstallCancelInput,
  type ProviderInstallState,
  type ProviderInstanceId,
  ProviderSetupError,
  type ProviderSetupInput,
} from "@t3tools/contracts";
import { OpenCodeSettings } from "@t3tools/provider-opencode/settings";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";

import * as ServerSettings from "../serverSettings.ts";
import { deriveProviderInstanceConfigMap } from "./ProviderInstanceRegistryHydration.ts";
import * as ProviderInstanceRegistry from "./ProviderInstanceRegistry.ts";
import * as ProviderRegistry from "./ProviderRegistry.ts";
import * as VendorCliInstallation from "./VendorCliInstallation.ts";
import {
  mergeProviderInstanceEnvironment,
  withVendorCliInstallPath,
} from "@t3tools/provider-core/server/instanceEnvironment";

// 3mber fork: OpenCode is the only provider, so installation routes through
// the vendor script only (see @t3tools/shared/vendorCliInstall). The managed
// runtimes the upstream antigravity/codex routes used are gone with them.
const OPENCODE = ProviderDriverKind.make("opencode");
const decodeOpenCodeSettings = Schema.decodeUnknownEffect(OpenCodeSettings);
// Binary paths that still mean "the OpenCode this install manages": the
// bare command, the curl-installer location, and the bridge wrapper.
const MANAGED_BINARY_PATHS = new Set(["opencode", "~/.opencode/bin/opencode", "~/.local/bin/opencode-muse-t3"]);

export class ProviderInstallation extends Context.Service<
  ProviderInstallation,
  {
    readonly start: (
      input: ProviderSetupInput,
    ) => Effect.Effect<ProviderInstallState, ProviderSetupError>;
    readonly cancel: (
      input: ProviderInstallCancelInput,
    ) => Effect.Effect<ProviderInstallState, ProviderSetupError>;
    readonly subscribe: (
      input: ProviderSetupInput,
    ) => Stream.Stream<ProviderInstallState, ProviderSetupError>;
    readonly remove: (
      input: ProviderSetupInput,
    ) => Effect.Effect<ProviderInstallState, ProviderSetupError>;
  }
>()("t3/provider/providerInstallation") {}

type InstallationError = VendorCliInstallation.VendorCliInstallationError;

/** One instance's installer: the vendor's own script. */
interface InstallRoute {
  readonly start: Effect.Effect<ProviderInstallState, InstallationError>;
  readonly cancel: (operationId: string) => Effect.Effect<ProviderInstallState, InstallationError>;
  readonly changes: Stream.Stream<ProviderInstallState>;
}

const make = Effect.fn("makeProviderInstallation")(function* () {
  const vendorInstallation = yield* VendorCliInstallation.VendorCliInstallation;
  const instances = yield* ProviderInstanceRegistry.ProviderInstanceRegistry;
  const providers = yield* ProviderRegistry.ProviderRegistry;
  const settings = yield* ServerSettings.ServerSettingsService;
  const scope = yield* Effect.scope;

  const readEntries = Effect.fn("ProviderInstallation.readEntries")(function* (
    instanceId: ProviderInstanceId,
    operation: string,
  ) {
    const current = yield* settings.getSettings.pipe(
      Effect.mapError(
        () =>
          new ProviderSetupError({
            instanceId,
            operation,
            detail: "Could not read provider installation settings.",
          }),
      ),
    );
    return deriveProviderInstanceConfigMap(current);
  });

  const requireRoute = Effect.fn("ProviderInstallation.requireRoute")(function* (
    instanceId: ProviderInstanceId,
    operation: string,
    refuseCustomExecutable = false,
  ) {
    const instance = yield* instances.getInstance(instanceId);
    const driver = instance?.driverKind;
    if (driver !== OPENCODE) {
      return yield* new ProviderSetupError({
        instanceId,
        operation,
        detail: "Installation is not available for this provider instance.",
      });
    }
    const entries = yield* readEntries(instanceId, operation);
    const entry = entries[instanceId];
    const invalidConfig = () =>
      new ProviderSetupError({
        instanceId,
        operation,
        detail: "The provider instance configuration is invalid.",
      });
    const config = yield* decodeOpenCodeSettings(entry?.config ?? {}).pipe(
      Effect.mapError(invalidConfig),
    );
    const binaryPath = config.binaryPath.trim();
    if (refuseCustomExecutable && binaryPath !== "" && !MANAGED_BINARY_PATHS.has(binaryPath)) {
      return yield* new ProviderSetupError({
        instanceId,
        operation,
        detail:
          "This instance uses a custom executable. Clear its binary path to manage installation in 3mber Code.",
      });
    }
    // The vendor script installs into these folders, so its verify step must look there too.
    const env = yield* withVendorCliInstallPath(
      yield* mergeProviderInstanceEnvironment(entry?.environment),
    );
    const route: InstallRoute = {
      start: vendorInstallation.start({ driver: "opencode", env }),
      cancel: (operationId) => vendorInstallation.cancel("opencode", operationId),
      changes: vendorInstallation.changes("opencode"),
    };
    return { driver, route };
  });

  const failure = (instanceId: ProviderInstanceId) => (error: InstallationError) =>
    new ProviderSetupError({ instanceId, operation: error.operation, detail: error.detail });

  const refreshDriverInstances = Effect.fn("ProviderInstallation.refreshDriverInstances")(
    function* (driver: ProviderDriverKind) {
      const all = yield* instances.listInstances;
      yield* Effect.forEach(
        all.filter((instance) => instance.driverKind === driver),
        (instance) => providers.refreshInstance(instance.instanceId),
        { discard: true },
      );
    },
  );

  const succeededOnce = (changes: Stream.Stream<ProviderInstallState>) =>
    changes.pipe(
      Stream.filter((state) => state.operationId !== null && state.phase === "succeeded"),
      Stream.changesWith((previous, next) => previous.operationId === next.operationId),
    );

  // Watched for the server's lifetime: the provider update flow starts installs too, and one
  // can finish while every client is disconnected. An operation is checked once.
  yield* vendorInstallation.changes("opencode").pipe(
    succeededOnce,
    Stream.runForEach(() => refreshDriverInstances(OPENCODE).pipe(Effect.ignore({ log: true }))),
    Effect.forkIn(scope),
  );

  const start = Effect.fn("ProviderInstallation.start")(function* (input: ProviderSetupInput) {
    const { route } = yield* requireRoute(input.instanceId, "install", true);
    return yield* route.start.pipe(Effect.mapError(failure(input.instanceId)));
  });

  const cancel = Effect.fn("ProviderInstallation.cancel")(function* (
    input: ProviderInstallCancelInput,
  ) {
    const { route } = yield* requireRoute(input.instanceId, "cancel-install");
    return yield* route.cancel(input.operationId).pipe(Effect.mapError(failure(input.instanceId)));
  });

  const subscribe = (input: ProviderSetupInput) =>
    Stream.unwrap(
      requireRoute(input.instanceId, "observe-install").pipe(
        Effect.map(({ route }) => route.changes),
      ),
    );

  const remove = Effect.fn("ProviderInstallation.remove")(function* (input: ProviderSetupInput) {
    // Vendor-script installs are not managed downloads, so there is nothing safe to delete.
    yield* requireRoute(input.instanceId, "remove-install", true);
    return yield* new ProviderSetupError({
      instanceId: input.instanceId,
      operation: "remove-install",
      detail:
        "3mber Code did not install this CLI, so it cannot remove it. Use the vendor's uninstall steps.",
    });
  });

  return { start, cancel, subscribe, remove };
});

export const layer = Layer.effect(ProviderInstallation, make());
