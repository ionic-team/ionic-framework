import type { ComponentInterface, EventEmitter } from '@stencil/core';
import { Component, Element, Event, Listen, Method, Prop } from '@stencil/core';
import type { BackButtonEvent } from '@utils/hardware-back-button';
import { debounce } from '@utils/helpers';
import { printIonError, printIonWarning } from '@utils/logging';

import type { AnimationBuilder } from '../../interface';
import type { NavigationHookResult } from '../route/route-interface';

import { ROUTER_INTENT_BACK, ROUTER_INTENT_FORWARD, ROUTER_INTENT_NONE } from './utils/constants';
import { printRedirects, printRoutes } from './utils/debug';
import { readNavState, scrollToFragment, waitUntilNavNode, writeNavState } from './utils/dom';
import type { RouteChain, RouteID, RouterDirection, RouterEventDetail } from './utils/interface';
import { findChainForIDs, findChainForSegments, findRouteRedirect } from './utils/matching';
import { readRedirects, readRoutes } from './utils/parser';
import { chainToSegments, generatePath, parsePath, readSegments, writeSegments } from './utils/path';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 */
@Component({
  tag: 'ion-router',
})
export class Router implements ComponentInterface {
  private previousPath: string | null = null;
  private busy = false;
  private state = 0;
  private lastState = 0;
  private waitPromise?: Promise<void>;
  private fragmentScrollToken = 0;
  /** Bumped by push(), popstate and cancelNavigation(), so a navigation waiting on its guards can tell it was superseded. */
  private navigationToken = 0;
  /** The `navigationToken` of the latest navigation that a guard blocked or `cancelNavigation()` cancelled. */
  private stoppedToken?: number;
  /** Bumped by navigateToRouteId() and cancelNavigation(), so a selection still reading its route can tell it was superseded or cancelled. */
  private routeIdToken = 0;
  /** The guards of the latest navigation, so a superseded one can wait for it to finish. */
  private latestGuards?: Promise<unknown>;
  /** The outlet of the latest `navigateToRouteId()` call. */
  private routeIdOutlet?: HTMLElement;
  /** The outlet, route id and navigation token of the latest `navigateToRouteId()` call that reached `push()`, until it settles. */
  private routeIdNavigation?: { outlet: HTMLElement; id: string; token: number };
  /** The `push()` navigation that is past its guards and updating the outlets, and the outlet that started it. */
  private writing?: { token: number; done: Promise<boolean>; outlet?: HTMLElement };

  @Element() el!: HTMLElement;

  /**
   * The root path to use when matching URLs. By default, this is set to "/", but you can specify
   * an alternate prefix for all URL paths.
   */
  @Prop() root = '/';

  /**
   * The router can work in two "modes":
   * - With hash: `/index.html#/path/to/page`
   * - Without hash: `/path/to/page`
   *
   * Using one or another might depend in the requirements of your app and/or where it's deployed.
   *
   * Usually "hash-less" navigation works better for SEO and it's more user friendly too, but it might
   * requires additional server-side configuration in order to properly work.
   *
   * On the other side hash-navigation is much easier to deploy, it even works over the file protocol.
   *
   * By default, this property is `true`, change to `false` to allow hash-less URLs.
   */
  @Prop() useHash = true;

  /**
   * Event emitted when the route is about to change
   */
  @Event() ionRouteWillChange!: EventEmitter<RouterEventDetail>;

  /**
   * Emitted when the route had changed
   */
  @Event() ionRouteDidChange!: EventEmitter<RouterEventDetail>;

  async componentWillLoad() {
    await waitUntilNavNode();

    const canProceed = await this.runGuards(this.getSegments());
    if (canProceed !== true) {
      if (typeof canProceed === 'object') {
        const { redirect } = canProceed;
        const path = parsePath(redirect);
        this.setSegments(path.segments, ROUTER_INTENT_NONE, path.queryString, path.fragment);
        const result = await this.writeNavStateRoot(path.segments, ROUTER_INTENT_NONE);
        if (result) {
          this.maybeScrollToFragment();
        }
      }
      return;
    }

    const result = await this.onRoutesChanged();
    if (result) {
      this.maybeScrollToFragment();
    }
  }

