import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import {
  IonicVue,
  IonRouterOutlet,
  IonPage,
  useIonRouter,
} from '@ionic/vue';
import { mockAnimation, waitForRouter } from './utils';

enableAutoUnmount(afterEach);

const BasePage = {
  template: '<ion-page :data-pageid="name"></ion-page>',
  components: { IonPage },
}

/**
 * While these tests use useIonRouter,
 * they are different from the tests in hook.spec.ts
 * in that they are testing that the correct parameters
 * are passed to IonRouterOutlet as opposed to hook.spec.ts
 * which makes sure that the animation function is called when
 * specifically using useIonRouter.
 */
describe('Routing', () => {
  it('should have an animation duration of 0 if replacing without an explicit animation', async () => {
    const Page1 = {
      ...BasePage,
      setup() {
        const ionRouter = useIonRouter();
        const redirect = () => {
          ionRouter.replace('/page2')
        }

        return { redirect }
      }
    };

    const Page2 = {
      ...BasePage
    };

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Page1 },
        { path: '/page2', component: Page2 }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    /**
     * Mock the commit function on IonRouterOutlet
     */
    const commitFn = vi.fn();
    const routerOutlet = wrapper.findComponent(IonRouterOutlet);
    routerOutlet.vm.$el.commit = commitFn;

    // call redirect method on Page1
    const cmp = wrapper.findComponent(Page1);
    cmp.vm.redirect();
    await waitForRouter();

    expect(commitFn).toBeCalledWith(
      /**
       * We are not checking the first 2
       * params in this test,
       * so we can use expect.anything().
       */
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        // "root" and "none" both resolve to duration=0 via hasRootDirection.
        direction: "none",
        duration: 0,
        animationBuilder: undefined
      })
    )
  });

  it('should have an animation duration of null if replacing with an explicit animation', async () => {
    const animation = mockAnimation();
    const Page1 = {
      ...BasePage,
      setup() {
        const ionRouter = useIonRouter();
        const redirect = () => {
          ionRouter.replace('/page2', animation)
        }

        return { redirect }
      }
    };

    const Page2 = {
      ...BasePage
    };

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Page1 },
        { path: '/page2', component: Page2 }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    /**
     * Mock the commit function on IonRouterOutlet
     */
    const commitFn = vi.fn();
    const routerOutlet = wrapper.findComponent(IonRouterOutlet);
    routerOutlet.vm.$el.commit = commitFn;

    // call redirect method on Page1
    const cmp = wrapper.findComponent(Page1);
    cmp.vm.redirect();
    await waitForRouter();

    expect(commitFn).toBeCalledWith(
      /**
       * We are not checking the first 2
       * params in this test,
       * so we can use expect.anything().
       */
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        direction: "none",
        duration: undefined,
        animationBuilder: animation
      })
    )
  });

  // Verifies fix for https://github.com/ionic-team/ionic-framework/issues/31569
  describe('when navigating before a page renders its <ion-page>', () => {
    // Renders its <ion-page> only once revealed, like an async component.
    const createLatePage = (reveal: Record<string, () => void>, name: string) => ({
      components: { IonPage },
      data: () => ({ ready: false }),
      created() {
        reveal[name] = () => { this.ready = true; };
      },
      template: `<ion-page v-if="ready" data-pageid="${name}"></ion-page>`,
    });

    const createEagerPage = (name: string) => ({ ...BasePage, data: () => ({ name }) });

    const mountOutlet = async (routes: any[]) => {
      const router = createRouter({
        history: createWebHistory(process.env.BASE_URL),
        routes
      });

      router.push('/');
      await router.isReady();
      const wrapper = mount(IonRouterOutlet, {
        global: {
          plugins: [router, IonicVue]
        }
      });
      await waitForRouter();

      return { router, wrapper };
    };

    const setup = async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/list', component: createLatePage(reveal, 'list') },
        { path: '/detail', component: createLatePage(reveal, 'detail') }
      ]);

      // Move on twice before either late page has mounted its <ion-page>.
      await router.push('/list');
      await router.push('/detail');
      await flushPromises();

      return { reveal, router, wrapper };
    };

    let warn: ReturnType<typeof vi.spyOn>;
    let unhandled: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      unhandled = vi.fn();
      process.on('unhandledRejection', unhandled);
    });

    afterEach(() => {
      process.off('unhandledRejection', unhandled);
      warn.mockRestore();
    });

    const expectNoErrors = () => {
      expect(warn).not.toHaveBeenCalled();
      expect(unhandled).not.toHaveBeenCalled();
    };

    const findPage = (wrapper: any, name: string) => wrapper.find(`[data-pageid="${name}"]`);

    const expectRemoved = (wrapper: any, name: string) => {
      expect(findPage(wrapper, name).exists()).toBe(false);
    };

    const expectHidden = (wrapper: any, name: string) => {
      const page = findPage(wrapper, name);
      expect(page.classes()).toContain('ion-page-hidden');
      expect(page.attributes('aria-hidden')).toBe('true');
    };

    const expectShown = (wrapper: any, name: string) => {
      const page = findPage(wrapper, name);
      expect(page.classes()).not.toContain('ion-page-invisible');
      expect(page.classes()).not.toContain('ion-page-hidden');
    };

    it('should hide the previous page when the superseded page mounts first', async () => {
      const { reveal, wrapper } = await setup();

      reveal.list();
      await waitForRouter();
      reveal.detail();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'list');
      expectHidden(wrapper, 'home');
      expectShown(wrapper, 'detail');

      // The superseded page has no <ion-page> left to swipe back to.
      const outlet = wrapper.find('ion-router-outlet').element as any;
      expect(outlet.swipeHandler.canStart()).toBe(false);
    });

    it('should hide the previous page when the superseded page mounts last', async () => {
      const { reveal, wrapper } = await setup();

      reveal.detail();
      await waitForRouter();
      reveal.list();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'list');
      expectHidden(wrapper, 'home');
      expectShown(wrapper, 'detail');
    });

    it('should hide the previous page when going back to a page before it mounts', async () => {
      const { reveal, router, wrapper } = await setup();

      router.back();
      await waitForRouter();

      reveal.detail();
      await waitForRouter();
      reveal.list();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'detail');
      expectHidden(wrapper, 'home');
      expectShown(wrapper, 'list');
    });

    it('should hide the eager page on screen when going back to a late page', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/x', component: createEagerPage('x') },
        { path: '/a', component: createLatePage(reveal, 'a') },
        { path: '/c', component: createLatePage(reveal, 'c') }
      ]);

      await router.push('/x');
      await waitForRouter();
      await router.push('/a');
      await router.push('/c');
      await flushPromises();

      router.back();
      await waitForRouter();
      reveal.a();
      await waitForRouter();
      reveal.c();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'c');
      // Still mounted, since history didn't leave them.
      expectHidden(wrapper, 'home');
      expectHidden(wrapper, 'x');
      expectShown(wrapper, 'a');
    });

    it('should keep the page on screen mounted when replacing a page before it mounts', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/b', component: createEagerPage('b') },
        { path: '/c', component: createLatePage(reveal, 'c') },
        { path: '/a', component: createLatePage(reveal, 'a') }
      ]);

      await router.push('/b');
      await waitForRouter();
      await router.push('/c');
      await router.replace('/a');
      await flushPromises();

      reveal.c();
      await waitForRouter();
      reveal.a();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'c');
      // Still mounted, since /b is the history entry behind /a.
      expectHidden(wrapper, 'b');
      expectShown(wrapper, 'a');
    });

    it('should unmount the page on screen when router.go() steps back past it', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createEagerPage('a') },
        { path: '/b', component: createLatePage(reveal, 'b') }
      ]);

      await router.push('/a');
      await waitForRouter();
      await router.push('/b');

      // Step back past /a while it is still on screen, before /b renders.
      router.go(-2);
      await waitForRouter();
      reveal.b();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'a');
      expectRemoved(wrapper, 'b');
      expectShown(wrapper, 'home');
    });

    it('should keep a page mounted when router.go() steps back over it and forward again', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createEagerPage('a') },
        { path: '/b', component: createLatePage(reveal, 'b') },
        { path: '/c', component: createEagerPage('c') }
      ]);

      await router.push('/a');
      await waitForRouter();
      await router.push('/b');
      await router.push('/c');
      await waitForRouter();

      // Step back over /b before it has mounted its <ion-page>.
      router.go(-3);
      await waitForRouter();
      router.go(3);
      await waitForRouter();

      // /b is remounted as an intermediary view so swipe back can reach it.
      reveal.b();
      await waitForRouter();

      expectNoErrors();
      expect(findPage(wrapper, 'b').exists()).toBe(true);
      expectShown(wrapper, 'c');
      const outlet = wrapper.find('ion-router-outlet').element as any;
      expect(outlet.swipeHandler.canStart()).toBe(true);
    });

    it('should hide a superseded page that router.go() remounted when leaving it', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createEagerPage('a') },
        { path: '/b', component: createLatePage(reveal, 'b') },
        { path: '/c', component: createEagerPage('c') },
        { path: '/d', component: createEagerPage('d') }
      ]);

      await router.push('/a');
      await waitForRouter();
      await router.push('/b');
      await router.push('/c');
      await waitForRouter();

      // /b mounts its <ion-page> after /c is active, so it is superseded.
      reveal.b();
      await waitForRouter();

      // router.go() remounts /b, which then renders.
      router.go(-3);
      await waitForRouter();
      router.go(3);
      await waitForRouter();
      reveal.b();
      await waitForRouter();

      router.back();
      await waitForRouter();
      await router.push('/d');
      await waitForRouter();

      expectNoErrors();
      expectHidden(wrapper, 'b');
      expectShown(wrapper, 'd');
    });

    it('should transition when going back to a page router.go() remounted before it mounts', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createEagerPage('a') },
        { path: '/b', component: createLatePage(reveal, 'b') },
        { path: '/c', component: createEagerPage('c') }
      ]);

      await router.push('/a');
      await waitForRouter();
      await router.push('/b');
      await router.push('/c');
      await waitForRouter();

      router.go(-3);
      await waitForRouter();
      router.go(3);
      await waitForRouter();

      // Go back to /b before the remounted /b has mounted its <ion-page>.
      router.back();
      await waitForRouter();
      reveal.b();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'c');
      expectShown(wrapper, 'b');
    });

    it('should keep the page on screen mounted when going back to a reused page before it mounts', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createLatePage(reveal, 'a') },
        { path: '/x', component: createEagerPage('x') },
        { path: '/c', component: createLatePage(reveal, 'c') }
      ]);

      // Visit /a first so its view item comes before /x in the stack.
      await router.push('/a');
      reveal.a();
      await waitForRouter();
      router.back();
      await waitForRouter();

      await router.push('/x');
      await waitForRouter();
      await router.push('/a');
      await router.push('/c');
      await flushPromises();

      router.back();
      await waitForRouter();
      reveal.a();
      await waitForRouter();
      reveal.c();
      await waitForRouter();

      expectNoErrors();
      expectRemoved(wrapper, 'c');
      // Still mounted, since /x is the history entry behind /a.
      expectHidden(wrapper, 'x');
      expectShown(wrapper, 'a');
      const outlet = wrapper.find('ion-router-outlet').element as any;
      expect(outlet.swipeHandler.canStart()).toBe(true);
    });

    it('should hide the page on screen when leaving a late page after router.go() remounted earlier pages', async () => {
      const reveal: Record<string, () => void> = {};
      const { router, wrapper } = await mountOutlet([
        { path: '/', component: createEagerPage('home') },
        { path: '/a', component: createEagerPage('a') },
        { path: '/b', component: createEagerPage('b') },
        { path: '/c', component: createEagerPage('c') },
        { path: '/l', component: createLatePage(reveal, 'l') },
        { path: '/m', component: createEagerPage('m') }
      ]);

      await router.push('/a');
      await waitForRouter();
      await router.push('/b');
      await waitForRouter();
      await router.push('/c');
      await waitForRouter();

      // Remounts /a and /b without hiding them.
      router.go(-3);
      await waitForRouter();
      router.go(3);
      await waitForRouter();

      await router.push('/l');
      await router.push('/m');
      await waitForRouter();

      expectNoErrors();
      expectHidden(wrapper, 'c');
      expectShown(wrapper, 'm');
    });
  });
});
