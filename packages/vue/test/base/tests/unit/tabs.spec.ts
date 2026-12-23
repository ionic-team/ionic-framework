import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import { IonicVue, IonRouterOutlet, IonPage, IonTabs, IonTabBar, IonTabButton, IonLabel } from '@ionic/vue';
import { waitForRouter } from './utils';

const Tabs = {
  components: { IonPage, IonTabs, IonTabBar, IonTabButton, IonLabel, IonRouterOutlet },
  template: `
    <ion-page>
      <ion-tabs>
        <ion-router-outlet></ion-router-outlet>
        <ion-tab-bar slot="top">
          <ion-tab-button tab="tab1" href="/tab1">
            <ion-label>Tab 1</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="tab2" href="/tab2">
            <ion-label>Tab 2</ion-label>
          </ion-tab-button>
        </ion-tab-bar>
      </ion-tabs>
    </ion-page>
  `,
}
const Tab1 = {
  components: { IonPage },
  template: `<ion-page>Tab 1</ion-page>`
}
const Tab2 = {
  components: { IonPage },
  template: `<ion-page>Tab 2</ion-page>`
}

describe('ion-tabs', () => {
  it('should emit will change and did change events when changing tab', async () => {
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        {
          path: '/',
          component: Tabs,
          children: [
            {
              path: '',
              redirect: 'tab1'
            },
            {
              path: 'tab1',
              component: Tab1,
            },
            {
              path: 'tab2',
              component: Tab2
            }
          ]
        }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const tabs = wrapper.findComponent(IonTabs);
    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsWillChange[0]).toEqual([{ tab: 'tab1' }]);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange[0]).toEqual([{ tab: 'tab1' }]);

    router.push('/tab2')
    await waitForRouter()

    expect(tabs.emitted().ionTabsWillChange.length).toEqual(2);
    expect(tabs.emitted().ionTabsWillChange[1]).toEqual([{ tab: 'tab2' }]);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(2);
    expect(tabs.emitted().ionTabsDidChange[1]).toEqual([{ tab: 'tab2' }]);
  });

  it('should not emit will change and did change events when going to same tab again', async () => {
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        {
          path: '/',
          component: Tabs,
          children: [
            {
              path: '',
              redirect: 'tab1'
            },
            {
              path: 'tab1',
              component: Tab1,
            },
            {
              path: 'tab2',
              component: Tab2
            }
          ]
        }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const tabs = wrapper.findComponent(IonTabs);
    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsWillChange[0]).toEqual([{ tab: 'tab1' }]);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange[0]).toEqual([{ tab: 'tab1' }]);

    router.push('/tab1')
    await waitForRouter()

    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
  });

  it('should not emit will change and did change events when going to a non tabs page', async () => {
    const Sibling = {
      components: { IonPage },
      template: `<ion-page>Sibling Page</ion-page>`
    }
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        {
          path: '/',
          component: Tabs,
          children: [
            {
              path: '',
              redirect: 'tab1'
            },
            {
              path: 'tab1',
              component: Tab1
            },
            {
              path: 'tab2',
              component: Tab2
            }
          ]
        },
        {
          path: '/sibling',
          component: Sibling
        }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const tabs = wrapper.findComponent(IonTabs);
    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsWillChange[0]).toEqual([{ tab: 'tab1' }]);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange[0]).toEqual([{ tab: 'tab1' }]);

    router.push('/sibling');
    await waitForRouter()

    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
  });

  it('should not emit will change and did change events when going to child tab page', async () => {
    const Child = {
      components: { IonPage },
      template: `<ion-page>Child Page</ion-page>`
    }
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        {
          path: '/',
          component: Tabs,
          children: [
            {
              path: '',
              redirect: 'tab1'
            },
            {
              path: 'tab1',
              component: Tab1,
              children: [
                {
                  path: 'child',
                  component: Child
                }
              ]
            },
            {
              path: 'tab2',
              component: Tab2
            }
          ]
        }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    const tabs = wrapper.findComponent(IonTabs);
    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsWillChange[0]).toEqual([{ tab: 'tab1' }]);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange[0]).toEqual([{ tab: 'tab1' }]);

    router.push('/tab1/child');
    await waitForRouter()

    expect(tabs.emitted().ionTabsWillChange.length).toEqual(1);
    expect(tabs.emitted().ionTabsDidChange.length).toEqual(1);
  });

  // https://github.com/ionic-team/ionic-framework/issues/30435
  it('should hide a parameterized tabs page when leaving it after visiting several tabs', async () => {
    const Home = {
      components: { IonPage },
      template: `<ion-page data-pageid="home">Home</ion-page>`
    }
    const DynamicTabs = {
      components: { IonPage, IonTabs, IonTabBar, IonRouterOutlet },
      template: `
        <ion-page data-pageid="tabs">
          <ion-tabs>
            <ion-router-outlet></ion-router-outlet>
            <ion-tab-bar slot="bottom"></ion-tab-bar>
          </ion-tabs>
        </ion-page>
      `,
    }
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: Home },
        {
          path: '/dynamic/:id',
          component: DynamicTabs,
          children: [
            { path: 'a', component: Tab1 },
            { path: 'b', component: Tab2 },
            { path: 'c', component: Tab1 }
          ]
        }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: {
        plugins: [router, IonicVue]
      }
    });

    router.push('/dynamic/123/a');
    await waitForRouter();
    router.push('/dynamic/123/b');
    await waitForRouter();
    router.push('/dynamic/123/c');
    await waitForRouter();
    router.push('/');
    await waitForRouter();

    expect(wrapper.find('[data-pageid="home"]').classes('ion-page-hidden')).toBe(false);
    expect(wrapper.find('[data-pageid="tabs"]').classes('ion-page-hidden')).toBe(true);
  });
});

