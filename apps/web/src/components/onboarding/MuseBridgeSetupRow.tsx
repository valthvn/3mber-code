import { useGT } from "gt-react";
import { useEffect, useState } from "react";

import type { DesktopFirstRunSetupState } from "@t3tools/contracts";

import { getFirstRunSetupBridge } from "../../state/firstRunSetup";
import { Button } from "../ui/button";

/**
 * Optional Muse bridge install, offered inside the existing onboarding
 * page: without it OpenCode works normally (muse-* models may be
 * region-blocked in Europe); with it, model calls route through Tor.
 * Desktop-only (the installer runs in the desktop host); renders nothing
 * on web, where the same choice lives in Settings on the desktop app.
 */
export function MuseBridgeSetupRow() {
  const gt = useGT();
  const bridge = getFirstRunSetupBridge();
  const [state, setState] = useState<DesktopFirstRunSetupState | null>(null);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
    void bridge.installBridge().then(
      (result) => {
        setBusy(false);
        setState(result.state);
        setOutput(result.output || null);
        setError(result.error);
      },
      (cause: unknown) => {
        setBusy(false);
        setError(cause instanceof Error ? cause.message : String(cause));
      },
    );
  };

  return (
    <div className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-border px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{gt`Muse bridge (optional)`}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {state.bridgeInstalled
            ? gt`Installed. muse-* model calls route through Tor (US exit).`
            : gt`Routes muse-* model calls through Tor so they work in Europe. Without it, OpenCode works normally and muse-* may be region-blocked.`}
        </p>
        {error !== null ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
        {output !== null && output !== "" ? (
          <pre className="mt-2 max-h-32 overflow-auto rounded-md bg-muted/50 p-2 text-xs whitespace-pre-wrap">
            {output}
          </pre>
        ) : null}
      </div>
      {state.bridgeInstalled ? null : (
        <Button size="sm" variant="outline" disabled={busy} onClick={install}>
          {busy ? gt`Installing…` : gt`Install bridge`}
        </Button>
      )}
    </div>
  );
}
