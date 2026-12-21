import { defineComponent, getCurrentInstance, h } from "vue";
import type { Component } from "vue";

/**
 * Wraps a generated proxy so `v-model.lazy` commits on `ionChange` instead
 * of `ionInput`. The generated proxy never reads `modelModifiers`.
 *
 * `modelValue`/`model-value` is only forwarded when the parent passed it,
 * so the inner proxy can still fall back to `:value` when there's no
 * `v-model`.
 */
export function withLazyModel<T extends Component>(
  component: T,
  commitEvent = "ionChange"
) {
  const commitHandlerKey = `on${commitEvent[0].toUpperCase()}${commitEvent.slice(
    1
  )}`;

  return defineComponent({
    name: (component as unknown as { name?: string }).name,
    inheritAttrs: false,
    props: {
      modelValue: {
        type: [String, Number, Boolean, Object, Array],
        default: undefined,
      },
      modelModifiers: {
        type: Object,
        default: () => ({}),
      },
    },
    emits: ["update:modelValue"],
    setup(props, { attrs, slots, emit }) {
      const isLazy = () =>
        Boolean(
          (props.modelModifiers as Record<string, boolean> | undefined)?.lazy
        );
      /**
       * Typed since the last lazy commit. Vue sets `value` every render, so
       * forwarding the stale `modelValue` would wipe what the user typed.
       */
      let draft: unknown;
      let lastModelValue = props.modelValue;

      return () => {
        if (props.modelValue !== lastModelValue) {
          lastModelValue = props.modelValue;
          draft = undefined;
        }
        const vnodeProps = getCurrentInstance()?.vnode.props;
        const hasModelValue =
          vnodeProps != null &&
          ("modelValue" in vnodeProps || "model-value" in vnodeProps);
        /**
         * Vue passes an array when listeners merge (fallthrough attrs,
         * `@ionChange` plus `v-on="{ ionChange }"`). Keep every one, and
         * run the lazy commit first so they see the updated model.
         */
        const userCommitHandlers = ([] as unknown[]).concat(
          (attrs as Record<string, unknown>)[commitHandlerKey] ?? []
        );

        return h(
          component as never,
          {
            ...attrs,
            ...(hasModelValue
              ? {
                  modelValue:
                    isLazy() && draft !== undefined ? draft : props.modelValue,
                }
              : {}),
            "onUpdate:modelValue": (value: unknown) => {
              if (isLazy()) {
                draft = value;
              } else {
                emit("update:modelValue", value);
              }
            },
            [commitHandlerKey]: [
              (e: CustomEvent) => {
                /**
                 * Skip `ionChange` that bubbles up from a slotted
                 * child (e.g. an `ion-select` in the `end` slot).
                 */
                const fromHost =
                  (e.target as Element | null)?.tagName ===
                  (e.currentTarget as Element | null)?.tagName;
                if (isLazy() && fromHost) {
                  /**
                   * Clear the draft even if the parent rejects or
                   * normalizes the commit, so the next render shows the
                   * model.
                   */
                  draft = undefined;
                  emit(
                    "update:modelValue",
                    (e.target as { value?: unknown } | null)?.value
                  );
                }
              },
              ...userCommitHandlers,
            ],
          },
          slots
        );
      };
    },
  });
}
