import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, reactive } from 'vue';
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
  it('should preserve Ionic-managed classes when dynamic class changes', async () => {
    const Page1 = {
      template: `<ion-page :class="{ 'custom-class': addClass }"></ion-page>`,
      name: 'Page1',
      components: { IonPage },
      data() { return { addClass: false }; },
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
      data() { return { dynamicClass: 'first' as string | string[] | Record<string, boolean>, pageId: 'p1' }; },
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
    const Page1 = { template: `<ion-page :class="{ 'p1-active': active }"></ion-page>`, name: 'Page1', components: { IonPage }, data() { return { active: false }; } };
    const Page2 = { template: `<ion-page :class="{ 'p2-active': active }"></ion-page>`, name: 'Page2', components: { IonPage }, data() { return { active: false }; } };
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
  it('should update reactive class objects mutated in place without dropping can-go-back', async () => {
    const dynamicClasses = reactive({ active: false });
    const wrapper = mount({ render: () => h(IonPage, { class: dynamicClasses }) });
    wrapper.element.classList.add('can-go-back');

    dynamicClasses.active = true;
    await nextTick();
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['ion-page', 'can-go-back', 'active']));

    dynamicClasses.active = false;
    await nextTick();
    expect(wrapper.classes('active')).toBe(false);
    expect(wrapper.classes('can-go-back')).toBe(true);
  });
})
