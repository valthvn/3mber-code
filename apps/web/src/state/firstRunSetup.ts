import type { DesktopBridge } from "@t3tools/contracts";

export type FirstRunSetupBridge = NonNullable<DesktopBridge["firstRunSetup"]>;

export function getFirstRunSetupBridge(): FirstRunSetupBridge | undefined {
  return typeof window === "undefined" ? undefined : window.desktopBridge?.firstRunSetup;
}