  componentDidLoad() {
    window.addEventListener('ionRouteRedirectChanged', debounce(this.onRedirectChanged.bind(this), 10));
    window.addEventListener('ionRouteDataChanged', debounce(this.onRoutesChanged.bind(this), 100));
  }

  @Listen('popstate', { target: 'window' })
  protected async onPopState() {
    const direction = this.historyDirection();
    let segments = this.getSegments();

    const token = ++this.navigationToken;
    const canProceed = await this.trackGuards(this.runGuards(segments));
    if (token !== this.navigationToken) {
      if (canProceed === true && segments) {
        return this.syncAfterSupersededPop(generatePath(segments), direction);
      }
      return false;
    }
    if (canProceed !== true) {
      if (typeof canProceed === 'object') {
        segments = parsePath(canProceed.redirect).segments;
      } else {
        this.stoppedToken = token;
        return false;
      }
    }
    // This navigation is newer than the `push()` updating the outlets, so an outlet can no longer select its view again after it.
    this.writing = undefined;
    const result = await this.writeNavStateRoot(segments, direction);
    if (result) {
      this.maybeScrollToFragment();
    }

    return result;
  }

  @Listen('ionBackButton', { target: 'document' })
  protected onBackButton(ev: BackButtonEvent) {
    ev.detail.register(0, (processNextHandler) => {
      this.back();
      processNextHandler();
    });
  }

  /** @internal */
  @Method()
  async canTransition() {
    const canProceed = await this.runGuards();
    if (canProceed !== true) {
      if (typeof canProceed === 'object') {
        return canProceed.redirect;
      } else {
        return false;
      }
    }

    return true;
  }

  /**
   * Navigate to the specified path.
   *
   * @param path The path to navigate to.
   * @param direction The direction of the animation. Defaults to `"forward"`.
   * @param animation A custom animation to use for the transition.
   */
  @Method()
  async push(path: string, direction: RouterDirection = 'forward', animation?: AnimationBuilder) {
    if (path.startsWith('.')) {
      const currentPath = this.previousPath ?? '/';
      // Convert currentPath to an URL by pre-pending a protocol and a host to resolve the relative path.
      const url = new URL(path, `https://host/${currentPath}`);
      path = url.pathname + url.search + url.hash;
    }

    let parsedPath = parsePath(path);

    const token = ++this.navigationToken;
    const canProceed = await this.trackGuards(this.runGuards(parsedPath.segments));
    // A navigation that started while the guards were running wins over this one.
    if (token !== this.navigationToken) {
      return false;
    }
    if (canProceed !== true && typeof canProceed !== 'object') {
      this.stoppedToken = token;
      return false;
    }
    if (typeof canProceed === 'object') {
      parsedPath = parsePath(canProceed.redirect);
    }
    // A redirect to the page already showing should not add a history entry.
    const redirectTo = findRouteRedirect(parsedPath.segments, readRedirects(this.el))?.to;
    if (
      (canProceed !== true || redirectTo) &&
      generatePath(redirectTo?.segments ?? parsedPath.segments) === this.previousPath
    ) {
      direction = ROUTER_INTENT_NONE;
    }

    this.setSegments(parsedPath.segments, direction, parsedPath.queryString, parsedPath.fragment);
    const done = this.writeNavStateRoot(parsedPath.segments, direction, animation);
    const routeIdNavigation = this.routeIdNavigation;
    this.writing = { token, done, outlet: routeIdNavigation?.token === token ? routeIdNavigation.outlet : undefined };
    let result: boolean;
    try {
      result = await done;
    } finally {
      if (this.writing?.token === token) {
        this.writing = undefined;
      }
    }
    if (result) {
      this.maybeScrollToFragment();
    }

    return result;
  }

