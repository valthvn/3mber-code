import {
  AuthAccessWriteScope,
  AuthRelayConfigureScope,
  AuthRelayReadScope,
  AuthStandardClientScopes,
  formatConnectReachable,
  type EnvironmentConnectReachability,
  type EnvironmentId,
} from "@t3tools/contracts";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { useGT, useMessages } from "gt-react";
import { useEffect, useState } from "react";

import { checkPersonalConnect, configurePersonalConnect } from "~/cloud/linkEnvironmentAtoms";
import { usePersonalConnectState } from "~/cloud/personalConnectState";
import { configuredHostedAppUrl } from "../../hostedPairing";
import { authEnvironment } from "~/state/auth";
import { readEnvironmentScope, useEnvironmentScope, usePreparedConnection } from "~/state/session";
import { useAtomCommand } from "~/state/use-atom-command";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { resolvePersonalConnectPairingUrl } from "./pairingUrls";
import { SettingsSection } from "./settingsLayout";

/**
 * 3mber Connect: this machine's own Cloudflare Tunnel plus the hosted site.
 * Pairing is direct (the environment's own sessions), so no relay account is
 * involved; the tunnel token never leaves the server.
 */
export function PersonalConnectSettings({
  environmentId,
}: {
  readonly environmentId: EnvironmentId;
}) {
  const gt = useGT();
  const resolve = useMessages();
  const canRead = useEnvironmentScope(environmentId, AuthRelayReadScope);
  const canConfigure = useEnvironmentScope(environmentId, AuthRelayConfigureScope);
  const { data, error, isPending, refresh } = usePersonalConnectState(environmentId);
  const prepared = usePreparedConnection(environmentId);

  const configure = useAtomCommand(configurePersonalConnect, { reportFailure: false });
  const check = useAtomCommand(checkPersonalConnect, { reportFailure: false });
  const createPairingCredential = useAtomCommand(authEnvironment.createPairingCredential, {
    reportFailure: false,
  });

  const [initialized, setInitialized] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [token, setToken] = useState("");
  const [publicUrl, setPublicUrl] = useState("");
  const [hostedAppUrl, setHostedAppUrl] = useState("");
  const [checkResult, setCheckResult] = useState<EnvironmentConnectReachability | null>(null);
  const [busy, setBusy] = useState<"save" | "check" | "copy" | null>(null);

  useEffect(() => {
    if (data !== null && !initialized) {
      setEnabled(data.enabled);
      setPublicUrl(data.publicUrl ?? "");
      setHostedAppUrl(data.hostedAppUrl ?? configuredHostedAppUrl());
      setInitialized(true);
    }
  }, [data, initialized]);

  const localPort = (() => {
    if (prepared._tag !== "Some") return null;
    try {
      const url = new URL(prepared.value.httpBaseUrl);
      return url.port || (url.protocol === "https:" ? "443" : "80");
    } catch {
      return null;
    }
  })();

  const effectivePublicUrl =
    publicUrl.trim().replace(/\/+$/, "") ||
    data?.publicUrl ||
    (data?.tunnelHostname ? `https://${data.tunnelHostname}` : "");

  const shownReachability = checkResult ?? data?.reachability ?? null;

  const statusText = (): string => {
    if (data === null) return isPending && canRead ? gt`Loading…` : "";
    switch (data.status) {
      case "running":
        return data.readyConnections !== null
          ? formatConnectReachable({
              status: "reachable",
              checkedAt: "",
              readyConnections: data.readyConnections,
              protocol: data.protocol,
            })
          : gt`Tunnel starting…`;
      case "failed":
        return data.statusReason ?? gt`Tunnel failed.`;
      case "unsupported":
        return data.statusReason ?? gt`Tunnel unsupported on this platform.`;
      default:
        return data.enabled
          ? (data.statusReason ?? gt`Tunnel off.`)
          : gt`Tunnel off — this machine is reachable only on this network.`;
    }
  };

  const failureDescription = (result: Parameters<typeof squashAtomCommandFailure>[0]): string => {
    const err = squashAtomCommandFailure(result);
    return err instanceof Error
      ? (thrownErrorMessage(err, resolve) ?? err.message)
      : gt`Something went wrong.`;
  };

  const handleSave = async () => {
    if (busy !== null) return;
    setBusy("save");
    const trimmedToken = token.trim();
    const result = await configure({
      target: { environmentId },
      config: {
        enabled,
        ...(trimmedToken ? { tunnelToken: trimmedToken } : {}),
        publicUrl: publicUrl.trim() ? publicUrl.trim() : null,
        hostedAppUrl: hostedAppUrl.trim() ? hostedAppUrl.trim() : null,
      },
    });
    setBusy(null);
    if (result._tag === "Success") {
      setToken("");
      setCheckResult(null);
      refresh();
      toastManager.add(
        stackedThreadToast({ type: "success", title: gt`3mber Connect settings saved` }),
      );
    } else if (!isAtomCommandInterrupted(result)) {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Could not save 3mber Connect settings`,
          description: failureDescription(result),
        }),
      );
    }
  };

  const handleCheck = async () => {
    if (busy !== null) return;
    setBusy("check");
    const result = await check({ target: { environmentId } });
    setBusy(null);
    if (result._tag === "Success") {
      setCheckResult(result.value);
    } else if (!isAtomCommandInterrupted(result)) {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Could not check 3mber Connect`,
          description: failureDescription(result),
        }),
      );
    }
  };

  const handleCopyLink = async () => {
    if (busy !== null) return;
    if (
      !readEnvironmentScope(environmentId, AuthAccessWriteScope) ||
      !AuthStandardClientScopes.every((scope) => readEnvironmentScope(environmentId, scope))
    ) {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Could not create a connection link`,
          description: gt`This connection cannot create pairing links.`,
        }),
      );
      return;
    }
    setBusy("copy");
    const result = await createPairingCredential({
      environmentId,
      input: { label: "3mber Connect", scopes: [...AuthStandardClientScopes] },
    });
    setBusy(null);
    if (result._tag !== "Success") {
      if (!isAtomCommandInterrupted(result)) {
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: gt`Could not create a connection link`,
            description: failureDescription(result),
          }),
        );
      }
      return;
    }
    const link = resolvePersonalConnectPairingUrl({
      publicUrl: effectivePublicUrl,
      credential: result.value.credential,
      hostedAppUrl: hostedAppUrl.trim() ? hostedAppUrl.trim() : null,
    });
    if (link === null) {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Could not create a connection link`,
          description: gt`Set a public HTTPS URL for the tunnel first.`,
        }),
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toastManager.add(
        stackedThreadToast({
          type: "success",
          title: gt`Connection link copied`,
          description: gt`Open it in a browser on the device you want to pair.`,
        }),
      );
    } catch {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Could not copy the link`,
          description: link,
        }),
      );
    }
  };

  return (
    <SettingsSection
      title={gt`3mber Connect`}
      description={gt`Reach this machine from any browser through your own Cloudflare Tunnel and hosted site. Pairing is direct — no account or relay in between.`}
    >
      <div className="flex flex-col gap-4 px-4 py-3">
        {!canRead ? (
          <p className="text-sm text-muted-foreground">
            {gt`This connection cannot view 3mber Connect settings.`}
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {error ?? statusText()}
              {data?.tunnelHostname && !data.publicUrl
                ? gt` Public hostname reported by cloudflared: ${{ hostname: data.tunnelHostname }}`
                : ""}
            </p>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">{gt`Turn on the tunnel`}</span>
              <Switch
                checked={enabled}
                disabled={!canConfigure || busy !== null}
                aria-label={gt`Turn on the 3mber Connect tunnel`}
                onCheckedChange={setEnabled}
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{gt`Cloudflare tunnel token`}</span>
              <Input
                type="password"
                autoComplete="off"
                disabled={!canConfigure}
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder={
                  data?.hasTunnelToken
                    ? gt`Saved token (leave blank to keep it)`
                    : gt`Paste the tunnel token from Cloudflare Zero Trust`
                }
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{gt`Public URL`}</span>
              <Input
                disabled={!canConfigure}
                value={publicUrl}
                onChange={(event) => setPublicUrl(event.target.value)}
                placeholder="https://connect.example.com"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{gt`Hosted site URL`}</span>
              <Input
                disabled={!canConfigure}
                value={hostedAppUrl}
                onChange={(event) => setHostedAppUrl(event.target.value)}
                placeholder="https://3mber-connect.vercel.app"
              />
            </label>

            <p className="text-xs text-muted-foreground">
              {gt`In Cloudflare Zero Trust, create a tunnel and add a public hostname that routes to `}
              {localPort ? `http://localhost:${localPort}` : "http://localhost:3773"}
              {gt`. The hostname needs a domain whose DNS is on Cloudflare. The token stays on this machine; it is never shown again after saving.`}
            </p>

            {shownReachability ? (
              <p className="text-xs text-muted-foreground">
                {shownReachability.status === "reachable"
                  ? formatConnectReachable(shownReachability)
                  : `${shownReachability.reason} ${shownReachability.fix}`}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void handleSave()} disabled={!canConfigure || busy !== null}>
                {busy === "save" ? gt`Saving…` : gt`Save`}
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleCheck()}
                disabled={!canRead || busy !== null}
              >
                {busy === "check" ? gt`Checking…` : gt`Test connection`}
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleCopyLink()}
                disabled={!canConfigure || busy !== null || !effectivePublicUrl}
              >
                {busy === "copy" ? gt`Creating link…` : gt`Copy connection link`}
              </Button>
            </div>
          </>
        )}
      </div>
    </SettingsSection>
  );
}
