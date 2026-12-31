import { h, defineComponent, onMounted } from "vue";

/**
 * Skips `ion-page` so a class change never removes it.
 */
const parseClasses = (value: unknown): string[] =>
  typeof value === "string"
    ? value.split(/\s+/).filter((cls) => cls && cls !== "ion-page")
    : [];

export const IonPage = /*@__PURE__*/ defineComponent({
  name: "IonPage",
  inheritAttrs: false,
  props: {
    registerIonPage: { type: Function, default: () => {} },
  },
  setup(props, { attrs, slots }) {
    let ionPage: HTMLElement | undefined;
    let currentUserClasses = parseClasses(attrs.class);

    /**
     * This can't change after the first render, or Vue rewrites `className` and
     * wipes the classes Ionic adds to the element, like `can-go-back`.
     * That's also why `inheritAttrs` is off.
     */
    const initialClass = ["ion-page", ...currentUserClasses].join(" ");

    /**
     * Runs as a function ref because `onUpdated` is too late: post-flush
     * watchers and child `updated` hooks would still see the old classes.
     */
    const syncUserClasses = (el: unknown) => {
      if (!el) {
        return;
      }

      ionPage = el as HTMLElement;
      const userClasses = parseClasses(attrs.class);

      /**
       * Only touch classes that changed, so one removed from the element
       * directly doesn't come back.
       */
      for (const cls of currentUserClasses) {
        if (!userClasses.includes(cls)) {
          ionPage.classList.remove(cls);
        }
      }
      for (const cls of userClasses) {
        if (!currentUserClasses.includes(cls)) {
          ionPage.classList.add(cls);
        }
      }
      currentUserClasses = userClasses;
    };

    onMounted(() => props.registerIonPage(ionPage));

    return () => {
      return h(
        "div",
        {
          ...attrs,
          class: initialClass,
          ref: syncUserClasses,
        },
        slots.default && slots.default()
      );
    };
  },
});
