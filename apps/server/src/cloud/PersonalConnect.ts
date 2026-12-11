import {
  ExecutionEnvironmentDescriptor,
  type EnvironmentConnectReachability,
  type EnvironmentPersonalConnectConfigureRequest,
  type EnvironmentPersonalConnectStateResult,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Result from "effect/Result";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { HttpClient, HttpClientError, HttpClientResponse } from "effect/http";

import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import {
  PERSONAL_CONNECT_ENABLED_SECRET,
  PERSONAL_CONNECT_HOSTED_URL_SECRET,
  PERSONAL_CONNECT_PUBLIC_URL_SECRET,
  PERSONAL_CONNECT_TUNNEL_TOKEN_SECRET,
  readPersonalConnectConfig,
  type PersonalConnectStoredConfig,
} from "./config.ts";
import * as ManagedEndpointRuntime from "./ManagedEndpointRuntime.ts";

export class PersonalConnectInvalidError extends Schema.TaggedError<PersonalConnectInvalidError>()(
  "PersonalConnectInvalidError",
  { message: Schema.String },
) {}

export class PersonalConnectInternalError extends Schema.TaggedError<PersonalConnectInternalError>()(
  "PersonalConnectInternalError",
  { message: Schema.String, cause: Schema.optional(Schema.Defect()) },
) {}

const isLoopbackHostname = (hostname: string) =>
  hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";

/** Public tunnel addresses are HTTPS origins only; returns the origin or null when invalid. */
export function normalizePersonalPublicUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      url.hostname === "" ||
      (url.pathname !== "/" && url.pathname !== "") ||
      url.search !== "" ||
      url.hash !== "" ||
      url.username !== "" ||
      url.password !== ""
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

/** The hosted site is an HTTPS origin (HTTP loopback allowed for development). */
export function normalizePersonalHostedUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    const isLoopbackHttp = url.protocol === "http:" && isLoopbackHostname(url.hostname);
    if (
      (url.protocol !== "https:" && !isLoopbackHttp) ||
      url.hostname === "" ||
      (url.pathname !== "/" && url.pathname !== "") ||
      url.search !== "" ||
      url.hash !== "" ||
      url.username !== "" ||
      url.password !== ""
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

const encodeSecret = (value: string) => new TextEncoder().encode(value);

const redactToken = (text: string, token: string | null): string =>
  token ? text.replaceAll(token, "<redacted>").slice(0, 300) : text.slice(0, 300);

export class PersonalConnect extends Context.Service<
  PersonalConnect,
  {
    readonly state: Effect.Effect<EnvironmentPersonalConnectStateResult>;
    readonly configure: (
      input: EnvironmentPersonalConnectConfigureRequest,
    ) => Effect.Effect<
      EnvironmentPersonalConnectStateResult,
      PersonalConnectInvalidError | PersonalConnectInternalError
    >;
    readonly checkReachability: Effect.Effect<EnvironmentConnectReachability>;
    /** Applies the stored tunnel config when enabled; safe to call on every boot. */
    readonly restore: Effect.Effect<void>;
  }
>()("t3/cloud/PersonalConnect") {}

const make = Effect.gen(function* () {
  const secrets = yield* ServerSecretStore.ServerSecretStore;
  const runtime = yield* ManagedEndpointRuntime.CloudManagedEndpointRuntime;
  const environment = yield* ServerEnvironment.ServerEnvironment;
  const httpClient = yield* HttpClient.HttpClient;
  const readConfig = readPersonalConnectConfig.pipe(
    Effect.provideService(ServerSecretStore.ServerSecretStore, secrets),
  );

  const lastStatus =
    yield* Ref.make<ManagedEndpointRuntime.CloudManagedEndpointRuntimeStatus | null>(null);
  const lastReachability = yield* Ref.make<EnvironmentConnectReachability | null>(null);

  const applyStored = Effect.fn("PersonalConnect.applyStored")(function* (
    config: PersonalConnectStoredConfig,
  ) {
    const status = yield* runtime.applyConfig(
      config.enabled && config.tunnelToken
        ? { providerKind: "cloudflare_tunnel", connectorToken: config.tunnelToken }
        : null,
    );
    yield* Ref.set(lastStatus, status);
    return status;
  });

  const restore = Effect.fn("PersonalConnect.restore")(function* () {
    const config = yield* readConfig;
    if (config.enabled && config.tunnelToken) {
      yield* applyStored(config);
    }
  });

  // The runtime asks for recovery when the connector cannot register; with no relay
  // allocation to fetch, re-applying the stored token is the whole recovery.
  yield* Effect.forkScoped(Stream.runForEach(runtime.recoveryRequests, () => restore()));

  const readState = Effect.fn("PersonalConnect.state")(function* () {
    const config = yield* readConfig;
    const facts = yield* runtime.inspectConnector.pipe(Effect.orElseSucceed(() => null));
    const status = yield* Ref.get(lastStatus);
    const reachability = yield* Ref.get(lastReachability);

    let mapped: EnvironmentPersonalConnectStateResult["status"] = "disabled";
    let statusReason: string | undefined;
    if (config.enabled) {
      if (status?.status === "failed") {
        mapped = "failed";
        statusReason = redactToken(status.reason, config.tunnelToken);
      } else if (status?.status === "unsupported") {
        mapped = "unsupported";
        statusReason = "cloudflared is not supported on this platform.";
      } else if (status?.status === "running" || facts !== null) {
        mapped = "running";
      } else if (!config.tunnelToken) {
        statusReason = "No Cloudflare tunnel token saved yet.";
      } else {
        statusReason = "The tunnel has not started yet.";
      }
    }

    return {
      enabled: config.enabled,
      hasTunnelToken: config.tunnelToken !== null,
      publicUrl: config.publicUrl,
      hostedAppUrl: config.hostedAppUrl,
      ...(facts?.hostname ? { tunnelHostname: facts.hostname } : {}),
      readyConnections: facts?.readyConnections ?? null,
      protocol: facts?.protocol ?? null,
      status: mapped,
      ...(statusReason ? { statusReason } : {}),
      ...(reachability ? { reachability } : {}),
    };
  });

  const unreachable = (
    checkedAt: string,
    cause: Extract<EnvironmentConnectReachability, { status: "unreachable" }>["cause"],
    reason: string,
    hint: string | null,
    fix: string,
  ): EnvironmentConnectReachability => ({
    status: "unreachable",
    checkedAt,
    cause,
    reason,
    hint,
    fix,
  });

  type FetchOutcome =
    | { readonly kind: "descriptor"; readonly environmentId: string }
    | { readonly kind: "http"; readonly status: number }
    | { readonly kind: "network" }
    | { readonly kind: "decode" };

  const checkReachability = Effect.fn("PersonalConnect.checkReachability")(function* () {
    const checkedAt = DateTime.formatIso(yield* DateTime.now);
    const finish = (result: EnvironmentConnectReachability) =>
      Ref.set(lastReachability, result).pipe(Effect.as(result));

    const config = yield* readConfig;
    if (!config.enabled || !config.tunnelToken) {
      return yield* finish(
        unreachable(
          checkedAt,
          "connector_not_running",
          "The 3mber Connect tunnel is off.",
          "Save a Cloudflare tunnel token with the tunnel turned on.",
          "Fill in the tunnel token in 3mber Connect settings, then run the check again.",
        ),
      );
    }

    const facts = yield* runtime.inspectConnector.pipe(Effect.orElseSucceed(() => null));
    if (facts?.readyConnections === 0) {
      return yield* finish(
        unreachable(
          checkedAt,
          "connector_not_ready",
          "cloudflared is running but has no ready edge connections yet.",
          "Wait a few seconds after starting it.",
          "Run the check again once the tunnel shows ready connections.",
        ),
      );
    }

    const origin = config.publicUrl ?? (facts?.hostname ? `https://${facts.hostname}` : null);
    if (origin === null) {
      return yield* finish(
        unreachable(
          checkedAt,
          "no_connector",
          "cloudflared has not reported a public hostname yet.",
          null,
          "Set the public URL in 3mber Connect settings, then run the check again.",
        ),
      );
    }

    const classifyError = (error: unknown): FetchOutcome => {
      if (error instanceof HttpClientError.HttpClientError) {
        return error.reason._tag === "DecodeError" || error.reason._tag === "EmptyBodyError"
          ? { kind: "decode" }
          : { kind: "network" };
      }
      return { kind: "decode" };
    };
    const outcome = yield* Effect.scoped(
      Effect.gen(function* () {
        const response = yield* httpClient.get(`${origin}/.well-known/t3/environment`);
        if (response.status !== 200) {
          return { kind: "http", status: response.status } satisfies FetchOutcome;
        }
        const descriptor = yield* HttpClientResponse.schemaBodyJson(ExecutionEnvironmentDescriptor)(
          response,
        );
        return {
          kind: "descriptor",
          environmentId: descriptor.environmentId,
        } satisfies FetchOutcome;
      }),
    ).pipe(Effect.result, Effect.timeoutOption(Duration.seconds(10)));

    if (Option.isNone(outcome)) {
      return yield* finish(
        unreachable(
          checkedAt,
          "timeout",
          `No answer from ${origin} within 10 seconds.`,
          null,
          "Check that the tunnel hostname resolves in Cloudflare DNS and points at this tunnel.",
        ),
      );
    }
    const value: FetchOutcome = Result.isFailure(outcome.value)
      ? classifyError(outcome.value.failure)
      : outcome.value.success;
    if (value.kind === "network") {
      return yield* finish(
        unreachable(
          checkedAt,
          "dns_failed",
          `Could not reach ${origin}.`,
          null,
          "Check the public hostname in Cloudflare DNS; it must be routed to this tunnel.",
        ),
      );
    }
    if (
      value.kind === "http" &&
      (value.status === 502 || value.status === 503 || value.status === 530)
    ) {
      return yield* finish(
        unreachable(
          checkedAt,
          "origin_unreachable",
          `Cloudflare answered ${value.status}: the tunnel is not reaching 3mber Code.`,
          "The public hostname must route to the local 3mber Code origin.",
          "In Cloudflare, point the public hostname at the local origin shown in these settings.",
        ),
      );
    }
    if (value.kind !== "descriptor") {
      return yield* finish(
        unreachable(
          checkedAt,
          "unexpected_response",
          `Unexpected answer from ${origin}.`,
          null,
          "Run the check again; if it stays, verify the hostname routes to this machine's 3mber Code.",
        ),
      );
    }

    const ownEnvironmentId = yield* environment.getEnvironmentId;
    if (value.environmentId !== ownEnvironmentId) {
      return yield* finish(
        unreachable(
          checkedAt,
          "unexpected_response",
          "The public address answered as a different environment.",
          null,
          "Point the hostname at this machine's 3mber Code, then run the check again.",
        ),
      );
    }

    return yield* finish({
      status: "reachable",
      checkedAt,
      readyConnections: facts?.readyConnections ?? null,
      protocol: facts?.protocol ?? null,
    });
  });

  const configure = Effect.fn("PersonalConnect.configure")(function* (
    input: EnvironmentPersonalConnectConfigureRequest,
  ) {
    const publicUrl = input.publicUrl === null ? null : normalizePersonalPublicUrl(input.publicUrl);
    if (input.publicUrl !== null && publicUrl === null) {
      return yield* new PersonalConnectInvalidError({
        message: "Public URL must be an HTTPS origin (for example https://connect.example.com).",
      });
    }
    const hostedAppUrl =
      input.hostedAppUrl === null ? null : normalizePersonalHostedUrl(input.hostedAppUrl);
    if (input.hostedAppUrl !== null && hostedAppUrl === null) {
      return yield* new PersonalConnectInvalidError({
        message:
          "Hosted site URL must be an HTTPS origin (for example https://3mber-connect.vercel.app).",
      });
    }

    const trimmedToken = input.tunnelToken?.trim() ?? "";
    const writes = Effect.gen(function* () {
      if (input.clearTunnelToken === true) {
        yield* secrets.remove(PERSONAL_CONNECT_TUNNEL_TOKEN_SECRET);
      } else if (trimmedToken !== "") {
        yield* secrets.set(PERSONAL_CONNECT_TUNNEL_TOKEN_SECRET, encodeSecret(trimmedToken));
      }
      yield* secrets.set(
        PERSONAL_CONNECT_ENABLED_SECRET,
        encodeSecret(input.enabled ? "true" : "false"),
      );
      if (publicUrl === null) {
        yield* secrets.remove(PERSONAL_CONNECT_PUBLIC_URL_SECRET);
      } else {
        yield* secrets.set(PERSONAL_CONNECT_PUBLIC_URL_SECRET, encodeSecret(publicUrl));
      }
      if (hostedAppUrl === null) {
        yield* secrets.remove(PERSONAL_CONNECT_HOSTED_URL_SECRET);
      } else {
        yield* secrets.set(PERSONAL_CONNECT_HOSTED_URL_SECRET, encodeSecret(hostedAppUrl));
      }
    }).pipe(
      Effect.mapError(
        (cause) =>
          new PersonalConnectInternalError({
            message: "Could not save the 3mber Connect settings.",
            cause,
          }),
      ),
    );
    yield* writes;

    const config = yield* readConfig;
    yield* applyStored(config);
    return yield* readState();
  });

  return PersonalConnect.of({
    state: readState(),
    configure,
    checkReachability: checkReachability(),
    restore: restore(),
  });
});

export const layer = Layer.effect(PersonalConnect, make);