  /**
   * Cancels the pending selection of `outlet` when it is still reading its route or waiting on its guards.
   * A selection of `outlet` already past its guards cannot be stopped, so this waits for it and resolves
   * to `true` when no newer navigation or selection started, so the outlet selects its view again.
   * Never cancels a newer `push()` or history navigation.
   *
   * @internal
   */
  @Method()
  async cancelNavigation(outlet: HTMLElement): Promise<boolean> {
    // A selection still reading its route has not reached push() yet.
    if (this.routeIdOutlet === outlet) {
      this.routeIdToken++;
    }
    const writing = this.writing?.outlet === outlet ? this.writing : undefined;
    // When the latest navigation was blocked or cancelled, a selection still updating the view is the one to wait for.
    if (this.stoppedToken !== this.navigationToken) {
      const latest = this.routeIdNavigation;
      if (latest?.outlet !== outlet || latest.token !== this.navigationToken) {
        return false;
      }
      if (writing?.token !== latest.token) {
        this.stoppedToken = ++this.navigationToken;
      }
    }
    if (!writing) {
      return false;
    }
    const token = this.navigationToken;
    const routeIdToken = this.routeIdToken;
    // The result is not checked: an earlier selection of the same view may have changed it already.
    await writing.done;
    return token === this.navigationToken && routeIdToken === this.routeIdToken;
  }

  /** Go back to previous page in the window.history. */
  @Method()
  back(): Promise<void> {
    window.history.back();
    return Promise.resolve(this.waitPromise);
  }

  /** @internal */
  @Method()
  async printDebug() {
    printRoutes(readRoutes(this.el));
    printRedirects(readRedirects(this.el));
  }

  /**
   * Navigates to the URL that results from `routeId` becoming the active route of `outlet`,
   * keeping the route ids of the outlets around it (parent outlets and the outlets nested in
   * `routeId.element`). Outlets such as `ion-tabs` call this when the user selects a view so
   * that guards, redirects and the URL are handled by the router before the outlet is updated
   * through `setRouteId`.
   *
   * Resolves to `false` when the outlet is not part of the routed tree, when no route matches,
   * when a required param of the matching route is missing, when the same selection is already
   * waiting on its guards, when the navigation is blocked or cancelled, when a guard or
   * `ion-route-redirect` redirects to the page that is already showing, or when a newer navigation
   * starts before this one finishes running its guards.
   *
   * @internal
   */
  @Method()
  async navigateToRouteId(
    outlet: HTMLElement,
    routeId: RouteID,
    direction: RouterDirection = ROUTER_INTENT_FORWARD
  ): Promise<boolean> {
    const routeIdToken = ++this.routeIdToken;
    // navigationToken is only bumped once push() runs, so a selection that cannot build a URL leaves a navigation waiting on its guards running.
    const navigationToken = this.navigationToken;
    this.routeIdOutlet = outlet;
    // Drop a repeated selection while the first one is still waiting on its guards, so they don't run twice.
    const latest = this.routeIdNavigation;
    if (
      latest?.outlet === outlet &&
      latest.id === routeId.id &&
      latest.token === navigationToken &&
      this.writing?.token !== latest.token
    ) {
      return false;
    }
    const { ids, overrideIndex } = await readNavState(window.document.body, { outlet, routeId });
    // Reading the outlets takes longer for some views, so a navigation requested later may already have started.
    if (routeIdToken !== this.routeIdToken || navigationToken !== this.navigationToken) {
      return false;
    }
    if (overrideIndex === -1) {
      printIonWarning(
        '[ion-router] - The outlet is not part of the routed outlet tree, navigation was cancelled. ' +
          'Add the "no-router" attribute to outlets that ion-router should not control.'
      );
      return false;
    }

    // Skip routes that cannot build a URL from the known params, such as a child route
    // with a required param when the selected view has not rendered its nested outlet yet.
    const allRoutes = readRoutes(this.el);
    const routes = allRoutes.filter((route) => {
      const mapped = findChainForIDs(ids, [route]);
      return !mapped || chainToSegments(mapped) !== null;
    });
    const chain = findChainForIDs(ids, routes);
    // findChainForIDs returns the best prefix match, so make sure the requested route is part of it.
    if (!chain || chain[overrideIndex]?.id !== routeId.id.toLowerCase()) {
      if (findChainForIDs(ids, allRoutes)?.[overrideIndex]?.id === routeId.id.toLowerCase()) {
        printIonWarning(
          '[ion-router] - Navigation was cancelled because a required param is missing for the selected view. Route ids:',
          ids.map((i) => i.id)
        );
        return false;
      }
      printIonWarning(
        '[ion-router] - No matching URL, navigation was cancelled. Add an ion-route for the selected view. Route ids:',
        ids.map((i) => i.id)
      );
      return false;
    }

    const navigation = this.push(generatePath(chainToSegments(chain)!), direction);
    // push() bumps navigationToken before it awaits the guards.
    const routeIdNavigation = { outlet, id: routeId.id, token: this.navigationToken };
    this.routeIdNavigation = routeIdNavigation;
    // A settled selection has nothing left to cancel.
    const settle = () => {
      if (this.routeIdNavigation === routeIdNavigation) {
        this.routeIdNavigation = undefined;
      }
    };
    navigation.then(settle, settle);
    return navigation;
  }

