import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { IonicVue, IonPage, IonRouterOutlet } from '@ionic/vue';
import { createRouter, createMemoryHistory } from '@ionic/vue-router';
import { h, nextTick, reactive } from 'vue';
import { routeLocationKey } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

enableAutoUnmount(afterEach);

async function mountOutlet(enteringView: { ionPageElement?: HTMLElement } | undefined) {
  const routeInfo = { pathname: '/page2', pushedByRoute: '/page1' };
  const handleNavigateBack = vi.fn();
  const findViewItemByRouteInfo = vi.fn(() => enteringView);
  const wrapper = mount(IonRouterOutlet, {
    global: {
      provide: {
        [routeLocationKey as symbol]: reactive({ matched: [], path: '/page2' }),
        navManager: {
          getCurrentRouteInfo: () => routeInfo,
          handleNavigateBack,
        },
        viewStacks: { findViewItemByRouteInfo, clear: vi.fn() },
      },
    },
  });
  await nextTick();
  const outlet = wrapper.element as HTMLIonRouterOutletElement;
  return { outlet, handleNavigateBack, findViewItemByRouteInfo };
}

describe('Swipe to go back', () => {
  it.each([
    ['a missing view', undefined],
    ['an unmounted page', {}],
  ] as const)('should not throw when a cancelled swipe finds %s after navigation changes', async (_, view) => {
    const { outlet, handleNavigateBack } = await mountOutlet(view);
    expect(() => outlet.swipeHandler!.onEnd(false)).not.toThrow();
    expect(handleNavigateBack).not.toHaveBeenCalled();
  });

  it('should hide the previous page when a swipe is cancelled and the page is still mounted', async () => {
    const page = document.createElement('div');
    const { outlet, handleNavigateBack } = await mountOutlet({
      ionPageElement: page,
    });
    outlet.swipeHandler!.onEnd(false);

    expect(page.getAttribute('aria-hidden')).toBe('true');
    expect(page.classList.contains('ion-page-hidden')).toBe(true);
    expect(handleNavigateBack).not.toHaveBeenCalled();
  });

  it('should navigate back when a swipe completes', async () => {
    const { outlet, handleNavigateBack, findViewItemByRouteInfo } = await mountOutlet(undefined);
    outlet.swipeHandler!.onEnd(true);

    expect(handleNavigateBack).toHaveBeenCalledOnce();
    expect(findViewItemByRouteInfo).not.toHaveBeenCalled();
  });

  it('should ignore a late cancellation after returning to the root page', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/page1', component: { render: () => h(IonPage) } },
        { path: '/page2', component: { render: () => h(IonPage) } },
      ],
    });
    await router.push('/page1');
    const wrapper = mount(IonRouterOutlet, {
      global: { plugins: [router, [IonicVue, { animated: false }]] },
    });
    const outlet = wrapper.element as HTMLIonRouterOutletElement;
    outlet.commit = vi.fn().mockResolvedValue(true);
    await router.push('/page2');
    await flushPromises();
    const swipeHandler = outlet.swipeHandler!;
    expect(swipeHandler.canStart()).toBe(true);

    await new Promise<void>((resolve) => {
      const removeHook = router.afterEach(() => {
        removeHook();
        resolve();
      });
      router.back();
    });
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/page1');
    expect(() => swipeHandler.onEnd(false)).not.toThrow();
  });
});
