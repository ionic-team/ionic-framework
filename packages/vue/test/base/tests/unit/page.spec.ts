import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, onBeforeUpdate, onUpdated, ref, watch } from 'vue';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import { IonicVue, IonRouterOutlet, IonPage } from '@ionic/vue';
import { waitForRouter } from './utils';

describe('IonPage', () => {
  it('should add ion-page class', async () => {
    const Page1 = {
      template: '<ion-page></ion-page>',
      name: 'Page1',
      components: { IonPage }
    };

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Page1 }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const cmp = wrapper.findComponent(Page1);
    expect(cmp.classes('ion-page')).toBe(true);
  });
  it('should preserve custom classes', async () => {
    const Page1 = {
      template: '<ion-page class="custom-class"></ion-page>',
      name: 'Page1',
      components: { IonPage }
    };

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Page1 }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const cmp = wrapper.findComponent(Page1);
    expect(cmp.classes('ion-page')).toBe(true);
    expect(cmp.classes('custom-class')).toBe(true);
  });
  it('should not re-add ion-page-invisible when setting the class', async () => {
    const Page1 = {
      template: `<ion-page :class="{ 'custom-class': addClass }"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          addClass: false
        }
      }
    };

    const wrapper = mount(Page1);

    expect(wrapper.classes('custom-class')).toBe(false);

    await wrapper.setData({ addClass: true });

    expect(wrapper.classes('custom-class')).toBe(true);
    expect(wrapper.classes('ion-page-invisible')).toBe(false);
  });
  // Verifies fix for https://github.com/ionic-team/ionic-framework/issues/29923
  it('should preserve Ionic-managed classes when dynamic class changes', async () => {
    const Page1 = {
      template: `<ion-page :class="{ 'custom-class': addClass }"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          addClass: false
        }
      }
    };
    const wrapper = mount(Page1);
    wrapper.element.classList.add('can-go-back', 'ion-page-hidden', 'ion-page-overlay-passthrough', 'ion-page-invisible');

    await wrapper.setData({ addClass: true });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['ion-page', 'can-go-back', 'ion-page-hidden', 'ion-page-overlay-passthrough', 'ion-page-invisible', 'custom-class'])
    );

    wrapper.element.classList.remove('ion-page-invisible');
    await wrapper.setData({ addClass: false });
    expect(wrapper.classes('custom-class')).toBe(false);
    expect(wrapper.classes('ion-page-invisible')).toBe(false);
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['ion-page', 'can-go-back', 'ion-page-hidden', 'ion-page-overlay-passthrough'])
    );
  });
  it('should update static and dynamic classes and attrs without dropping can-go-back', async () => {
    const Page1 = {
      template: `<ion-page class="static-class" :class="dynamicClass" :id="pageId"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          dynamicClass: 'first' as string | string[] | Record<string, boolean>,
          pageId: 'p1'
        }
      }
    };
    const wrapper = mount(Page1);
    wrapper.element.classList.add('can-go-back');

    await wrapper.setData({ dynamicClass: ['second', { third: true }], pageId: 'p2' });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['ion-page', 'can-go-back', 'static-class', 'second', 'third']));
    expect(wrapper.classes('first')).toBe(false);
    expect(wrapper.attributes('id')).toBe('p2');

    await wrapper.setData({ dynamicClass: '' });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['ion-page', 'can-go-back', 'static-class']));
    expect(wrapper.classes('second')).toBe(false);
    expect(wrapper.classes('third')).toBe(false);
  });
  it('should preserve can-go-back and ion-page-hidden across router navigation', async () => {
    const Page1 = {
      template: `<ion-page :class="{ 'p1-active': active }"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          active: false
        }
      }
    };
    const Page2 = {
      template: `<ion-page :class="{ 'p2-active': active }"></ion-page>`,
      name: 'Page2',
      components: { IonPage },
      data() {
        return {
          active: false
        }
      }
    };
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [{ path: '/', component: Page1 }, { path: '/page2', component: Page2 }],
    });
    await router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, { global: { plugins: [router, IonicVue] } });
    await waitForRouter();
    wrapper.findComponent(IonRouterOutlet).vm.$el.commit = vi.fn(
      (enteringEl: HTMLElement, _leavingEl: HTMLElement, opts: { showGoBack?: boolean }) => {
        enteringEl.classList.toggle('can-go-back', Boolean(opts.showGoBack));
        enteringEl.classList.remove('ion-page-invisible');
        return Promise.resolve(true);
      }
    );

    await router.push('/page2');
    await waitForRouter();
    const page1 = wrapper.findComponent(Page1);
    const page2 = wrapper.findComponent(Page2);
    expect(page2.classes('can-go-back')).toBe(true);
    expect(page1.classes('ion-page-hidden')).toBe(true);

    await page2.setData({ active: true });
    await page1.setData({ active: true });
    expect(page2.classes()).toEqual(expect.arrayContaining(['ion-page', 'can-go-back', 'p2-active']));
    expect(page1.classes()).toEqual(expect.arrayContaining(['ion-page', 'ion-page-hidden', 'p1-active']));
  });
  it('should keep ion-page when a user class list stops including it', async () => {
    const Page1 = {
      template: `<ion-page :class="pageClass"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          pageClass: 'ion-page first'
        }
      }
    };
    const wrapper = mount(Page1);
    wrapper.element.classList.add('can-go-back');

    await wrapper.setData({ pageClass: 'second' });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['ion-page', 'can-go-back', 'second']));
    expect(wrapper.classes('first')).toBe(false);
  });
  it('should not re-add a class removed from the element when something else updates', async () => {
    const Page1 = {
      template: `<ion-page class="enter-animation" :class="{ active }" :id="pageId">{{ text }}</ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() {
        return {
          active: false,
          pageId: 'p1',
          text: 'first'
        }
      }
    };
    const wrapper = mount(Page1);
    wrapper.element.classList.add('can-go-back');
    wrapper.element.classList.remove('enter-animation');

    await wrapper.setData({ text: 'second' });
    expect(wrapper.text()).toBe('second');
    expect(wrapper.classes('enter-animation')).toBe(false);

    await wrapper.setData({ pageId: 'p2' });
    expect(wrapper.attributes('id')).toBe('p2');
    expect(wrapper.classes('enter-animation')).toBe(false);

    await wrapper.setData({ active: true });
    expect(wrapper.classes().sort()).toEqual(['active', 'can-go-back', 'ion-page']);
  });
  it('should apply class changes between child beforeUpdate hooks and post-flush callbacks', async () => {
    const active = ref(false);
    const seen: Record<string, string> = {};
    const Child = defineComponent({
      props: { active: Boolean },
      setup(props) {
        onBeforeUpdate(() => {
          seen.childBeforeUpdate = wrapper.element.className;
        });
        onUpdated(() => {
          seen.childUpdated = wrapper.element.className;
        });
        return () => h('p', String(props.active));
      },
    });
    const wrapper = mount({
      setup() {
        watch(
          active,
          () => {
            seen.postWatcher = wrapper.element.className;
          },
          { flush: 'post' }
        );
        return () => h(IonPage, { class: { active: active.value } }, () => h(Child, { active: active.value }));
      },
    });

    active.value = true;
    await nextTick();
    expect(seen.childBeforeUpdate).toBe('ion-page');
    expect(seen.postWatcher).toBe('ion-page active');
    expect(seen.childUpdated).toBe('ion-page active');
  });
  it('should apply a class changed by a child while the page is mounting', async () => {
    const Child = {
      template: '<div></div>',
      emits: ['ready'],
      setup(_: unknown, { emit }: any) { emit('ready'); },
    };
    const Page1 = {
      template: `<ion-page :class="{ ready }"><child @ready="ready = true" /></ion-page>`,
      components: { IonPage, Child },
      data() {
        return {
          ready: false
        }
      }
    };
    const wrapper = mount({
      template: '<main><page1 v-if="show" /></main>',
      components: { Page1 },
      data() {
        return {
          show: false
        }
      }
    });

    await wrapper.setData({ show: true });
    expect(wrapper.findComponent(IonPage).classes()).toEqual(['ion-page', 'ready']);
  });
})
