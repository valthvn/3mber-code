import { buildHostedPairingUrl } from "../../hostedPairing";
import { setPairingTokenOnUrl } from "@t3tools/shared/remote";

export function resolveDesktopPairingUrl(endpointUrl: string, credential: string): string {
  const url = new URL(endpointUrl);
  url.pathname = "/pair";
  return setPairingTokenOnUrl(url, credential).toString();
}

export function resolveHostedPairingUrl(endpointUrl: string, credential: string): string | null {
  const url = new URL(endpointUrl);
  if (url.protocol !== "https:") {
    return null;
  }

  return buildHostedPairingUrl({
    host: endpointUrl,
    token: credential,
  });
}

/** 3mber Connect pairing link: public tunnel origin plus the personal hosted site origin. */
export function resolvePersonalConnectPairingUrl(input: {
  readonly publicUrl: string;
  readonly credential: string;
  readonly hostedAppUrl?: string | null | undefined;
}): string | null {
  let url: URL;
  try {
    url = new URL(input.publicUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") {
    return null;
  }

  return buildHostedPairingUrl({
    host: url.origin,
    token: input.credential,
    hostedAppUrl: input.hostedAppUrl,
  });
}
