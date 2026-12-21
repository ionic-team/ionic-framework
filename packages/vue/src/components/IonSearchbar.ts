import type { JSX } from "@ionic/core";
import type { StencilVueComponent } from "@stencil/vue-output-target/runtime";

import { IonSearchbar as IonSearchbarProxy } from "../proxies";
import { withLazyModel } from "../utils/lazy-model";

/** `ion-searchbar` with `v-model.lazy` support. See `../utils/lazy-model.ts`. */
export const IonSearchbar = /*@__PURE__*/ withLazyModel(
  IonSearchbarProxy
) as unknown as StencilVueComponent<
  JSX.IonSearchbar,
  JSX.IonSearchbar["value"]
>;
