import { useAtomValue } from "@effect/atom-react";
import {
  AuthRelayReadScope,
  type EnvironmentId,
  type EnvironmentPersonalConnectStateResult,
} from "@t3tools/contracts";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import * as Cause from "effect/Cause";
import { useGT, useMessages } from "gt-react";
import { AsyncResult, Atom } from "effect/reactivity";

import { connectionAtomRuntime } from "../connection/runtime";
import { appAtomRegistry } from "../rpc/atomRegistry";
import { readEnvironmentScope, useEnvironmentScope } from "../state/session";
import { readPersonalConnectState, type CloudLinkTarget } from "./linkEnvironment";

const personalConnectStateAtom = Atom.family((environmentId: EnvironmentId) =>
  connectionAtomRuntime
    .atom(readPersonalConnectState({ target: { environmentId } }))
    .pipe(
      Atom.swr({ staleTime: 5_000, revalidateOnMount: true }),
      Atom.setIdleTTL(5 * 60_000),
      Atom.withLabel(`personal-connect:${environmentId}`),
    ),
);

const EMPTY_PERSONAL_CONNECT_STATE_ATOM = Atom.make(
  AsyncResult.success<EnvironmentPersonalConnectStateResult | null>(null),
).pipe(Atom.keepAlive, Atom.withLabel("personal-connect:null"));

function refreshPersonalConnectState(target: CloudLinkTarget | null): void {
  if (target && readEnvironmentScope(target.environmentId, AuthRelayReadScope)) {
    appAtomRegistry.refresh(personalConnectStateAtom(target.environmentId));
  }
}

export function usePersonalConnectState(environmentId: EnvironmentId | null) {
  const gt = useGT();
  const resolve = useMessages();
  const canRead = useEnvironmentScope(environmentId, AuthRelayReadScope);
  const target: CloudLinkTarget | null = environmentId === null ? null : { environmentId };
  const atom =
    environmentId !== null && canRead
      ? personalConnectStateAtom(environmentId)
      : EMPTY_PERSONAL_CONNECT_STATE_ATOM;
  const result = useAtomValue(atom);
  const refresh = () => {
    refreshPersonalConnectState(target);
  };
  let error: string | null = null;
  if (result._tag === "Failure") {
    const cause = Cause.squash(result.cause);
    error =
      (cause instanceof Error ? thrownErrorMessage(cause, resolve) : null) ??
      gt`Could not read 3mber Connect state.`;
  }

  return {
    data: result._tag === "Failure" ? null : AsyncResult.getOrElse(result, () => null),
    error,
    isPending: result.waiting,
    refresh,
  };
}
