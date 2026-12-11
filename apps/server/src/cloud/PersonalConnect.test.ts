import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import { EnvironmentId, type ExecutionEnvironmentDescriptor } from "@t3tools/contracts";
import type { RelayManagedEndpointRuntimeConfig } from "@t3tools/contracts/relay";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { HttpClient, HttpClientError, HttpClientRequest, HttpClientResponse } from "effect/http";

import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as ServerConfig from "../config.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as ManagedEndpointRuntime from "./ManagedEndpointRuntime.ts";
import * as PersonalConnect from "./PersonalConnect.ts";

const OWN_ENVIRONMENT_ID = EnvironmentId.make("env-personal-test");

let appliedConfigs: Array<RelayManagedEndpointRuntimeConfig | null> = [];
let connectorFacts: ManagedEndpointRuntime.ConnectorFacts | null = null;
let servedEnvironmentId = OWN_ENVIRONMENT_ID;
let servedStatus = 200;
let failTransport = false;

const reset = () => {
  appliedConfigs = [];
  connectorFacts = null;
  servedEnvironmentId = OWN_ENVIRONMENT_ID;
  servedStatus = 200;
  failTransport = false;
};

const descriptor = (): ExecutionEnvironmentDescriptor => ({
  environmentId: servedEnvironmentId,
  label: "Personal test",
  platform: { os: "linux", arch: "x64" },
  serverVersion: "0.0.0-test",
  capabilities: { repositoryIdentity: false },
});

const layerTest = PersonalConnect.layer.pipe(
  Layer.provide(
    ServerSecretStore.layer.pipe(
      Layer.provide(ServerConfig.layerTest(process.cwd(), { prefix: "t3-personal-connect-test-" })),
    ),
  ),
  Layer.provide(
    Layer.mock(ManagedEndpointRuntime.CloudManagedEndpointRuntime)({
      applyConfig: (config) =>
        Effect.sync(() => {
          appliedConfigs.push(config ? { ...config } : null);
          return config
            ? {
                status: "running",
                providerKind: "cloudflare_tunnel",
                pid: 4242,
              }
            : { status: "disabled" };
        }),
      inspectConnector: Effect.sync(() => connectorFacts),
    }),
  ),
  Layer.provide(
    Layer.mock(ServerEnvironment.ServerEnvironment)({
      getEnvironmentId: Effect.succeed(OWN_ENVIRONMENT_ID),
      getDescriptor: Effect.succeed(descriptor()),
    }),
  ),
  Layer.provide(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        failTransport
          ? Effect.fail(
              new HttpClientError.HttpClientError({
                reason: new HttpClientError.TransportError({
                  request: HttpClientRequest.get(request.url),
                  cause: new TypeError("fetch failed"),
                }),
              }),
            )
          : Effect.succeed(
              HttpClientResponse.fromWeb(
                request,
                Response.json(descriptor(), { status: servedStatus }),
              ),
            ),
      ),
    ),
  ),
);

const seedConnected = (service: PersonalConnect.PersonalConnect["Service"]) =>
  service.configure({
    enabled: true,
    tunnelToken: "tok-secret-123",
    publicUrl: "https://connect.example.test/",
    hostedAppUrl: "https://3mber-connect.vercel.app/",
  });

