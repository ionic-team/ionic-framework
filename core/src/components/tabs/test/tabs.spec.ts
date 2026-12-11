import { newSpecPage } from '@stencil/core/testing';

import { Tab } from '../../tab/tab';
import { Tabs } from '../tabs';

const HTML = `
  <ion-tabs>
    <ion-tab tab="tab-one"></ion-tab>
    <ion-tab tab="tab-two"></ion-tab>
  </ion-tabs>
`;

describe('ion-tabs', () => {
  describe('getSelected()', () => {
    it('should return the name of the initially selected tab', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      expect(await tabsEl.getSelected()).toBe('tab-one');
    });
  });

  describe('getTab()', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
      // getTab() calls printIonError when the tab id is not found, suppress to keep test output clean
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    it('should return the element for an existing tab id', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      const tabEl = page.body.querySelector('ion-tab[tab="tab-two"]')!;
      expect(await tabsEl.getTab('tab-two')).toBe(tabEl);
    });

    it('should return undefined for a non-existent tab id', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      expect(await tabsEl.getTab('does-not-exist')).toBeUndefined();
    });
  });

  describe('select()', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
      // select() calls printIonError when the tab id is not found, suppress to keep test output clean
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    it('should switch to the specified tab and return true', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      const result = await tabsEl.select('tab-two');

      expect(result).toBe(true);
      expect(await tabsEl.getSelected()).toBe('tab-two');
      expect(page.body.querySelector<HTMLIonTabElement>('ion-tab[tab="tab-two"]')!.active).toBe(true);
      expect(page.body.querySelector<HTMLIonTabElement>('ion-tab[tab="tab-one"]')!.active).toBe(false);
    });

    it('should return false when selecting the already active tab', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      const result = await tabsEl.select('tab-one');

      expect(result).toBe(false);
    });

    it('should return false when selecting a non-existent tab id', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      const result = await tabsEl.select('does-not-exist');

      expect(result).toBe(false);
    });
  });

  describe('events', () => {
    it('should emit ionTabsWillChange and ionTabsDidChange when switching tabs', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;

      const willChangeSpy = jest.fn();
      const didChangeSpy = jest.fn();
      tabsEl.addEventListener('ionTabsWillChange', willChangeSpy);
      tabsEl.addEventListener('ionTabsDidChange', didChangeSpy);

      await tabsEl.select('tab-two');
      await page.waitForChanges();

      expect(willChangeSpy).toHaveBeenCalledWith(expect.objectContaining({ detail: { tab: 'tab-two' } }));
      expect(didChangeSpy).toHaveBeenCalledWith(expect.objectContaining({ detail: { tab: 'tab-two' } }));
    });

    it('should not emit ionTabsDidChange when selecting the already active tab', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;

      const didChangeSpy = jest.fn();
      tabsEl.addEventListener('ionTabsDidChange', didChangeSpy);

      await tabsEl.select('tab-one');

      expect(didChangeSpy).not.toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
      // select() calls printIonError when the tab id is not found, suppress to keep test output clean
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    it('should log the correct tab id when selecting a non-existent tab', async () => {
      const page = await newSpecPage({
        components: [Tabs, Tab],
        html: HTML,
      });

      const tabsEl = page.body.querySelector('ion-tabs')!;
      await tabsEl.select('does-not-exist');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Ionic Error]: [ion-tabs] - Tab with id: "does-not-exist" does not exist'
      );
    });
  });
});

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

  it('should allow a selection from an ionTabsDidChange listener once the router has activated the tab', async () => {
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
