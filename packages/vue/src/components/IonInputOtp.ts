import type { JSX } from "@ionic/core";
import type { StencilVueComponent } from "@stencil/vue-output-target/runtime";

import { IonInputOtp as IonInputOtpProxy } from "../proxies";
import { withLazyModel } from "../utils/lazy-model";

/** `ion-input-otp` with `v-model.lazy` support. See `../utils/lazy-model.ts`. */
export const IonInputOtp = /*@__PURE__*/ withLazyModel(
  IonInputOtpProxy
) as unknown as StencilVueComponent<JSX.IonInputOtp, JSX.IonInputOtp["value"]>;
