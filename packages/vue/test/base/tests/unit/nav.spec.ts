import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { IonicVue, IonApp, IonNav, IonPage } from '@ionic/vue';
import { defineComponent, h, markRaw } from 'vue';

const Root = defineComponent({
  render: () => h(IonPage, { 'data-pageid': 'root' }),
});

const Child = defineComponent({
  render: () => h(IonPage, { 'data-pageid': 'child' }),
});

describe('IonNav', () => {
  it('should remove the page wrapper from the DOM when a page is popped', async () => {
    const wrapper = mount(
      {
        components: { IonApp, IonNav },
        data: () => ({ Root: markRaw(Root) }),
        template: '<ion-app><ion-nav :root="Root" :animated="false"></ion-nav></ion-app>',
      },
      {
        attachTo: document.body,
        global: { plugins: [IonicVue] },
      }
    );
    const nav = wrapper.find('ion-nav').element as HTMLIonNavElement;

    await vi.waitFor(() => expect(nav.children.length).toBe(1));

    await nav.push(Child);
    await flushPromises();
    expect(nav.children.length).toBe(2);

    await nav.pop();
    await flushPromises();

    expect(nav.children.length).toBe(1);
    expect(nav.querySelector('[data-pageid="child"]')).toBeNull();
    expect(nav.querySelector('[data-pageid="root"]')).not.toBeNull();

    wrapper.unmount();
  });
});
