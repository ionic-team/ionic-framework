import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { setFlagsFromString } from 'v8';
import { runInNewContext } from 'vm';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import { IonicVue, IonApp, IonRouterOutlet, IonPage } from '@ionic/vue';
import { waitForRouter } from './utils';

/**
 * Exposes `gc()` so the tests can check that a page is
 * released once it leaves the DOM. Setting the flag at
 * runtime only adds `gc` to contexts created afterward,
 * so read it from a new one.
 */
setFlagsFromString('--expose-gc');
const gc: () => void = runInNewContext('gc');

const collectGarbage = async () => {
  for (let i = 0; i < 5; i++) {
    gc();
    await new Promise((r) => setTimeout(r, 0));
  }
};

const App = {
  components: { IonApp, IonRouterOutlet },
  template: '<ion-app><ion-router-outlet /></ion-app>',
};

const Home = {
  components: { IonPage },
  template: '<ion-page>Home</ion-page>',
};

const Detail = {
  components: { IonPage },
  props: ['id'],
  template: '<ion-page class="detail">Detail {{ id }}</ion-page>',
};

const createGuardedDetail = (leftPages: string[]) => ({
  ...Detail,
  beforeRouteLeave(this: { id: string }) {
    leftPages.push(this.id);
  },
});

const Settings = {
  components: { IonPage },
  template: '<ion-page>Settings</ion-page>',
};

const createAppRouter = (detail = Detail) =>
  createRouter({
    history: createWebHistory(process.env.BASE_URL),
    routes: [
      { path: '/', component: Home },
      { path: '/message/:id', component: detail, props: true },
      { path: '/settings', component: Settings },
    ],
  });

const mountApp = async (router: ReturnType<typeof createAppRouter>) => {
  router.push('/');
  await router.isReady();
  return mount(App, {
    global: { plugins: [router, IonicVue] },
    attachTo: document.body,
  });
};

enableAutoUnmount(afterEach);

describe('Detached pages', () => {
  it('should release a page after navigating back from it', async () => {
    const router = createAppRouter();
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    const detailPage = new WeakRef(document.querySelector('.detail')!);

    router.back();
    await waitForRouter();
    expect(document.querySelector('.detail')).toBeNull();

    await collectGarbage();
    expect(detailPage.deref()).toBeUndefined();
  });

  it('should release a page after it is replaced', async () => {
    const router = createAppRouter();
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    const detailPage = new WeakRef(document.querySelector('.detail')!);

    router.replace('/settings');
    await waitForRouter();
    expect(document.querySelector('.detail')).toBeNull();

    await collectGarbage();
    expect(detailPage.deref()).toBeUndefined();
  });

  it('should release a page after navigating back to a page of the same route', async () => {
    const router = createAppRouter();
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    router.push('/message/2');
    await waitForRouter();
    const secondDetailPage = new WeakRef(document.querySelectorAll('.detail')[1]);

    router.back();
    await waitForRouter();
    expect(document.querySelectorAll('.detail').length).toBe(1);

    await collectGarbage();
    expect(secondDetailPage.deref()).toBeUndefined();
  });

  it('should run the leave guard of the page navigated back to', async () => {
    const leftPages: string[] = [];
    const router = createAppRouter(createGuardedDetail(leftPages));
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    router.push('/message/2');
    await waitForRouter();

    router.back();
    await waitForRouter();
    expect(router.currentRoute.value.path).toBe('/message/1');

    router.push('/settings');
    await waitForRouter();

    expect(leftPages).toEqual(['1']);
  });

  it('should run the leave guard of the page navigated back to with router.go()', async () => {
    const leftPages: string[] = [];
    const router = createAppRouter(createGuardedDetail(leftPages));
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    router.push('/message/2');
    await waitForRouter();
    router.push('/message/3');
    await waitForRouter();

    router.go(-2);
    await waitForRouter();
    expect(router.currentRoute.value.path).toBe('/message/1');

    router.push('/settings');
    await waitForRouter();

    expect(leftPages).toEqual(['1']);
  });

  it('should run the leave guard of the page navigated forward to with router.go()', async () => {
    const leftPages: string[] = [];
    const router = createAppRouter(createGuardedDetail(leftPages));
    await mountApp(router);

    router.push('/message/1');
    await waitForRouter();
    router.push('/message/2');
    await waitForRouter();
    router.push('/message/3');
    await waitForRouter();

    router.go(-2);
    await waitForRouter();
    router.go(2);
    await waitForRouter();
    expect(router.currentRoute.value.path).toBe('/message/3');

    router.push('/settings');
    await waitForRouter();

    expect(leftPages).toEqual(['3']);
  });
});
