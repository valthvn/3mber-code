import { useGT } from "gt-react";
import { useEffect, useState } from "react";
import { CheckIcon, DownloadIcon, LoaderCircleIcon } from "lucide-react";

import type { DesktopFirstRunInstallResult, DesktopFirstRunSetupState } from "@t3tools/contracts";

import { getFirstRunSetupBridge } from "../state/firstRunSetup";
import { Button } from "./ui/button";

// Session-scoped on purpose: an incomplete setup is offered again next
// launch instead of being dismissed forever. Installing, or skipping for
// this session, are the two ways out; there is no permanent hiding.
const DISMISSED_KEY = "3mber-code:first-run-setup-dismissed";

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    window.sessionStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // Storage unavailable: the gate simply returns next launch.
  }
}

type BusyStep = "opencode" | "bridge" | null;

/**
 * First-run gate (3mber fork): on a fresh machine the app asks to install the
 * OpenCode CLI first, then the Muse bridge, before the chat UI is usable.
 * Skipping is one click and sticks; installs run in the desktop host.
 */
export function FirstRunSetupGate() {
  const gt = useGT();
  const [state, setState] = useState<DesktopFirstRunSetupState | null>(null);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [busy, setBusy] = useState<BusyStep>(null);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Fully set up on arrival means the gate never shows; becoming complete
  // through the buttons shows the steps done with an explicit way in.
  const [arrivedComplete, setArrivedComplete] = useState(false);

  useEffect(() => {
    const bridge = getFirstRunSetupBridge();
    if (!bridge) return;
    let cancelled = false;
    void bridge
      .getState()
      .then((next) => {
        if (cancelled) return;
        setState(next);
        if (next.opencodeInstalled && next.bridgeInstalled) setArrivedComplete(true);
      })
      .catch(() => {
        if (!cancelled) setState(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === null || dismissed || arrivedComplete) return null;
  const complete = state.opencodeInstalled && state.bridgeInstalled;

  const runInstall = (step: Exclude<BusyStep, null>) => {
    const bridge = getFirstRunSetupBridge();
    if (!bridge || busy !== null) return;
    setBusy(step);
    setError(null);
    const pending =
      step === "opencode" ? bridge.installOpencode() : bridge.installBridge();
    void pending.then(
      (result: DesktopFirstRunInstallResult) => {
        setBusy(null);
        setState(result.state);
        setOutput(result.output || null);
        setError(result.error);
      },
      (cause: unknown) => {
        setBusy(null);
        setError(cause instanceof Error ? cause.message : String(cause));
      },
    );
  };

  const dismiss = () => {
    writeDismissed();
    setDismissed(true);
  };

  const stepRow = (input: {
    done: boolean;
    title: string;
    detail: string;
    buttonLabel: string;
    busyLabel: string;
    disabled: boolean;
    onClick: () => void;
    showSpinner: boolean;
  }) => (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4">
      <span
        className={
          input.done
            ? "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
            : "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground"
        }
        aria-hidden
      >
        {input.done ? (
          <CheckIcon className="size-3.5" />
        ) : input.showSpinner ? (
          <LoaderCircleIcon className="size-3.5 animate-spin" />
        ) : (
          <DownloadIcon className="size-3.5" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{input.title}</p>
        <p className="text-sm text-muted-foreground">{input.detail}</p>
        {!input.done ? (
          <Button
            className="mt-3"
            size="sm"
            disabled={input.disabled || busy !== null}
            onClick={input.onClick}
          >
            {input.showSpinner ? input.busyLabel : input.buttonLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={gt`Set up 3mber Code`}
        className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
      >
        <h1 className="text-lg font-semibold">{gt`Welcome to 3mber Code`}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {gt`Two one-time steps before your first session: the OpenCode CLI, then the Muse bridge (Tor relay for muse-* models in Europe).`}
        </p>
        <div className="mt-5 space-y-3">
          {stepRow({
            done: state.opencodeInstalled,
            title: gt`OpenCode CLI`,
            detail: state.opencodeInstalled
              ? gt`Installed.`
              : gt`Not installed. Runs the official installer; authenticate afterwards with opencode auth login.`,
            buttonLabel: gt`Install OpenCode`,
            busyLabel: gt`Installing OpenCode…`,
            disabled: false,
            onClick: () => runInstall("opencode"),
            showSpinner: busy === "opencode",
          })}
          {stepRow({
            done: state.bridgeInstalled,
            title: gt`Muse bridge`,
            detail: state.bridgeInstalled
              ? gt`Installed.`
              : state.bridgeSourceAvailable
                ? gt`Routes model calls via Tor (US exit) so muse-* models work in Europe.`
                : gt`The installer is not part of this build; run scripts/muse-bridge/install.sh from the repo.`,
            buttonLabel: gt`Install bridge`,
            busyLabel: gt`Installing bridge…`,
            disabled: !state.opencodeInstalled || !state.bridgeSourceAvailable,
            onClick: () => runInstall("bridge"),
            showSpinner: busy === "bridge",
          })}
        </div>
        {error !== null ? (
          <p className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {output !== null && output !== "" ? (
          <pre className="mt-4 max-h-40 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs whitespace-pre-wrap">
            {output}
          </pre>
        ) : null}
        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" size="sm" disabled={busy !== null} onClick={dismiss}>
            {gt`Skip for now`}
          </Button>
          <Button disabled={!complete || busy !== null} onClick={dismiss}>
            {gt`Open 3mber Code`}
          </Button>
        </div>
      </div>
    </div>
  );
}
