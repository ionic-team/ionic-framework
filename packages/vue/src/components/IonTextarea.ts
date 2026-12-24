import type { JSX } from "@ionic/core";
import type { StencilVueComponent } from "@stencil/vue-output-target/runtime";

import { IonTextarea as IonTextareaProxy } from "../proxies";
import { withLazyModel } from "../utils/lazy-model";

/** `ion-textarea` with `v-model.lazy` support. See `../utils/lazy-model.ts`. */
export const IonTextarea = /*@__PURE__*/ withLazyModel(
  IonTextareaProxy
) as unknown as StencilVueComponent<JSX.IonTextarea, JSX.IonTextarea["value"]>;