const TabsPage = {
  components: { IonPage, IonTabs, IonRouterOutlet },
  template: '<ion-page data-pageid="tabs"><ion-tabs><IonRouterOutlet /></ion-tabs></ion-page>',
};
const createPage = (name: string) => ({
  components: { IonPage },
  template: `<ion-page data-pageid="${name}"></ion-page>`,
});

const visiblePages = (wrapper: any) =>
  wrapper
    .findAll('[data-pageid]')
    .filter((page: any) => !page.classes().includes('ion-page-hidden') && !page.classes().includes('ion-page-invisible'))
    .map((page: any) => page.attributes('data-pageid'));

const mountTabs = async () => {
  const router = createRouter({
    history: createWebHistory(process.env.BASE_URL),
    routes: [
      { path: '/', redirect: '/tabs/tab1' },
      {
        path: '/tabs/',
        component: TabsPage,
        children: [
          { path: 'tab1', component: createPage('tab1') },
          { path: 'tab1/child', component: createPage('tab1-child') },
          { path: 'tab2', component: createPage('tab2') },
        ],
      },
      { path: '/settings', component: createPage('settings') },
      { path: '/page1', component: createPage('page1') },
      { path: '/page2', component: createPage('page2') },
    ],
  });

  router.push('/tabs/tab1');
  await router.isReady();
  const wrapper = mount(IonRouterOutlet, {
    global: { plugins: [router, IonicVue] },
  });
  await waitForRouter();

  return { router, wrapper };
};

describe('ion-tabs with router.go()', () => {
  it('should show only the entering tab page when router.go() steps back over a page outside the tabs', async () => {
    const { router, wrapper } = await mountTabs();

    for (const path of ['/tabs/tab2', '/tabs/tab1/child', '/tabs/tab2', '/settings']) {
      await router.push(path);
      await waitForRouter();
    }

    router.go(-2);
    await waitForRouter();

    expect(visiblePages(wrapper)).toEqual(['tabs', 'tab1-child']);
    // Still mounted, since going back reaches /tabs/tab2.
    expect(wrapper.find('[data-pageid="tab2"]').exists()).toBe(true);
  });

  it('should show only the entering tab page after router.go() moves back and forth through tab history', async () => {
    const { router, wrapper } = await mountTabs();

    for (const path of ['/tabs/tab2', '/tabs/tab1', '/tabs/tab1/child', '/settings']) {
      await router.push(path);
      await waitForRouter();
    }

    router.back();
    await waitForRouter();
    router.go(-3);
    await waitForRouter();
    router.go(4);
    await waitForRouter();
    router.go(-1);
    await waitForRouter();

    expect(visiblePages(wrapper)).toEqual(['tabs', 'tab1-child']);
  });
});

describe('ion-tabs with pages outside the tabs', () => {
  // Verifies fix for https://github.com/ionic-team/ionic-framework/issues/30164
  it('should show only the entering tab when going to another tab from pages outside the tabs', async () => {
    const { router, wrapper } = await mountTabs();

    for (const path of ['/page1', '/page2', '/tabs/tab2']) {
      await router.push(path);
      await waitForRouter();
    }

    expect(visiblePages(wrapper)).toEqual(['tabs', 'tab2']);
  });

  // Verifies fix for https://github.com/ionic-team/ionic-framework/issues/30164
  it('should show only the entering tab when returning to a visited tab from pages outside the tabs', async () => {
    const { router, wrapper } = await mountTabs();

    for (const path of ['/tabs/tab2', '/tabs/tab1', '/page1', '/page2', '/tabs/tab2']) {
      await router.push(path);
      await waitForRouter();
    }

    expect(visiblePages(wrapper)).toEqual(['tabs', 'tab2']);
  });
});

// Verifies fix for https://github.com/ionic-team/ionic-framework/issues/30435
describe('ion-tabs in a parameterized route', () => {
  it('should hide the tabs page after visiting three tabs and leaving', async () => {
    const router = createRouter({
      history: createWebHistory(process.env.BASE_URL),
      routes: [
        { path: '/', component: createPage('home') },
        {
          path: '/dynamic/:id/',
          component: TabsPage,
          children: [
            { path: 'a', component: createPage('a') },
            { path: 'b', component: createPage('b') },
            { path: 'c', component: createPage('c') },
          ],
        },
      ],
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount(IonRouterOutlet, {
      global: { plugins: [router, IonicVue] },
    });
    await waitForRouter();

    for (const path of ['/dynamic/123/a', '/dynamic/123/b', '/dynamic/123/c', '/']) {
      await router.push(path);
      await waitForRouter();
    }

    // The active tab stays shown inside the tabs page, so check the top-level pages.
    const tabsPage = wrapper.find('[data-pageid="tabs"]');
    expect(tabsPage.classes()).toContain('ion-page-hidden');
    expect(tabsPage.attributes('aria-hidden')).toBe('true');
    const homePage = wrapper.find('[data-pageid="home"]');
    expect(homePage.classes()).not.toContain('ion-page-hidden');
    expect(homePage.classes()).not.toContain('ion-page-invisible');
  });
});
