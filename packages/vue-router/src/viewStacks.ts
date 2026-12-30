import { shallowRef } from "vue";
import type { RouteLocationMatched, Router } from "vue-router";

import type { RouteInfo, ViewItem, ViewStacks } from "./types";
import { generateId, isSameParam } from "./utils";

export const createViewStacks = (router: Router) => {
  const viewStacks: ViewStacks = {};

  /**
   * Returns the number of active stacks.
   * This is useful for determining if an app
   * is using linear navigation only or non-linear
   * navigation. Multiple stacks indiciate an app
   * is using non-linear navigation.
   */
  const size = () => Object.keys(viewStacks).length;

  const clear = (outletId: number) => {
    delete viewStacks[outletId];
  };

  const getViewStack = (outletId: number) => {
    return viewStacks[outletId];
  };

  const registerIonPage = (viewItem: ViewItem, ionPage: HTMLElement) => {
    viewItem.ionPageElement = ionPage;
    viewItem.ionRoute = true;

    /**
     * This is needed otherwise Vue Router
     * will not consider this component mounted
     * and will not run route guards that
     * are written in the component. Skip pages
     * remounted behind the current one by `router.go(2)`,
     * since they can share the current page's route record.
     */
    const instance = viewItem.vueComponentRef.value;
    const isCurrentView =
      findViewItemByPath(router.currentRoute.value.path, viewItem.outletId) ===
      viewItem;
    if (isCurrentView) {
      viewItem.matchedRoute.instances = {
        default: instance,
      };
    }

    /**
     * Run any callbacks passed to `next()` inside a
     * `beforeRouteEnter` guard now that the component
     * instance is available. Vue Router's official
     * `<router-view>` does this in a post-flush watcher;
     * because IonRouterOutlet manages rendering itself,
     * the wrapper must invoke them explicitly.
     */
    const enterCallbacks = viewItem.matchedRoute.enterCallbacks?.default;
    if (instance && enterCallbacks && enterCallbacks.length > 0) {
      /**
       * Clear before invoking so any synchronous navigation
       * triggered by a callback can push fresh callbacks onto
       * the array without being wiped by a post-iteration reset.
       */
      viewItem.matchedRoute.enterCallbacks.default = [];
      enterCallbacks.forEach((cb) => cb(instance));
    }
  };

  const findViewItemByRouteInfo = (routeInfo: RouteInfo, outletId?: number) => {
    return findViewItemByPath(routeInfo.pathname, outletId, false);
  };

  const findLeavingViewItemByRouteInfo = (
    routeInfo: RouteInfo,
    outletId?: number,
    mustBeIonRoute = true
  ) => {
    return findViewItemByPath(routeInfo.lastPathname, outletId, mustBeIonRoute);
  };

  const findViewItemByPathname = (pathname: string, outletId?: number) => {
    return findViewItemByPath(pathname, outletId, false);
  };

  const findViewItemInStack = (
    path: string,
    stack: ViewItem[]
  ): ViewItem | undefined => {
    return stack.find((viewItem: ViewItem) => {
      if (viewItem.pathname === path) {
        return viewItem;
      }

      return undefined;
    });
  };

  /**
   * Whether two paths matching the same route have the same
   * values for the parameters in that route's own path.
   */
  const hasSameOwnParams = (
    matchedRoute: RouteLocationMatched,
    pathA: string,
    pathB: string
  ) => {
    const paramsA = router.resolve(pathA).params;
    const paramsB = router.resolve(pathB).params;
    const ownParams = matchedRoute.path.match(/:\w+/g) ?? [];

    return ownParams.every((param) => {
      const name = param.slice(1);
      return isSameParam(paramsA[name], paramsB[name]);
    });
  };

  const findViewItemByPath = (
    path: string | undefined,
    outletId?: number,
    mustBeIonRoute = false
  ): ViewItem | undefined => {
    /**
     * An empty or missing pathname cannot identify a view item.
     */
    if (!path) {
      return undefined;
    }

    const matchView = (viewItem: ViewItem) => {
      if (mustBeIonRoute && !viewItem.ionRoute) {
        return false;
      }

      const resolvedPath = router.resolve(path);
      const findMatchedRoute = resolvedPath.matched.find(
        (matchedRoute: RouteLocationMatched) =>
          matchedRoute === viewItem.matchedRoute
      );

      if (findMatchedRoute) {
        /**
         * /page/1 and /page/2 should not match
         * to the same view item otherwise there will
         * be not page transition and we will need to
         * explicitly clear out parameters from page 1
         * so the page 2 params are properly passed
         * to the developer's app.
         *
         * Compare only the parameters in the route's own path, since
         * a page stays the same while its child routes change. So
         * /user/1/tab1 and /user/1/tab2 should match to the same
         * /user/:id view item.
         */
        const hasParameter = findMatchedRoute.path.includes(":");
        if (
          hasParameter &&
          path !== viewItem.pathname &&
          !hasSameOwnParams(findMatchedRoute, path, viewItem.pathname)
        ) {
          return false;
        }

        return viewItem;
      }

      return undefined;
    };

    if (outletId) {
      const stack = viewStacks[outletId];
      if (!stack) return undefined;

      const match = router
        ? stack.find(matchView)
        : findViewItemInStack(path, stack);
      if (match) return match;
    } else {
      for (const outletId in viewStacks) {
        const stack = viewStacks[outletId];
        const viewItem = findViewItemInStack(path, stack);
        if (viewItem) {
          return viewItem;
        }
      }
    }

    return undefined;
  };

  // TODO(FW-2969): type
  const createViewItem = (
    outletId: number,
    vueComponent: any,
    matchedRoute: RouteLocationMatched,
    routeInfo: RouteInfo,
    ionPage?: HTMLElement
  ): ViewItem => {
    return {
      id: generateId("viewItem"),
      pathname: routeInfo.pathname!,
      outletId,
      matchedRoute,
      ionPageElement: ionPage,
      vueComponent,
      vueComponentRef: shallowRef(),
      ionRoute: false,
      mount: false,
      exact: routeInfo.pathname === matchedRoute.path,
      params: routeInfo.params,
      vueComponentData: {},
    };
  };

  const add = (viewItem: ViewItem): void => {
    const { outletId } = viewItem;
    if (!viewStacks[outletId]) {
      viewStacks[outletId] = [viewItem];
    } else {
      viewStacks[outletId].push(viewItem);
    }
  };

  const remove = (viewItem: ViewItem, outletId?: number): void => {
    if (!outletId) {
      throw Error("outletId required");
    }

    const viewStack = viewStacks[outletId];
    if (viewStack) {
      viewStacks[outletId] = viewStack.filter(
        (item) => item.id !== viewItem.id
      );
    }
  };

  const getChildrenToRender = (outletId: number): ViewItem[] => {
    const viewStack = viewStacks[outletId];
    if (viewStack) {
      const components = viewStacks[outletId].filter((v) => v.mount);
      return components;
    }
    return [];
  };

  /**
   * When navigating backwards, we need to clean up and
   * leaving pages so that they are re-created if
   * we ever navigate back to them. This is especially
   * important when using router.go and stepping back
   * multiple pages at a time.
   */
  const unmountLeavingViews = (
    outletId: number,
    viewItem: ViewItem,
    delta = 1
  ) => {
    const viewStack = viewStacks[outletId];
    if (!viewStack) return;

    const startIndex = viewStack.findIndex((v) => v === viewItem);
    if (startIndex === -1) return;

    // delta from popstate reflects browser history depth, which can exceed
    // the outlet's view stack when tab switches build up history without
    // adding new view items. Clamp to the stack length so we never index
    // past the end of the array.
    const endIndex = Math.min(viewStack.length, startIndex - delta);

    for (let i = startIndex + 1; i < endIndex; i++) {
      const viewItem = viewStack[i];
      viewItem.mount = false;
      viewItem.ionPageElement = undefined;
      viewItem.ionRoute = false;
      /**
       * Drop the callback of a page unmounted before it rendered its
       * <ion-page>, or it unmounts the page again once
       * mountIntermediaryViews remounts it and it renders.
       */
      viewItem.registerCallback = undefined;
    }
  };

  /**
   * When navigating forward it is possible for
   * developers to step forward over multiple views.
   * The intermediary views need to be remounted so that
   * swipe to go back works properly.
   * We need to account for the delta value here too because
   * we do not want to remount an unrelated view.
   * Example:
   * /home --> /page2 --> router.back() --> /page3
   * Going to /page3 would remount /page2 since we do
   * not prune /page2 from the stack. However, /page2
   * needs to remain in the stack.
   * Example:
   * /home --> /page2 --> /page3 --> router.go(-2) --> router.go(2)
   * We would end up on /page3, but users need to be able to swipe
   * to go back to /page2 and /home, so we need both pages mounted
   * in the DOM.
   */
  const mountIntermediaryViews = (
    outletId: number,
    viewItem: ViewItem,
    delta = 1
  ) => {
    const viewStack = viewStacks[outletId];
    if (!viewStack) return;

    const startIndex = viewStack.findIndex((v) => v === viewItem);
    if (startIndex === -1) return;

    const endIndex = Math.min(viewStack.length, startIndex + delta);

    for (let i = startIndex + 1; i < endIndex; i++) {
      viewStack[i].mount = true;
    }
  };

  return {
    unmountLeavingViews,
    mountIntermediaryViews,
    clear,
    findViewItemByRouteInfo,
    findLeavingViewItemByRouteInfo,
    findViewItemByPathname,
    createViewItem,
    getChildrenToRender,
    add,
    remove,
    registerIonPage,
    getViewStack,
    size,
  };
};
