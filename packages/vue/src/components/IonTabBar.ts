import { defineCustomElement } from "@ionic/core/components/ion-tab-bar.js";
import type { VNode, Ref } from "vue";
import { h, defineComponent, inject } from "vue";

// TODO(FW-2969): types

interface TabState {
  activeTab?: string;
  tabs: { [k: string]: Tab };
  hasRouterOutlet?: boolean;
}

interface Tab {
  /**
   * Both are undefined for a tab button rendered without an `href`, which
   * is valid when tabs are used without a router outlet.
   */
  originalHref?: string;
  currentHref?: string;
  ref: VNode;
}

/**
 * `tab` is undefined when the matched tab button carries no tab of its own.
 */
export type TabChangeHandler = (tab: string | undefined) => void;

/** Shared with IonTabs, which provides it. */
export interface TabBarData {
  hasRouterOutlet: boolean;
  _tabsWillChange: TabChangeHandler;
  _tabsDidChange: TabChangeHandler;
}

const isTabButton = (child: any) => child.type?.name === "IonTabButton";

/**
 * Checks if pathname matches the tab's href using path segment matching.
 * Avoids false matches like /home2 matching /home by requiring exact match
 * or a path segment boundary (/).
 */
const matchesTab = (pathname: string, href: string | undefined): boolean => {
  if (href === undefined) {
    return false;
  }

  /**
   * Compare pathnames only; an href like "/tabs/home?foo=bar#section" must
   * still match a pathname of "/tabs/home". Strip the fragment first so a
   * "#frag" containing "?" cannot leak into the pathname.
   */
  const hrefPathname = href.split("#")[0].split("?")[0];
  const normalizedHref =
    hrefPathname.endsWith("/") && hrefPathname !== "/"
      ? hrefPathname.slice(0, -1)
      : hrefPathname;
  return (
    pathname === normalizedHref || pathname.startsWith(normalizedHref + "/")
  );
};

const getTabs = (nodes: VNode[]) => {
  let tabs: VNode[] = [];
  nodes.forEach((node: VNode) => {
    if (isTabButton(node)) {
      tabs.push(node);
    } else if (Array.isArray(node.children) && node.children.length > 1) {
      const childTabs = getTabs(node.children as VNode[]);
      tabs = [...tabs, ...childTabs];
    }
  });

  return tabs;
};

