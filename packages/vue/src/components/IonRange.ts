import type { JSX } from "@ionic/core";
import type { StencilVueComponent } from "@stencil/vue-output-target/runtime";

import { IonRange as IonRangeProxy } from "../proxies";
import { withLazyModel } from "../utils/lazy-model";

/** `ion-range` with `v-model.lazy` support. See `../utils/lazy-model.ts`. */
export const IonRange = /*@__PURE__*/ withLazyModel(
  IonRangeProxy
) as unknown as StencilVueComponent<JSX.IonRange, JSX.IonRange["value"]>;
