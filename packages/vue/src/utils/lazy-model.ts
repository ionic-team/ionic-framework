import { defineComponent, getCurrentInstance, h } from "vue";
import type { Component } from "vue";

/**
 * Wraps a generated proxy so `v-model.lazy` commits on `ionChange` instead
 * of `ionInput`. The generated proxy never reads `modelModifiers`.
 *
 * `modelValue` is only forwarded when the parent passed it, so the inner
 * proxy can still fall back to `:value` when there's no `v-model`.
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

      return () => {
        const instance = getCurrentInstance();
        const hasModelValue =
          instance?.vnode.props != null && "modelValue" in instance.vnode.props;
        const userCommitHandler = (attrs as Record<string, unknown>)[
          commitHandlerKey
        ] as ((e: CustomEvent) => void) | undefined;

        return h(
          component as never,
          {
            ...attrs,
            ...(hasModelValue ? { modelValue: props.modelValue } : {}),
            "onUpdate:modelValue": (value: unknown) => {
              if (!isLazy()) {
                emit("update:modelValue", value);
              }
            },
            [commitHandlerKey]: (e: CustomEvent) => {
              if (typeof userCommitHandler === "function") {
                userCommitHandler(e);
              }
              /**
               * Skip `ionChange` that bubbles up from a slotted
               * child (e.g. an `ion-select` in the `end` slot).
               */
              const fromHost =
                (e.target as Element | null)?.tagName ===
                (e.currentTarget as Element | null)?.tagName;
              if (isLazy() && fromHost) {
                emit(
                  "update:modelValue",
                  (e.target as { value?: unknown } | null)?.value
                );
              }
            },
          },
          slots
        );
      };
    },
  });
}
