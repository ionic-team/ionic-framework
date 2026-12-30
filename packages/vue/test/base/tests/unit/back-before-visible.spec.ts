import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from '@ionic/vue-router';
import { IonicVue, IonPage, IonRouterOutlet } from '@ionic/vue';
import { waitForRouter } from './utils';

enableAutoUnmount(afterEach);

const createPage = (id: string) => ({
  components: { IonPage },
  template: `<ion-page data-pageid="${id}"></ion-page>`
});

describe('Back before the next page is visible', () => {
  // https://github.com/ionic-team/ionic-framework/issues/32014
  it('should show the previous page', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: createPage('home') },
        { path: '/next', component: createPage('next') }
      ]
    });

    router.push('/');
    await router.isReady();
    const wrapper = mount({ template: '<ion-router-outlet />', components: { IonRouterOutlet } }, {
      global: { plugins: [router, IonicVue] }
    });
    await waitForRouter();

    // Hold transitions so the entering page stays invisible until released.
    let release: () => void;
    let queue = new Promise<void>((resolve) => (release = resolve));
    (wrapper.find('ion-router-outlet').element as any).commit = (enteringEl: HTMLElement, leavingEl?: HTMLElement) =>
      (queue = queue
        .then(() => new Promise<void>((resolve) => setTimeout(resolve)))
        .then(() => {
          enteringEl.classList.remove('ion-page-invisible', 'ion-page-hidden');
          enteringEl.removeAttribute('aria-hidden');
          leavingEl?.classList.add('ion-page-hidden');
        }));

    router.push('/next');
    await waitForRouter();
    router.back();
    await waitForRouter();
    release!();
    await waitForRouter();

    const visible = wrapper.findAll('.ion-page:not(.ion-page-hidden):not(.ion-page-invisible)');
    expect(visible.map((page) => page.attributes('data-pageid'))).toEqual(['home']);
  });
});
