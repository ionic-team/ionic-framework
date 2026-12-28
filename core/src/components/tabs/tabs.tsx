import type { EventEmitter } from '@stencil/core';
import { Component, Element, Event, Host, Method, Prop, State, h } from '@stencil/core';
import { printIonError } from '@utils/logging';

import type { ComponentProps } from '../../interface';
import type { NavOutlet, RouteID, RouteWrite } from '../router/utils/interface';
import type { TabButtonClickEventDetail } from '../tab-bar/tab-bar-interface';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @slot - Content is placed between the named slots if provided without a slot.
 * @slot top - Content is placed at the top of the screen.
 * @slot bottom - Content is placed at the bottom of the screen.
 */
@Component({
  tag: 'ion-tabs',
  styleUrl: 'tabs.scss',
  shadow: true,
})
export class Tabs implements NavOutlet {
  private transitioning = false;
  private navigatingTo?: HTMLIonTabElement;
  private routeParams = new WeakMap<HTMLIonTabElement, ComponentProps | undefined>();
  private leavingTab?: HTMLIonTabElement;

  @Element() el!: HTMLIonTabsElement;

  @State() selectedTab?: HTMLIonTabElement;

  /** @internal */
  @Prop({ mutable: true }) useRouter = false;

  /**
   * Emitted when the navigation will load a component.
   * @internal
   */
  @Event() ionNavWillLoad!: EventEmitter<void>;

  /**
   * Emitted when the navigation is about to transition to a new component.
   */
  @Event({ bubbles: false }) ionTabsWillChange!: EventEmitter<{ tab: string }>;

  /**
   * Emitted when the navigation has finished transitioning to a new component.
   */
  @Event({ bubbles: false }) ionTabsDidChange!: EventEmitter<{ tab: string }>;

  async componentWillLoad() {
    if (!this.useRouter) {
      /**
       * JavaScript and StencilJS use `ion-router`, while
       * the other frameworks use `ion-router-outlet`.
       *
       * If either component is present then tabs will not use
       * a basic tab-based navigation. It will use the history
       * stack or URL updates associated with the router.
       */
      this.useRouter =
        (!!this.el.querySelector('ion-router-outlet') || !!document.querySelector('ion-router')) &&
        !this.el.closest('[no-router]');
    }
    if (!this.useRouter) {
      const tabs = this.tabs;
      if (tabs.length > 0) {
        await this.select(tabs[0]);
      }
    }
    this.ionNavWillLoad.emit();
  }

  componentDidLoad() {
    this.updateTabBar();
  }

  componentDidUpdate() {
    this.updateTabBar();
  }

  private updateTabBar() {
    const tabBar = this.el.querySelector('ion-tab-bar');
    if (!tabBar) {
      return;
    }

    const tab = this.selectedTab ? this.selectedTab.tab : undefined;

    // If tabs has no selected tab but tab-bar already has a selected-tab set,
    // don't overwrite it. This handles cases where tab-bar is used without ion-tab elements.
    if (tab === undefined) {
      return;
    }

    if (tabBar.selectedTab === tab) {
      return;
    }

    tabBar.selectedTab = tab;
  }

  /**
   * Select a tab by the value of its `tab` property or an element reference.
   *
   * When `ion-router` is used, the selection is a router navigation: the navigation guards run,
   * the URL is updated and the router then activates the tab. Resolves to `false` when the
   * navigation is blocked, when no route matches the tab, when a required param of the tab's route
   * is not known yet or when the `ion-tabs` is not part of the routed outlet tree. When a guard or
   * an `ion-route-redirect` redirects the navigation, the redirect target is activated instead of the
   * requested tab and the method resolves to `true`, or to `false` when the redirect target is the page
   * that is already showing.
   * Selecting the same tab again while its navigation is pending resolves to `false`.
   * Selecting the tab that is already selected while another tab's navigation is still waiting on its
   * guards cancels that navigation, and both calls resolve to `false`. When that navigation is already
   * past its guards, it finishes and the tab that was already selected is then selected again, unless a
   * newer navigation starts first. Selecting it again is a new navigation that runs the guards, so it can
   * be blocked or redirected too. Both calls resolve to `true` when neither navigation is blocked,
   * redirected or superseded.
   * A newer navigation that starts before the guards of this one finish, such as selecting another tab,
   * `push()` or going back in the browser history, supersedes it, and this one then resolves to `false`.
   *
   * In React and Vue, this method only works when tabs are used without a router outlet. With a router outlet,
   * tabs are coupled to the framework's router, so navigate with the router instead.
   *
   * @param tab The tab instance to select. If passed a string, it should be the value of the tab's `tab` property.
   */
  @Method()
  async select(tab: string | HTMLIonTabElement): Promise<boolean> {
    const selectedTab = getTab(this.tabs, tab);
    const router = this.useRouter ? document.querySelector('ion-router') : null;
    // Reselecting the current tab cancels another tab's pending navigation. Once that one is past its guards,
    // the router waits for it and this tab is selected again.
    if (router && selectedTab !== undefined && selectedTab === this.selectedTab) {
      this.navigatingTo = undefined;
      const reselected = router
        .cancelNavigation(this.el)
        .then((replaced) => replaced && this.selectedTab !== selectedTab && this.select(selectedTab));
      // While the router is still showing this tab, a page that awaits this call would block the update it waits for.
      if (this.transitioning) {
        reselected.catch(() => undefined);
        return false;
      }
      return reselected;
    }
    if (!this.shouldSwitch(selectedTab)) {
      return false;
    }

    if (router) {
      // Drop a repeated selection of the tab the router has not activated yet, such as a double click.
      // Another tab starts its own navigation, which supersedes the pending one.
      if (this.navigatingTo === selectedTab) {
        return false;
      }
      this.navigatingTo = selectedTab;
      try {
        const params = this.routeParams.get(selectedTab);
        return await router.navigateToRouteId(this.el, {
          id: selectedTab.tab,
          element: selectedTab,
          ...(params && { params }),
        });
      } finally {
        // A newer selection may have started its own navigation.
        if (this.navigatingTo === selectedTab) {
          this.navigatingTo = undefined;
        }
      }
    }

    await this.setActive(selectedTab);
    this.tabSwitch();

    return true;
  }