  /** This handler gets called when a `ion-route-redirect` component is added to the DOM or if the from or to property of such node changes. */
  private onRedirectChanged() {
    const segments = this.getSegments();
    if (segments && findRouteRedirect(segments, readRedirects(this.el))) {
      this.writeNavStateRoot(segments, ROUTER_INTENT_NONE);
    }
  }

  /** This handler gets called when a `ion-route` component is added to the DOM or if the from or to property of such node changes. */
  private onRoutesChanged() {
    return this.writeNavStateRoot(this.getSegments(), ROUTER_INTENT_NONE);
  }

  private trackGuards<T>(guards: Promise<T>): Promise<T> {
    this.latestGuards = guards.catch(() => undefined);
    return guards;
  }

  /**
   * The browser already shows `path` after going back or forward, but a newer navigation started
   * while the guards ran. When that navigation ends without changing the URL, such as a tab selection
   * that a guard blocks, the view is brought back in line with the URL.
   */
  private async syncAfterSupersededPop(path: string, direction: RouterDirection): Promise<boolean> {
    let guards: Promise<unknown> | undefined;
    do {
      guards = this.latestGuards;
      await guards;
      await this.waitPromise;
    } while (guards !== this.latestGuards);

    const segments = this.getSegments();
    if (!segments || generatePath(segments) !== path || this.previousPath === path) {
      return false;
    }
    return this.writeNavStateRoot(segments, direction);
  }

  private historyDirection() {
    const win = window;

    if (win.history.state === null) {
      this.state++;
      win.history.replaceState(this.state, win.document.title, win.document.location?.href);
    }

    const state = win.history.state;
    const lastState = this.lastState;
    this.lastState = state;

    if (state > lastState || (state >= lastState && lastState > 0)) {
      return ROUTER_INTENT_FORWARD;
    }
    if (state < lastState) {
      return ROUTER_INTENT_BACK;
    }
    return ROUTER_INTENT_NONE;
  }

  private async writeNavStateRoot(
    segments: string[] | null,
    direction: RouterDirection,
    animation?: AnimationBuilder
  ): Promise<boolean> {
    if (!segments) {
      printIonError('[ion-router] - URL is not part of the routing set.');
      return false;
    }

    // lookup redirect rule
    const redirects = readRedirects(this.el);
    const redirect = findRouteRedirect(segments, redirects);

    let redirectFrom: string[] | null = null;

    if (redirect) {
      const { segments: toSegments, queryString, fragment } = redirect.to!;
      // Every caller has already written the URL, so the redirect replaces that entry.
      this.setSegments(toSegments, ROUTER_INTENT_NONE, queryString, fragment);
      redirectFrom = redirect.from;
      segments = toSegments;
    }

    // lookup route chain
    const routes = readRoutes(this.el);
    const chain = findChainForSegments(segments, routes);
    if (!chain) {
      printIonError('[ion-router] - The path does not match any route.');
      return false;
    }

    // write DOM give
    return this.safeWriteNavState(document.body, chain, direction, segments, redirectFrom, 0, animation);
  }

  private async safeWriteNavState(
    node: HTMLElement | undefined,
    chain: RouteChain,
    direction: RouterDirection,
    segments: string[],
    redirectFrom: string[] | null,
    index = 0,
    animation?: AnimationBuilder
  ): Promise<boolean> {
    const unlock = await this.lock();
    let changed = false;
    try {
      changed = await this.writeNavState(node, chain, direction, segments, redirectFrom, index, animation);
    } catch (e) {
      printIonError('[ion-router] - Exception in safeWriteNavState:', e);
    }
    unlock();
    return changed;
  }

