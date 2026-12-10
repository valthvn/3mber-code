import {
  DesktopFirstRunInstallResultSchema,
  DesktopFirstRunSetupStateSchema,
} from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import * as FirstRunSetup from "../../setup/FirstRunSetup.ts";
import * as IpcChannels from "../channels.ts";
import { makeIpcMethod } from "../DesktopIpc.ts";

export const getFirstRunSetupState = makeIpcMethod({
  channel: IpcChannels.FIRST_RUN_SETUP_GET_STATE_CHANNEL,
  payload: Schema.Void,
  result: DesktopFirstRunSetupStateSchema,
  handler: Effect.fn("desktop.ipc.firstRunSetup.getState")(function* () {
    return yield* (yield* FirstRunSetup.FirstRunSetup).getState;
  }),
});

export const installFirstRunOpencode = makeIpcMethod({
  channel: IpcChannels.FIRST_RUN_SETUP_INSTALL_OPENCODE_CHANNEL,
  payload: Schema.Void,
  result: DesktopFirstRunInstallResultSchema,
  handler: Effect.fn("desktop.ipc.firstRunSetup.installOpencode")(function* () {
    return yield* (yield* FirstRunSetup.FirstRunSetup).installOpencode;
  }),
});

export const installFirstRunBridge = makeIpcMethod({
  channel: IpcChannels.FIRST_RUN_SETUP_INSTALL_BRIDGE_CHANNEL,
  payload: Schema.Void,
  result: DesktopFirstRunInstallResultSchema,
  handler: Effect.fn("desktop.ipc.firstRunSetup.installBridge")(function* () {
    return yield* (yield* FirstRunSetup.FirstRunSetup).installBridge;
  }),
});
