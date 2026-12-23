import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  IonicVue,
  IonInput,
  IonInputOtp,
  IonRange,
  IonSearchbar,
  IonTextarea,
} from "@ionic/vue";

// Verifies fix for https://github.com/ionic-team/ionic-framework/issues/31761

type Component = Parameters<typeof mount>[0];

const fireValue = (el: HTMLElement, value: unknown, event: string) => {
  (el as unknown as { value: unknown }).value = value;
  el.dispatchEvent(new CustomEvent(event, { bubbles: true, composed: true }));
};

describe("v-model.lazy", () => {
  const cases: Array<{
    name: string;
    component: Component;
    typedValue: unknown;
  }> = [
    { name: "ion-input", component: IonInput, typedValue: "typed" },
    { name: "ion-textarea", component: IonTextarea, typedValue: "typed" },
    { name: "ion-searchbar", component: IonSearchbar, typedValue: "typed" },
    { name: "ion-input-otp", component: IonInputOtp, typedValue: "typed" },
    { name: "ion-range", component: IonRange, typedValue: 42 },
  ];

  it.each(cases)(
    "$name: should not update on ionInput and should commit on ionChange",
    async ({ component, typedValue }) => {
      const onUpdate = vi.fn();
      const wrapper = mount(component as never, {
        props: {
          modelValue: "initial",
          modelModifiers: { lazy: true },
          "onUpdate:modelValue": onUpdate,
        },
        global: { plugins: [IonicVue] },
      });
      await nextTick();
      const el = wrapper.element as HTMLElement;

      fireValue(el, typedValue, "ionInput");
      await nextTick();
      expect(onUpdate).not.toHaveBeenCalled();

      fireValue(el, typedValue, "ionChange");
      await nextTick();
      expect(onUpdate).toHaveBeenCalledTimes(1);
      expect(onUpdate).toHaveBeenCalledWith(typedValue);
    }
  );

  it.each(cases)(
    "$name: should keep the typed value when re-rendered before ionChange",
    async ({ component, typedValue }) => {
      const wrapper = mount(component as never, {
        props: {
          modelValue: "initial",
          modelModifiers: { lazy: true },
        },
        global: { plugins: [IonicVue] },
      });
      await nextTick();
      const el = wrapper.element as HTMLElement;

      fireValue(el, typedValue, "ionInput");
      await nextTick();
      await wrapper.setProps({ class: "touched" });
      expect((el as unknown as { value: unknown }).value).toBe(typedValue);
    }
  );

  it("ion-input: should show a new modelValue set while a lazy draft is pending", async () => {
    const wrapper = mount(IonInput as never, {
      props: { modelValue: "initial", modelModifiers: { lazy: true } },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;

    fireValue(el, "typed", "ionInput");
    await nextTick();
    await wrapper.setProps({ modelValue: "reset" });
    expect((el as unknown as { value: unknown }).value).toBe("reset");
  });

  it("ion-input: should show the model after a lazy commit the parent ignores", async () => {
    const wrapper = mount(IonInput as never, {
      props: { modelValue: "initial", modelModifiers: { lazy: true } },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;

    fireValue(el, "typed", "ionInput");
    fireValue(el, "typed", "ionChange");
    await nextTick();
    await wrapper.setProps({ class: "touched" });
    expect((el as unknown as { value: unknown }).value).toBe("initial");
  });

  it("ion-input: should update on ionInput without .lazy", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(IonInput as never, {
      props: {
        modelValue: "initial",
        "onUpdate:modelValue": onUpdate,
      },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;

    fireValue(el, "typed", "ionInput");
    await nextTick();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith("typed");
  });

  it("ion-input: should still call the user ionChange listener once with .lazy", async () => {
    const onUpdate = vi.fn();
    const onChange = vi.fn();
    const wrapper = mount(IonInput as never, {
      props: {
        modelValue: "initial",
        modelModifiers: { lazy: true },
        "onUpdate:modelValue": onUpdate,
        onIonChange: onChange,
      },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;

    fireValue(el, "typed", "ionChange");
    await nextTick();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith("typed");
    expect(onUpdate.mock.invocationCallOrder[0]).toBeLessThan(
      onChange.mock.invocationCallOrder[0]
    );
  });

  it("ion-input: should call the user ionChange listener once without .lazy", async () => {
    const onChange = vi.fn();
    const wrapper = mount(IonInput as never, {
      props: {
        modelValue: "initial",
        onIonChange: onChange,
      },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;

    fireValue(el, "typed", "ionChange");
    await nextTick();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("ion-input: should not commit a bubbled ionChange from a slotted child with .lazy", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(IonInput as never, {
      props: {
        modelValue: "initial",
        modelModifiers: { lazy: true },
        "onUpdate:modelValue": onUpdate,
      },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as HTMLElement;
    const child = document.createElement("ion-select");
    el.appendChild(child);

    fireValue(child, "EUR", "ionChange");
    await nextTick();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("ion-input: should call both ionChange listeners through a wrapper component", async () => {
    const onInner = vi.fn();
    const onOuter = vi.fn();
    const MyInput = {
      components: { IonInput },
      props: {
        onInner: { type: Function, default: undefined },
      },
      template: '<IonInput @ionChange="onInner" />',
    };
    const App = {
      components: { MyInput },
      setup: () => ({ onInner, onOuter }),
      template: '<my-input :on-inner="onInner" @ionChange="onOuter" />',
    };
    const wrapper = mount(App as never, {
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.find("ion-input").element as HTMLElement;

    fireValue(el, "typed", "ionChange");
    await nextTick();
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onOuter).toHaveBeenCalledTimes(1);
  });

  it("ion-input: should render :model-value from a template", async () => {
    const App = {
      components: { IonInput },
      data: () => ({ name: "initial" }),
      template:
        '<IonInput :model-value="name" @update:model-value="name = $event" />',
    };
    const wrapper = mount(App as never, {
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.find("ion-input").element as HTMLElement;
    expect((el as unknown as { value: unknown }).value).toBe("initial");
  });

  it("ion-input: should honor v-model.lazy from a template", async () => {
    const App = {
      components: { IonInput },
      data: () => ({ name: "initial" }),
      template: '<IonInput v-model.lazy="name" />',
    };
    const wrapper = mount(App as never, {
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const vm = wrapper.vm as unknown as { name: string };
    const el = wrapper.find("ion-input").element as HTMLElement;

    fireValue(el, "typed", "ionInput");
    await nextTick();
    expect(vm.name).toBe("initial");

    fireValue(el, "typed", "ionChange");
    await nextTick();
    expect(vm.name).toBe("typed");
  });

  it("ion-input: should clear the input when v-model is set to undefined", async () => {
    const wrapper = mount(IonInput as never, {
      props: { modelValue: "initial" },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    const el = wrapper.element as unknown as { value: unknown };
    expect(el.value).toBe("initial");

    await wrapper.setProps({ modelValue: undefined });
    expect(el.value).toBe("");
  });

  it("ion-input: should render :value without v-model", async () => {
    const wrapper = mount(IonInput as never, {
      props: { value: "initial" },
      global: { plugins: [IonicVue] },
    });
    await nextTick();
    expect((wrapper.element as unknown as { value: unknown }).value).toBe(
      "initial"
    );
  });
});
