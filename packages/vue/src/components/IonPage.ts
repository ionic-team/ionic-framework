import {
  h,
  defineComponent,
  normalizeClass,
  onMounted,
  onUpdated,
  ref,
} from "vue";

const parseClasses = (value: unknown): string[] => {
  const normalized = normalizeClass(value);
  return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
};

export const IonPage = /*@__PURE__*/ defineComponent({
  name: "IonPage",
  inheritAttrs: false,
  props: {
    registerIonPage: { type: Function, default: () => {} },
  },
  setup(props, { attrs, slots }) {
    const ionPage = ref<HTMLElement>();
    const initialUserClasses = parseClasses(attrs.class);
    const initialClass = [
      "ion-page",
      ...initialUserClasses.filter((cls) => cls !== "ion-page"),
    ].join(" ");
    let currentUserClasses = initialUserClasses;
    let pendingUserClasses = initialUserClasses;

    onMounted(() => props.registerIonPage(ionPage.value));

    onUpdated(() => {
      const el = ionPage.value;
      if (!el) {
        return;
      }

      for (const cls of currentUserClasses) {
        if (cls !== "ion-page" && !pendingUserClasses.includes(cls)) {
          el.classList.remove(cls);
        }
      }
      if (pendingUserClasses.length) {
        el.classList.add(...pendingUserClasses);
      }
      currentUserClasses = pendingUserClasses;
    });

    return () => {
      const { class: userClass, ...restAttrs } = attrs;
      pendingUserClasses = parseClasses(userClass);

      return h(
        "div",
        {
          ...restAttrs,
          class: initialClass,
          ref: ionPage,
        },
        slots.default && slots.default()
      );
    };
  },
});