  /**
   * Get a specific tab by the value of its `tab` property or an element reference.
   *
   * In React and Vue, this method only works when tabs are used without a router outlet.
   *
   * @param tab The tab instance to get. If passed a string, it should be the value of the tab's `tab` property.
   */
  @Method()
  async getTab(tab: string | HTMLIonTabElement): Promise<HTMLIonTabElement | undefined> {
    return getTab(this.tabs, tab);
  }

  /**
   * Get the currently selected tab.
   *
   * In React and Vue, this method only works when tabs are used without a router outlet.
   */
  @Method()
  getSelected(): Promise<string | undefined> {
    return Promise.resolve(this.selectedTab ? this.selectedTab.tab : undefined);
  }

  /** @internal */
  @Method()
  async setRouteId(id: string, params?: ComponentProps): Promise<RouteWrite> {
    // The router lowercases route ids, so match the tab name ignoring case.
    const routedTab = this.tabs.find((t) => t.tab.toLowerCase() === id.toLowerCase());
    const selectedTab = getTab(this.tabs, routedTab ?? id);
    if (selectedTab) {
      // Keep the params of the tab's route so selecting the tab again can rebuild its URL.
      this.routeParams.set(selectedTab, params);
    }
    if (!this.shouldSwitch(selectedTab)) {
      return { changed: false, element: this.selectedTab };
    }

    // The router may show another tab than the one selected, such as after a redirect, so that one can be selected again.
    this.navigatingTo = undefined;
    await this.setActive(selectedTab);
    return {
      changed: true,
      element: this.selectedTab,
      markVisible: () => this.tabSwitch(),
    };
  }

  /** @internal */
  @Method()
  async getRouteId(): Promise<RouteID | undefined> {
    const tabId = this.selectedTab?.tab;
    if (tabId === undefined) {
      return undefined;
    }
    const params = this.routeParams.get(this.selectedTab!);
    return { id: tabId, element: this.selectedTab, ...(params && { params }) };
  }

  private setActive(selectedTab: HTMLIonTabElement): Promise<void> {
    if (this.transitioning) {
      return Promise.reject('transitioning already happening');
    }

    this.transitioning = true;
    this.leavingTab = this.selectedTab;
    this.selectedTab = selectedTab;
    this.ionTabsWillChange.emit({ tab: selectedTab.tab });
    selectedTab.active = true;
    this.updateTabBar();
    return Promise.resolve();
  }

  private tabSwitch() {
    const selectedTab = this.selectedTab;
    const leavingTab = this.leavingTab;

    this.leavingTab = undefined;
    this.transitioning = false;
    if (!selectedTab) {
      return;
    }

    if (leavingTab !== selectedTab) {
      if (leavingTab) {
        leavingTab.active = false;
      }
      this.ionTabsDidChange.emit({ tab: selectedTab.tab });
    }
  }

  private shouldSwitch(selectedTab: HTMLIonTabElement | undefined): selectedTab is HTMLIonTabElement {
    const leavingTab = this.selectedTab;
    return selectedTab !== undefined && selectedTab !== leavingTab && !this.transitioning;
  }

  private get tabs() {
    return Array.from(this.el.querySelectorAll('ion-tab'));
  }

  private onTabClicked = (ev: CustomEvent<TabButtonClickEventDetail>) => {
    const { href, tab } = ev.detail;
    if (this.useRouter && href !== undefined) {
      const router = document.querySelector('ion-router');
      if (router) {
        router.push(href);
      }
    } else {
      this.select(tab);
    }
  };

  render() {
    return (
      <Host onIonTabButtonClick={this.onTabClicked}>
        <slot name="top"></slot>
        <div class="tabs-inner">
          <slot></slot>
        </div>
        <slot name="bottom"></slot>
      </Host>
    );
  }
}

const getTab = (tabs: HTMLIonTabElement[], tab: string | HTMLIonTabElement): HTMLIonTabElement | undefined => {
  const tabEl = typeof tab === 'string' ? tabs.find((t) => t.tab === tab) : tab;

  if (!tabEl) {
    printIonError(`[ion-tabs] - Tab with id: "${tab}" does not exist`);
  }
  return tabEl;
};
