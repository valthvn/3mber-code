import {
  type OrchestrationV2GetNativeChildWorkInput,
  type OrchestrationV2GetNativeChildWorkResult,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

/**
 * Reads what a provider-native subagent's children did, on demand. Other
 * providers stream real child sessions.
 *
 * 3mber fork: the only reader was Antigravity's on-disk child-work records,
 * and that provider is removed — OpenCode streams real child sessions, so
 * this always reports no children. Kept as a service so callers and the
 * wire contract stay unchanged.
 */
export class NativeChildWorkQuery extends Context.Service<
  NativeChildWorkQuery,
  {
    readonly getNativeChildWork: (
      input: OrchestrationV2GetNativeChildWorkInput,
    ) => Effect.Effect<OrchestrationV2GetNativeChildWorkResult>;
  }
>()("t3/orchestration-v2/NativeChildWorkQuery") {}

const NO_CHILDREN: OrchestrationV2GetNativeChildWorkResult = { children: [] };

const getNativeChildWork = Effect.fn("NativeChildWorkQuery.getNativeChildWork")(function* () {
  return NO_CHILDREN;
});

const make = Effect.gen(function* () {
  return NativeChildWorkQuery.of({ getNativeChildWork });
});

export const layer = Layer.effect(NativeChildWorkQuery, make);