it.layer(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer))("PersonalConnect", (it) => {
  it.effect("normalizes origins and rejects non-origins", () =>
    Effect.gen(function* () {
      assert.strictEqual(
        PersonalConnect.normalizePersonalPublicUrl("https://Connect.Example.test:8443/"),
        "https://connect.example.test:8443",
      );
      assert.isNull(PersonalConnect.normalizePersonalPublicUrl("http://connect.example.test"));
      assert.isNull(
        PersonalConnect.normalizePersonalPublicUrl("https://connect.example.test/path"),
      );
      assert.isNull(PersonalConnect.normalizePersonalPublicUrl(""));
      assert.strictEqual(
        PersonalConnect.normalizePersonalHostedUrl("http://127.0.0.1:5173/"),
        "http://127.0.0.1:5173",
      );
      assert.isNull(PersonalConnect.normalizePersonalHostedUrl("http://3mber-connect.vercel.app"));
    }),
  );

  it.effect("saves settings, applies the tunnel token, and never returns the token", () =>
    Effect.gen(function* () {
      yield* Effect.sync(reset);
      const service = yield* PersonalConnect.PersonalConnect;

      const initial = yield* service.state;
      assert.isFalse(initial.enabled);
      assert.isFalse(initial.hasTunnelToken);
      assert.strictEqual(initial.status, "disabled");

      const configured = yield* seedConnected(service);
      assert.deepStrictEqual(appliedConfigs, [
        { providerKind: "cloudflare_tunnel", connectorToken: "tok-secret-123" },
      ]);
      assert.isTrue(configured.enabled);
      assert.isTrue(configured.hasTunnelToken);
      assert.strictEqual(configured.publicUrl, "https://connect.example.test");
      assert.strictEqual(configured.hostedAppUrl, "https://3mber-connect.vercel.app");
      assert.strictEqual(configured.status, "running");
      assert.notInclude(JSON.stringify(configured), "tok-secret-123");

      // A blank token keeps the stored one.
      appliedConfigs = [];
      const kept = yield* service.configure({
        enabled: true,
        publicUrl: "https://connect.example.test",
        hostedAppUrl: "https://3mber-connect.vercel.app",
      });
      assert.isTrue(kept.hasTunnelToken);
      assert.deepStrictEqual(appliedConfigs, [
        { providerKind: "cloudflare_tunnel", connectorToken: "tok-secret-123" },
      ]);
    }).pipe(Effect.provide(layerTest)),
  );

  it.effect("rejects an invalid public URL without applying anything", () =>
    Effect.gen(function* () {
      yield* Effect.sync(reset);
      const service = yield* PersonalConnect.PersonalConnect;
      const exit = yield* Effect.exit(
        service.configure({
          enabled: true,
          tunnelToken: "tok-secret-123",
          publicUrl: "http://connect.example.test",
          hostedAppUrl: null,
        }),
      );
      assert.isTrue(exit._tag === "Failure");
      if (exit._tag === "Failure") {
        assert.instanceOf(Cause.squash(exit.cause), PersonalConnect.PersonalConnectInvalidError);
      }
      assert.deepStrictEqual(appliedConfigs, []);
    }).pipe(Effect.provide(layerTest)),
  );

  it.effect("disabling clears the token and stops the connector", () =>
    Effect.gen(function* () {
      yield* Effect.sync(reset);
      const service = yield* PersonalConnect.PersonalConnect;
      yield* seedConnected(service);
      appliedConfigs = [];

      const cleared = yield* service.configure({
        enabled: false,
        clearTunnelToken: true,
        publicUrl: null,
        hostedAppUrl: null,
      });
      assert.deepStrictEqual(appliedConfigs, [null]);
      assert.isFalse(cleared.enabled);
      assert.isFalse(cleared.hasTunnelToken);
      assert.isNull(cleared.publicUrl);
      assert.strictEqual(cleared.status, "disabled");
    }).pipe(Effect.provide(layerTest)),
  );

  it.effect("restore applies the stored config only when enabled", () =>
    Effect.gen(function* () {
      yield* Effect.sync(reset);
      const service = yield* PersonalConnect.PersonalConnect;

      yield* service.restore;
      assert.deepStrictEqual(appliedConfigs, []);

      yield* seedConnected(service);
      appliedConfigs = [];
      yield* service.restore;
      assert.deepStrictEqual(appliedConfigs, [
        { providerKind: "cloudflare_tunnel", connectorToken: "tok-secret-123" },
      ]);
    }).pipe(Effect.provide(layerTest)),
  );

  it.effect("reachability follows connector facts and the served descriptor identity", () =>
    Effect.gen(function* () {
      yield* Effect.sync(reset);
      const service = yield* PersonalConnect.PersonalConnect;

      const off = yield* service.checkReachability;
      assert.strictEqual(off.status, "unreachable");
      if (off.status === "unreachable") assert.strictEqual(off.cause, "connector_not_running");

      yield* seedConnected(service);

      connectorFacts = {
        pid: 1,
        readyConnections: 0,
        hostname: null,
        origin: null,
        protocol: null,
      };
      const notReady = yield* service.checkReachability;
      assert.strictEqual(notReady.status, "unreachable");
      if (notReady.status === "unreachable")
        assert.strictEqual(notReady.cause, "connector_not_ready");

      connectorFacts = {
        pid: 1,
        readyConnections: 4,
        hostname: null,
        origin: null,
        protocol: "quic",
      };
      const reachable = yield* service.checkReachability;
      assert.strictEqual(reachable.status, "reachable");
      if (reachable.status === "reachable") {
        assert.strictEqual(reachable.readyConnections, 4);
        assert.strictEqual(reachable.protocol, "quic");
      }

      servedEnvironmentId = EnvironmentId.make("env-other-test");
      const wrongEnvironment = yield* service.checkReachability;
      assert.strictEqual(wrongEnvironment.status, "unreachable");
      if (wrongEnvironment.status === "unreachable") {
        assert.strictEqual(wrongEnvironment.cause, "unexpected_response");
      }
      servedEnvironmentId = OWN_ENVIRONMENT_ID;

      failTransport = true;
      const network = yield* service.checkReachability;
      assert.strictEqual(network.status, "unreachable");
      if (network.status === "unreachable") assert.strictEqual(network.cause, "dns_failed");
    }).pipe(Effect.provide(layerTest)),
  );
});
