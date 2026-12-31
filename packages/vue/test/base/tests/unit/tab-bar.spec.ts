import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import { IonicVue, IonRouterOutlet, IonPage, IonTabs, IonTabBar, IonTabButton } from '@ionic/vue';
import { waitForRouter } from './utils';

describe('ion-tab-bar', () => {
  // Verifies the fix for https://github.com/ionic-team/ionic-framework/issues/22642
  it('should not fail on non tab button elements', async () => {
    const Tabs = {
      components: { IonPage, IonTabs, IonTabBar, IonRouterOutlet },
      template: `
        <ion-page>
          <ion-tabs>
            <ion-router-outlet></ion-router-outlet>
            <ion-tab-bar>
              <!-- my comment -->
            </ion-tab-bar>
          </ion-tabs>
        </ion-page>
      `,
    }

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Tabs }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(Tabs, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const tabs = wrapper.findComponent(IonTabs);
    const tabbar = tabs.vm.$el.children[1];
    const children = tabbar.childNodes;

    // 8 is a comment node: https://developer.mozilla.org/en-US/docs/Web/API/Node/nodeType
    expect(children[0].nodeType).toEqual(8);
  })

  // Verifies the fix for FW-7656
  it('should set up tab state when used standalone, without ion-tabs', async () => {
    // PascalCase tags here: kebab-case does not resolve to the Vue wrappers
    // in this test.
    const Page = {
      components: { IonPage, IonTabBar, IonTabButton },
      template: `
        <IonPage>
          <IonTabBar>
            <IonTabButton tab="tab1">Tab 1</IonTabButton>
            <IonTabButton tab="tab2">Tab 2</IonTabButton>
          </IonTabBar>
        </IonPage>
      `,
    }

    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Page }
      ]
    });

    router.push('/');
    await router.isReady();

    const errors: unknown[] = [];
    const wrapper = mount(Page, {
      global: {
        plugins: [router, IonicVue],
        config: {
          errorHandler: (err: unknown) => errors.push(err)
        }
      }
    });

    expect(errors).toEqual([]);

    // With no router outlet the first tab is selected during setup.
    const tabBar = wrapper.find('ion-tab-bar').element as HTMLIonTabBarElement;
    expect(tabBar.selectedTab).toEqual('tab1');
    expect(wrapper.findAll('ion-tab-button')).toHaveLength(2);
  })

  // Verifies the fix for https://github.com/ionic-team/ionic-framework/issues/24615
  it('should preserve tab state and handle dynamic updates cleanly', async () => {
    const tabBarClass = ref('initial');
    const tab1Href = ref('/tabs/tab1');
    const showTab2 = ref(true);
    const Page = (name: string) => ({ components: { IonPage }, template: `<ion-page>${name}</ion-page>` });
    const Tabs = {
      components: { IonPage, IonTabs, IonTabBar, IonTabButton, IonRouterOutlet },
      setup: () => ({ tabBarClass, tab1Href, showTab2 }),
      template: `
        <IonPage><IonTabs>
          <IonRouterOutlet />
          <IonTabBar :class="tabBarClass">
            <IonTabButton tab="tab1" :href="tab1Href">Tab 1</IonTabButton>
            <IonTabButton v-if="showTab2" tab="tab2" href="/tabs/tab2">Tab 2</IonTabButton>
          </IonTabBar>
        </IonTabs></IonPage>
      `,
    };
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [{
        path: '/tabs',
        component: Tabs,
        children: ['tab1', 'tab1/child', 'tab1-alt', 'tab2', 'tab2/child'].map((path) => ({ path, component: Page(path) })),
      }],
    });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errors: unknown[] = [];
    try {
      await router.push('/tabs/tab1');
      await router.isReady();
      const wrapper = mount(IonRouterOutlet, {
        global: { plugins: [router, IonicVue], config: { errorHandler: (e) => errors.push(e) } },
      });
      await waitForRouter();
      const tabBar = wrapper.find('ion-tab-bar').element as HTMLIonTabBarElement;
      const tabButton = (tab: string) =>
        wrapper.findAllComponents(IonTabButton).find((w) => w.props('tab') === tab)!;
      const clickTab = async (tab: string) => {
        await tabButton(tab).trigger('click');
        await waitForRouter();
        return router.currentRoute.value.fullPath;
      };
      const go = async (path: string) => { await router.push(path); await waitForRouter(); };

      await go('/tabs/tab1/child');
      await go('/tabs/tab2/child');
      expect(tabBar.selectedTab).toBe('tab2');
      tabBarClass.value = 'updated';
      await nextTick();
      expect(tabBar.selectedTab).toBe('tab2');
      expect(await clickTab('tab1')).toBe('/tabs/tab1/child');

      tab1Href.value = '/tabs/tab1-alt';
      await nextTick();
      expect(await clickTab('tab2')).toBe('/tabs/tab2/child');
      expect(await clickTab('tab1')).toBe('/tabs/tab1-alt');

      tab1Href.value = '/tabs/tab1';
      await nextTick();
      await go('/tabs/tab1/child');
      await go('/tabs/tab2');
      showTab2.value = false;
      await nextTick();
      expect(tabBar.selectedTab).toBe('');
      expect(await clickTab('tab1')).toBe('/tabs/tab1/child');

      showTab2.value = true;
      await nextTick();
      expect(tabButton('tab2')).toBeDefined();
      expect(errors).toEqual([]);
      expect(warnSpy.mock.calls.flat().join('\n')).not.toContain('inject() can only be used inside setup()');
    } finally {
      warnSpy.mockRestore();
    }
  });
});