  private async lock() {
    const p = this.waitPromise;
    let resolve!: () => void;
    this.waitPromise = new Promise((r) => (resolve = r));

    if (p !== undefined) {
      await p;
    }
    return resolve;
  }

  /**
   * Executes the beforeLeave hook of the source route and the beforeEnter hook of the target route if they exist.
   *
   * When the beforeLeave hook does not return true (to allow navigating) then that value is returned early and the beforeEnter is executed.
   * Otherwise the beforeEnterHook hook of the target route is executed.
   */
  private async runGuards(
    to: string[] | null = this.getSegments(),
    from?: string[] | null
  ): Promise<NavigationHookResult> {
    if (from === undefined) {
      from = parsePath(this.previousPath).segments;
    }

    if (!to || !from) {
      return true;
    }

    const routes = readRoutes(this.el);

    const fromChain = findChainForSegments(from, routes);

    const beforeLeaveHook = fromChain && fromChain[fromChain.length - 1].beforeLeave;

    const canLeave = beforeLeaveHook ? await beforeLeaveHook() : true;
    if (canLeave === false || typeof canLeave === 'object') {
      return canLeave;
    }

    const toChain = findChainForSegments(to, routes);

    const beforeEnterHook = toChain && toChain[toChain.length - 1].beforeEnter;

    return beforeEnterHook ? beforeEnterHook() : true;
  }

  private async writeNavState(
    node: HTMLElement | undefined,
    chain: RouteChain,
    direction: RouterDirection,
    segments: string[],
    redirectFrom: string[] | null,
    index = 0,
    animation?: AnimationBuilder
  ): Promise<boolean> {
    if (this.busy) {
      printIonWarning('[ion-router] - Router is busy, transition was cancelled.');
      return false;
    }
    this.busy = true;

    // generate route event and emit will change
    const routeEvent = this.routeChangeEvent(segments, redirectFrom);
    if (routeEvent) {
      this.ionRouteWillChange.emit(routeEvent);
    }

    const changed = await writeNavState(node, chain, direction, index, false, animation);
    this.busy = false;

    // emit did change
    if (routeEvent) {
      this.ionRouteDidChange.emit(routeEvent);
    }
    return changed;
  }

  private setSegments(segments: string[], direction: RouterDirection, queryString?: string, fragment?: string) {
    this.state++;
    // Every URL write invalidates any in-flight fragment scroll: a newer nav
    // (with or without a fragment, successful or not) should always supersede.
    this.fragmentScrollToken++;
    writeSegments(window.history, this.root, this.useHash, segments, direction, this.state, queryString, fragment);
  }

  private getSegments(): string[] | null {
    return readSegments(window.location, this.root, this.useHash);
  }

  private getFragment(): string | undefined {
    // In hash mode the URL fragment trails a second `#` (e.g. `#/path#anchor`);
    // parse the routing portion to extract it.
    const raw = this.useHash ? parsePath(window.location.hash.slice(1)).fragment : window.location.hash.slice(1);
    return raw ? raw : undefined;
  }

  /**
   * Fires a best-effort scroll to the current URL fragment. The scroll bails
   * if a newer `setSegments` advances `fragmentScrollToken` mid-flight.
   */
  private maybeScrollToFragment() {
    const fragment = this.getFragment();
    if (!fragment) return;
    const token = this.fragmentScrollToken;
    // Fire-and-forget; the returned promise resolves only after the scroll
    // animation completes, which the caller does not need to await.
    scrollToFragment(fragment, () => token === this.fragmentScrollToken).catch(() => {});
  }

  private routeChangeEvent(toSegments: string[], redirectFromSegments: string[] | null): RouterEventDetail | null {
    const from = this.previousPath;
    const to = generatePath(toSegments);
    this.previousPath = to;
    if (to === from) {
      return null;
    }
    const redirectedFrom = redirectFromSegments ? generatePath(redirectFromSegments) : null;
    return {
      from,
      redirectedFrom,
      to,
    };
  }
}
