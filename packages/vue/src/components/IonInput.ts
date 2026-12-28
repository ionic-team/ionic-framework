import type { JSX } from "@ionic/core";
import type { StencilVueComponent } from "@stencil/vue-output-target/runtime";

import { IonInput as IonInputProxy } from "../proxies";
import { withLazyModel } from "../utils/lazy-model";

/** `ion-input` with `v-model.lazy` support. See `../utils/lazy-model.ts`. */
export const IonInput = /*@__PURE__*/ withLazyModel(
  IonInputProxy
) as unknown as StencilVueComponent<JSX.IonInput, JSX.IonInput["value"]>;
