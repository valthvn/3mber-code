import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import {
  resolveDesktopPairingUrl,
  resolveHostedPairingUrl,
  resolvePersonalConnectPairingUrl,
} from "./pairingUrls";

describe("settings pairing URL helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses direct backend pairing URLs for HTTP endpoints", () => {
    expect(resolveHostedPairingUrl("http://192.168.1.44:3773", "PAIRCODE")).toBeNull();
    expect(resolveDesktopPairingUrl("http://192.168.1.44:3773", "PAIRCODE")).toBe(
      "http://192.168.1.44:3773/pair#token=PAIRCODE",
    );
  });

  it("uses hosted pairing URLs for HTTPS endpoints", () => {
    vi.stubEnv("VITE_HOSTED_APP_URL", "https://preview.t3.codes");

    expect(resolveHostedPairingUrl("https://host.tailnet.example.ts.net:3773", "PAIRCODE")).toBe(
      "https://preview.t3.codes/pair?host=https%3A%2F%2Fhost.tailnet.example.ts.net%3A3773#token=PAIRCODE",
    );
  });

  it("builds personal connect links on the configured hosted origin", () => {
    expect(
      resolvePersonalConnectPairingUrl({
        publicUrl: "https://connect.example.com/",
        credential: "PAIRCODE",
        hostedAppUrl: "https://3mber-connect.vercel.app",
      }),
    ).toBe(
      "https://3mber-connect.vercel.app/pair?host=https%3A%2F%2Fconnect.example.com#token=PAIRCODE",
    );
    expect(
      resolvePersonalConnectPairingUrl({
        publicUrl: "http://connect.example.com",
        credential: "PAIRCODE",
        hostedAppUrl: "https://3mber-connect.vercel.app",
      }),
    ).toBeNull();
    expect(
      resolvePersonalConnectPairingUrl({
        publicUrl: "not a url",
        credential: "PAIRCODE",
        hostedAppUrl: "https://3mber-connect.vercel.app",
      }),
    ).toBeNull();
  });
});
