import { newSpecPage } from '@stencil/core/testing';

import { Tab } from '../../tab/tab';
import { Tabs } from '../tabs';

describe('tabs: getTab', () => {
  it('should name the requested tab when it does not exist', async () => {
    const page = await newSpecPage({
      components: [Tabs, Tab],
      html: `
        <ion-tabs>
          <ion-tab tab="home">Home</ion-tab>
        </ion-tabs>
      `,
    });

    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    const tabs = page.body.querySelector('ion-tabs')!;
    const tab = await tabs.getTab('settings');

    expect(tab).toBeUndefined();
    expect(consoleError).toHaveBeenCalledWith('[Ionic Error]: [ion-tabs] - Tab with id: "settings" does not exist');

    consoleError.mockRestore();
  });
});

describe('tabs: select', () => {
  const tabsWithRouter = `
    <ion-router></ion-router>
    <ion-tabs>
      <ion-tab tab="one">One</ion-tab>
      <ion-tab tab="two">Two</ion-tab>
    </ion-tabs>
  `;

  const setup = async (html: string) => {
    const page = await newSpecPage({ components: [Tabs, Tab], html });
    const router = page.body.querySelector('ion-router') as any;
    const tabs = page.body.querySelector('ion-tabs')!;
    const tabOne = page.body.querySelector<HTMLIonTabElement>('ion-tab[tab="one"]')!;
    const tabTwo = page.body.querySelector<HTMLIonTabElement>('ion-tab[tab="two"]')!;
    return { page, router, tabs, tabOne, tabTwo };
  };

  it('should delegate the selection to the router instead of switching the view', async () => {
    const { router, tabs, tabTwo } = await setup(tabsWithRouter);
    router.navigateToRouteId = jest.fn().mockResolvedValue(true);

    await expect(tabs.select('two')).resolves.toBe(true);

    expect(router.navigateToRouteId).toHaveBeenCalledWith(tabs, { id: 'two', element: tabTwo });
    expect(tabTwo.active).toBe(false);
    expect(await tabs.getSelected()).toBeUndefined();
  });

  it('should not select the tab when the router rejects the navigation', async () => {
    const { router, tabs, tabTwo } = await setup(tabsWithRouter);
    router.navigateToRouteId = jest.fn().mockResolvedValue(false);

    await expect(tabs.select('two')).resolves.toBe(false);

    expect(tabTwo.active).toBe(false);
    expect(await tabs.getSelected()).toBeUndefined();
  });

  it('should activate the tab when the router calls setRouteId', async () => {
    const { tabs, tabTwo } = await setup(tabsWithRouter);

    const result = await tabs.setRouteId('two');
    await result.markVisible!();

    expect(result.changed).toBe(true);
    expect(tabTwo.active).toBe(true);
    expect(await tabs.getSelected()).toBe('two');
  });

  it('should activate a tab with a mixed-case name from the lowercased route id', async () => {
    const page = await newSpecPage({
      components: [Tabs, Tab],
      html: `
        <ion-router></ion-router>
        <ion-tabs>
          <ion-tab tab="TabOne">One</ion-tab>
          <ion-tab tab="TabTwo">Two</ion-tab>
        </ion-tabs>
      `,
    });
    const tabs = page.body.querySelector('ion-tabs')!;
    const tabTwo = page.body.querySelector<HTMLIonTabElement>('ion-tab[tab="TabTwo"]')!;

    const result = await tabs.setRouteId('tabtwo');
    await result.markVisible!();

    expect(result.changed).toBe(true);
    expect(tabTwo.active).toBe(true);
    expect(await tabs.getSelected()).toBe('TabTwo');
  });

  it('should switch the view locally when the tabs have the no-router attribute', async () => {
    const { router, tabs, tabOne, tabTwo } = await setup(`
      <ion-router></ion-router>
      <ion-tabs no-router>
        <ion-tab tab="one">One</ion-tab>
        <ion-tab tab="two">Two</ion-tab>
      </ion-tabs>
    `);
    router.navigateToRouteId = jest.fn().mockResolvedValue(true);

    await expect(tabs.select('two')).resolves.toBe(true);

    expect(router.navigateToRouteId).not.toHaveBeenCalled();
    expect(tabTwo.active).toBe(true);
    expect(tabOne.active).toBe(false);
  });

  it('should drop a repeated selection of the tab the router is navigating to', async () => {
    const { router, tabs } = await setup(tabsWithRouter);
    let finish!: (value: boolean) => void;
    router.navigateToRouteId = jest.fn().mockReturnValue(new Promise<boolean>((resolve) => (finish = resolve)));

    const first = tabs.select('two');
    const second = tabs.select('two');
    finish(true);

    await expect(second).resolves.toBe(false);
    await expect(first).resolves.toBe(true);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(1);
  });

  it('should navigate to another tab selected while a router navigation is in flight', async () => {
    const { router, tabs, tabOne } = await setup(tabsWithRouter);
    let finish!: (value: boolean) => void;
    router.navigateToRouteId = jest
      .fn()
      .mockReturnValueOnce(new Promise<boolean>((resolve) => (finish = resolve)))
      .mockResolvedValueOnce(true);

    const first = tabs.select('two');
    const second = tabs.select('one');
    finish(false);

    await expect(second).resolves.toBe(true);
    await expect(first).resolves.toBe(false);
    expect(router.navigateToRouteId).toHaveBeenLastCalledWith(tabs, { id: 'one', element: tabOne });
  });

  it('should start a new navigation when a tab is selected again after the router rejected it', async () => {
    const { router, tabs } = await setup(tabsWithRouter);
    router.navigateToRouteId = jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await expect(tabs.select('two')).resolves.toBe(false);

    await expect(tabs.select('two')).resolves.toBe(true);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(2);
  });

  it('should keep dropping a repeated selection of a newer tab when an older navigation finishes', async () => {
    const { router, tabs } = await setup(tabsWithRouter);
    let finishTwo!: (value: boolean) => void;
    let finishOne!: (value: boolean) => void;
    router.navigateToRouteId = jest
      .fn()
      .mockReturnValueOnce(new Promise<boolean>((resolve) => (finishTwo = resolve)))
      .mockReturnValueOnce(new Promise<boolean>((resolve) => (finishOne = resolve)));

    const first = tabs.select('two');
    const second = tabs.select('one');
    finishTwo(false);
    await expect(first).resolves.toBe(false);
    const third = tabs.select('one');
    finishOne(true);

    await expect(third).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(2);
  });

  it('should keep dropping a repeated selection when the router rewrites the tabs without switching', async () => {
    const { router, tabs } = await setup(tabsWithRouter);
    const initial = await tabs.setRouteId('one');
    await initial.markVisible!();
    let finish!: (value: boolean) => void;
    router.navigateToRouteId = jest.fn().mockReturnValue(new Promise<boolean>((resolve) => (finish = resolve)));

    const first = tabs.select('two');
    await tabs.setRouteId('one');
    const second = tabs.select('two');
    finish(false);

    await expect(second).resolves.toBe(false);
    await expect(first).resolves.toBe(false);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(1);
  });

  it('should not wait for the router when the tab it is showing is selected again', async () => {
    const { router, tabs } = await setup(tabsWithRouter);
    // Without markVisible() the router is still showing the tab.
    await tabs.setRouteId('two');
    router.cancelNavigation = jest.fn().mockReturnValue(new Promise<boolean>(() => {}));

    const selected = await Promise.race([
      tabs.select('two'),
      new Promise((resolve) => setTimeout(() => resolve('pending'), 50)),
    ]);

    expect(selected).toBe(false);
    expect(router.cancelNavigation).toHaveBeenCalledWith(tabs);
  });

  it('should pass the route params of a tab to the router when it is selected again', async () => {
    const { router, tabs, tabTwo } = await setup(tabsWithRouter);
    const toTwo = await tabs.setRouteId('two', { uid: '5' });
    await toTwo.markVisible!();
    expect(await tabs.getRouteId()).toEqual({ id: 'two', element: tabTwo, params: { uid: '5' } });
    const toOne = await tabs.setRouteId('one');
    await toOne.markVisible!();
    router.navigateToRouteId = jest.fn().mockResolvedValue(true);

    await tabs.select('two');

    expect(router.navigateToRouteId).toHaveBeenCalledWith(tabs, { id: 'two', element: tabTwo, params: { uid: '5' } });
  });

  it('should allow selecting another tab from an ionTabsDidChange listener during a router activation', async () => {
    const { router, tabs, tabOne } = await setup(tabsWithRouter);
    router.navigateToRouteId = jest.fn(async (_outlet: HTMLElement, routeId: { id: string }) => {
      const result = await tabs.setRouteId(routeId.id);
      await result.markVisible!();
      return true;
    });
    let nested: Promise<boolean> | undefined;
    tabs.addEventListener('ionTabsDidChange', (ev: any) => {
      if (ev.detail.tab === 'two') {
        nested = tabs.select('one');
      }
    });

    await expect(tabs.select('two')).resolves.toBe(true);

    await expect(nested).resolves.toBe(true);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(2);
    expect(tabOne.active).toBe(true);
  });

  it('should allow selecting the requested tab again after the router redirected to another tab', async () => {
    const { router, tabs, tabTwo } = await setup(`
      <ion-router></ion-router>
      <ion-tabs>
        <ion-tab tab="one">One</ion-tab>
        <ion-tab tab="two">Two</ion-tab>
        <ion-tab tab="three">Three</ion-tab>
      </ion-tabs>
    `);
    const initial = await tabs.setRouteId('one');
    await initial.markVisible!();
    router.navigateToRouteId = jest
      .fn()
      .mockImplementationOnce(async () => {
        const redirect = await tabs.setRouteId('three');
        await redirect.markVisible!();
        return true;
      })
      .mockImplementationOnce(async (_outlet: HTMLElement, routeId: { id: string }) => {
        const result = await tabs.setRouteId(routeId.id);
        await result.markVisible!();
        return true;
      });
    let nested: Promise<boolean> | undefined;
    tabs.addEventListener('ionTabsDidChange', (ev: any) => {
      if (ev.detail.tab === 'three') {
        nested = tabs.select('two');
      }
    });

    await expect(tabs.select('two')).resolves.toBe(true);

    await expect(nested).resolves.toBe(true);
    expect(router.navigateToRouteId).toHaveBeenCalledTimes(2);
    expect(tabTwo.active).toBe(true);
  });
});
