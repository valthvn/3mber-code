import { msg, T, useGT, useMessages } from "gt-react";
import { useEffect, useState } from "react";

import type { DesktopFirstRunSetupState } from "@t3tools/contracts";

import { getFirstRunSetupBridge } from "~/state/firstRunSetup";
import { Button } from "../ui/button";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { m } from "../../i18n/messages";
import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

/**
 * Muse bridge state + install, in desktop Settings. Installing flips model
 * traffic to the bridge on the next provider start: the OpenCode driver
 * prefers the wrapper binary when it exists and falls back to the system
 * CLI otherwise.
 */
export function MuseBridgeSettingsRow() {
  const gt = useGT();
  const resolve = useMessages();
  const searchableSetting = useSearchableSetting();
  const bridge = getFirstRunSetupBridge();
  const [state, setState] = useState<DesktopFirstRunSetupState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bridge) return;
    let cancelled = false;
    void bridge
      .getState()
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch(() => {
        if (!cancelled) setState(null);
      });
    return () => {
      cancelled = true;
    };
  }, [bridge]);

  if (!bridge || state === null) return null;

  const install = () => {
    if (busy) return;
    setBusy(true);
    void bridge.installBridge().then(
      (result) => {
        setBusy(false);
        setState(result.state);
        if (!result.ok) {
          toastManager.add(
            stackedThreadToast({
              type: "error",
              title: m(msg("Could not install the Muse bridge")),
              description: result.error ?? result.output,
            }),
          );
        }
      },
      (cause: unknown) => {
        setBusy(false);
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: m(msg("Could not install the Muse bridge")),
            description:
              cause instanceof Error ? cause.message : m(msg("Something went wrong.")),
          }),
        );
      },
    );
  };

  const description = state.bridgeInstalled
    ? resolve(msg("Installed. muse-* model calls route through Tor (US exit)."))
    : resolve(
        msg(
          "Optional bridge: routes muse-* calls through Tor so they work in Europe. Without it, OpenCode works normally.",
        ),
      );

  return (
    <SettingsRow
      {...searchableSetting("muse-bridge")}
      description={description}
      control={
        state.bridgeInstalled ? (
          <span className="text-sm text-muted-foreground">{gt`Installed`}</span>
        ) : (
          <Button size="sm" variant="outline" disabled={busy} onClick={install}>
            {busy ? gt`Installing…` : <T>Install bridge</T>}
          </Button>
        )
      }
    />
  );
}