export const IonTabBar = defineComponent({
  name: "IonTabBar",
  data() {
    return {
      tabState: {
        activeTab: undefined as string | undefined,
        tabs: {} as { [k: string]: Tab },
        /**
         * Passing this prop to each tab button
         * lets it be aware of the presence of
         * the router outlet.
         */
        hasRouterOutlet: false,
      },
      tabVnodes: [] as VNode[],
      /**
       * No-ops until `mounted` swaps in IonTabs' emitters, if IonTabs is
       * present.
       */
      _tabsWillChange: (() => {}) as TabChangeHandler,
      _tabsDidChange: (() => {}) as TabChangeHandler,
    };
  },
  updated() {
    this.setupTabState(this.ionRouter);
  },
  methods: {
    setupTabState(ionRouter: any) {
      const hasRouterOutlet = this.$data.tabState.hasRouterOutlet;
      /**
       * For each tab, we need to keep track of its
       * base href as well as any child page that
       * is active in its stack so that when we go back
       * to a tab from another tab, we can correctly
       * show any child pages if necessary.
       */
      const tabState: TabState = this.$data.tabState;
      const tabs = (this.$data.tabVnodes = getTabs(
        (this.$.subTree.children || []) as VNode[]
      ));
      const nextTabs: { [k: string]: Tab } = {};
      tabs.forEach((child) => {
        /**
         * `tab` may be undefined. `String()` keeps the key identical to the
         * one IonTabButton looks up.
         */
        const childProps = child.props ?? {};
        const tabKey = String(childProps.tab);
        const existingTab = tabState.tabs[tabKey];
        nextTabs[tabKey] =
          existingTab && existingTab.originalHref === childProps.href
            ? {
                ...existingTab,
                ref: child,
              }
            : {
                originalHref: childProps.href,
                currentHref: childProps.href,
                ref: child,
              };

        if (!child.component) {
          return;
        }

        /**
         * Passing this prop to each tab button
         * lets it be aware of the state that
         * ion-tab-bar is managing for it.
         */
        child.component.props._getTabState = () => tabState;

        /**
         * If the router outlet is not defined, then the tabs are being used
         * as a basic tab navigation without the router. History changes do
         * not happen in this case, so the selected tab is updated through
         * the tab buttons instead of the `checkActiveTab` method.
         */
        if (!hasRouterOutlet) {
          child.component.props._onClick = (
            event: CustomEvent<{
              href: string;
              selected: boolean;
              tab: string;
            }>
          ) => {
            this.handleIonTabButtonClick(event);
          };
        }
      });

      tabState.tabs = nextTabs;

      this.checkActiveTab(ionRouter);
    },
    /**
     * This method is called upon setup and when the
     * history changes. It checks the current route
     * and updates the active tab accordingly.
     *
     * History changes only occur when the router
     * outlet is present.
     *
     * @param ionRouter
     */
    checkActiveTab(ionRouter: any) {
      const hasRouterOutlet = this.$data.tabState.hasRouterOutlet;
      const currentRoute = ionRouter?.getCurrentRouteInfo();
      const childNodes = this.$data.tabVnodes;
      const { tabs, activeTab: prevActiveTab } = this.$data.tabState;
      const tabKeys = Object.keys(tabs);
      let activeTab = tabKeys.find((key) => {
        const href = tabs[key].originalHref;
        return (
          currentRoute?.pathname && matchesTab(currentRoute.pathname, href)
        );
      });

      /**
       * Tabs is being used as a basic tab navigation,
       * so we need to set the first tab as active since
       * `checkActiveTab` will not be called after setup.
       */
      if (!activeTab && !hasRouterOutlet) {
        activeTab = tabKeys[0];
      }

      /**
       * For each tab, check to see if the
       * base href has changed. If so, update
       * it in the tabs state.
       */
      childNodes.forEach((child: VNode) => {
        const childProps = child.props ?? {};
        const tab = tabs[String(childProps.tab)];
        if (!tab || tab.originalHref !== childProps.href) {
          tabs[String(childProps.tab)] = {
            originalHref: childProps.href,
            currentHref: childProps.href,
            ref: child,
          };
        }
      });

      if (activeTab && currentRoute?.pathname) {
        const prevHref = prevActiveTab
          ? this.$data.tabState.tabs[prevActiveTab]?.currentHref
          : undefined;
        /**
         * If the tabs change or the url changes,
         * update the currentHref for the active tab.
         * Ex: url changes from /tabs/tab1 to /tabs/tab1/child.
         * If we went to tab2 then back to tab1, we should
         * land on /tabs/tab1/child instead of /tabs/tab1.
         *
         * Also runs on initial setup so a deep-loaded tab child
         * records its real pathname instead of `originalHref`.
         */
        if (activeTab !== prevActiveTab || prevHref !== currentRoute.pathname) {
          /**
           * By default the search is `undefined` in Ionic Vue,
           * but Vue Router can set the search to the empty string.
           * We check for truthy here because empty string is falsy
           * and currentRoute.search cannot ever be a boolean.
           */
          const search = currentRoute.search ? `?${currentRoute.search}` : "";
          tabs[activeTab] = {
            ...tabs[activeTab],
            currentHref: currentRoute.pathname + search,
          };
        }

        /**
         * If navigating back and the tabs change,
         * set the previous tab back to its original href.
         */
        if (
          prevActiveTab &&
          tabs[prevActiveTab] &&
          currentRoute.routerAction === "pop" &&
          activeTab !== prevActiveTab
        ) {
          tabs[prevActiveTab] = {
            ...tabs[prevActiveTab],
            currentHref: tabs[prevActiveTab].originalHref,
          };
        }
      }

      this.tabSwitch(activeTab, ionRouter);
    },
    handleIonTabButtonClick(
      event: CustomEvent<{
        href: string;
        selected: boolean;
        tab: string;
      }>
    ) {
      const activeTab = event.detail.tab;

      this.tabSwitch(activeTab);
    },
    tabSwitch(activeTab: string | undefined, ionRouter?: any) {
      const hasRouterOutlet = this.$data.tabState.hasRouterOutlet;
      const childNodes = this.$data.tabVnodes;
      const { activeTab: prevActiveTab } = this.$data.tabState;
      const tabState = this.$data.tabState;
      const activeChild = childNodes.find(
        (child: VNode) => isTabButton(child) && child.props?.tab === activeTab
      );
      const tabBar = this.$refs.ionTabBar as HTMLIonTabBarElement | undefined;
      /**
       * Without a router outlet, `IonTabs` forwards the tab change
       * events from core `ion-tabs`, which emits them once the tab
       * has switched.
       */
      const shouldEmitTabChange =
        hasRouterOutlet && activeTab !== prevActiveTab;
      if (tabBar) {
        if (activeChild) {
          shouldEmitTabChange && this.$data._tabsWillChange(activeTab);

          if (hasRouterOutlet && ionRouter !== null) {
            ionRouter.handleSetCurrentTab(activeTab);
          }

          tabBar.selectedTab = tabState.activeTab = activeTab;

          shouldEmitTabChange && this.$data._tabsDidChange(activeTab);
        } else {
          /**
           * When going to a tab that does
           * not have an associated ion-tab-button
           * we need to remove the selected state from
           * the old tab.
           */
          tabBar.selectedTab = tabState.activeTab = "";
        }
      }
    },
  },
  mounted() {
    /**
     * Tab bar can be used as a standalone component,
     * so it cannot be modified directly through
     * IonTabs. Instead, data will be passed through
     * the provide/inject.
     */
    if (this.tabBarData) {
      this.$data.tabState.hasRouterOutlet = this.tabBarData.hasRouterOutlet;
      this.$data._tabsWillChange = this.tabBarData._tabsWillChange;
      this.$data._tabsDidChange = this.tabBarData._tabsDidChange;
    }

    this.setupTabState(this.ionRouter);

    this.ionRouter?.registerHistoryChangeListener(() =>
      this.checkActiveTab(this.ionRouter)
    );
  },
  render() {
    return h(
      "ion-tab-bar",
      { ref: "ionTabBar" },
      this.$slots.default && this.$slots.default()
    );
  },
  setup() {
    defineCustomElement();

    const ionRouter: any = inject("navManager", null);
    const tabBarData = inject<Ref<TabBarData> | null>("tabBarData", null);

    return {
      ionRouter,
      tabBarData,
    };
  },
});
