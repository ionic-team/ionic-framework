import type { AnimationBuilder } from "@ionic/core/components";
import {
  LIFECYCLE_DID_ENTER,
  LIFECYCLE_DID_LEAVE,
  LIFECYCLE_WILL_ENTER,
  LIFECYCLE_WILL_LEAVE,
} from "@ionic/core/components";
import { defineCustomElement } from "@ionic/core/components/ion-router-outlet.js";
import {
  h,
  defineComponent,
  ref,
  computed,
  inject,
  provide,
  watch,
  shallowRef,
  onMounted,
  onUnmounted,
} from "vue";
import type { InjectionKey, Ref } from "vue";
import { matchedRouteKey, routeLocationKey, useRoute } from "vue-router";

import { fireLifecycle, generateId } from "../utils";

// TODO(FW-2969): types

const isViewVisible = (enteringEl: HTMLElement) => {
  return (
    !enteringEl.classList.contains("ion-page-hidden") &&
    !enteringEl.classList.contains("ion-page-invisible")
  );
};

/**
 * Set the class and aria-hidden together so screen readers skip
 * hidden pages too.
 */
const hidePage = (ionPageEl: HTMLElement) => {
  ionPageEl.classList.add("ion-page-hidden");
  ionPageEl.setAttribute("aria-hidden", "true");
};

const showPage = (ionPageEl: HTMLElement) => {
  ionPageEl.classList.remove("ion-page-invisible", "ion-page-hidden");
  ionPageEl.removeAttribute("aria-hidden");
};

const viewDepthKey: InjectionKey<0> = Symbol(0);
export const IonRouterOutlet = /*@__PURE__*/ defineComponent({
  name: "IonRouterOutlet",
  props: {
    swipeGesture: {
      type: Boolean,
      default: undefined,
    },
  },
  setup() {
    defineCustomElement();

    const injectedRoute = inject(routeLocationKey)!;
    const route = useRoute();
    const depth = inject(viewDepthKey, 0);
    const matchedRouteRef: any = computed(() => route.matched[depth]);
    let previousMatchedRouteRef: Ref | undefined;
    let previousMatchedPath: string | undefined;

    provide(viewDepthKey, (depth + 1) as 0);
    provide(matchedRouteKey, matchedRouteRef);

    const ionRouterOutlet = ref();
    const id = generateId("ion-router-outlet");

    const ionRouter: any = inject("navManager");
    const viewStacks: any = inject("viewStacks");

    // TODO(FW-2969): type
    const components = shallowRef<any[]>([]);

    let skipTransition = false;

    /**
     * The view that was given leave hooks when the page hosting
     * this outlet left. It's still visible in this outlet, so
     * coming back to a different view would otherwise fire its
     * leave hooks a second time.
     */
    let leftWithParent: any;

    /**
     * The view this outlet last transitioned in. It's the page to leave
     * even while its own transition hasn't started and it's invisible.
     */
    let lastEnteredViewItem: any;

    // The base url for this router outlet
    let parentOutletPath: string;

    /**
     * Note: Do not listen for matchedRouteRef by itself here
     * as the callback will not fire for parameterized routes (i.e. /page/:id).
     * So going from /page/1 to /page/2 would not fire this callback if we
     * only listened for changes to matchedRouteRef.
     */
    watch(
      () => [route, matchedRouteRef.value],
      ([currentRoute, currentMatchedRouteRef]) => {
        /**
         * This callback checks whether or not a router outlet
         * needs to respond to a change in the matched route.
         * It handles a few cases:
         * 1. The matched route is undefined. This means that
         * the matched route is not applicable to this outlet.
         * For example, a /settings route is not applicable
         * to a /tabs/... route.
         *
         * Note: When going back to a tabs outlet from a non-tabs outlet,
         * the tabs outlet should NOT attempt a page transition from the
         * previous tab to the active tab. To do this we compare the current
         * route with the previous route. Unfortunately, we cannot rely on the
         * previous value provided by Vue in the watch callback. This is because
         * when coming back to the tabs context, the previous matched route will
         * be undefined (because nothing in the tabs context matches /settings)
         * but the current matched route will be defined and so a transition
         * will always occur.
         *
         * 2. The matched route is defined and is different than
         * the previously matched route. This is the most
         * common case such as when you go from /page1 to /page2.
         *
         * 3. The matched route is the same but the parameters are different.
         * This is a special case for parameterized routes (i.e. /page/:id).
         * When going from /page/1 to /page/2, the matched route object will
         * be the same, but we still need to perform a page transition. To do this
         * we check if the parameters are different (i.e. 1 vs 2). To avoid enumerating
         * all of the keys in the params object, we check the url path to
         * see if they are different after ensuring we are in a parameterized route.
         */
        if (currentMatchedRouteRef !== undefined) {
          const matchedDifferentRoutes =
            currentMatchedRouteRef !== previousMatchedRouteRef;
          const matchedDifferentParameterRoutes =
            currentRoute.matched[currentRoute.matched.length - 1] ===
              currentMatchedRouteRef &&
            currentRoute.path !== previousMatchedPath;

          if (matchedDifferentRoutes || matchedDifferentParameterRoutes) {
            setupViewItem(matchedRouteRef);
          }
        }

        previousMatchedRouteRef = currentMatchedRouteRef;
        previousMatchedPath = currentRoute.path;
      },
      /**
       * Future versions of Vue may default watching nested
       * reactive objects to "deep: false".
       * We explicitly set this watcher to "deep: true" to
       * account for that.
       * https://github.com/vuejs/core/issues/9965#issuecomment-1875067499
       */
      { deep: true }
    );

    const canStart = () => {
      const stack = viewStacks.getViewStack(id);
      if (!stack || stack.length <= 1) return false;

      /**
       * We only want to outlet of the entering view
       * to respond to this gesture, so check
       * to make sure the view is in the outlet we want.
       */
      const routeInfo = ionRouter.getLeavingRouteInfo();
      const enteringViewItem = viewStacks.findViewItemByRouteInfo(
        { pathname: routeInfo.pushedByRoute || "" },
        id
      );

      return !!enteringViewItem?.ionPageElement;
    };
    const onStart = async () => {
      const routeInfo = ionRouter.getLeavingRouteInfo();
      const { routerAnimation } = routeInfo;
      const enteringViewItem = viewStacks.findViewItemByRouteInfo(
        { pathname: routeInfo.pushedByRoute || "" },
        id
      );
      const leavingViewItem = viewStacks.findViewItemByRouteInfo(routeInfo, id);

      if (leavingViewItem) {
        let animationBuilder = routerAnimation;
        const enteringEl = enteringViewItem.ionPageElement;
        const leavingEl = leavingViewItem.ionPageElement;

        /**
         * If we are going back from a page that
         * was presented using a custom animation
         * we should default to using that
         * unless the developer explicitly
         * provided another animation.
         */
        const customAnimation = enteringViewItem.routerAnimation;
        if (animationBuilder === undefined && customAnimation !== undefined) {
          animationBuilder = customAnimation;
        }

        leavingViewItem.routerAnimation = animationBuilder;

        await transition(
          enteringEl,
          leavingEl,
          "back",
          ionRouter.canGoBack(2),
          true,
          animationBuilder
        );
      }

      return Promise.resolve();
    };

    const onEnd = (shouldContinue: boolean) => {
      if (shouldContinue) {
        skipTransition = true;

        /**
         * Use the same logic as clicking
         * ion-back-button to determine where
         * to go back to.
         */
        ionRouter.handleNavigateBack();
      } else {
        /**
         * In the event that the swipe
         * gesture was aborted, we should
         * re-hide the page that was going to enter.
         */
        const routeInfo = ionRouter.getCurrentRouteInfo();
        const enteringViewItem = viewStacks.findViewItemByRouteInfo(
          { pathname: routeInfo.pushedByRoute || "" },
          id
        );
        /**
         * Navigation can change while the cancelled animation finishes,
         * leaving no previous view or mounted page in this outlet.
         */
        const enteringEl = enteringViewItem?.ionPageElement;
        if (!enteringEl) {
          return;
        }
        enteringEl.setAttribute("aria-hidden", "true");
        enteringEl.classList.add("ion-page-hidden");
      }
    };

    watch(ionRouterOutlet, () => {
      ionRouterOutlet.value.swipeHandler = {
        canStart,
        onStart,
        onEnd,
      };
    });

    const transition = async (
      enteringEl: HTMLElement,
      leavingEl: HTMLElement,
      direction: any,
      showGoBack: boolean,
      progressAnimation: boolean,
      animationBuilder?: AnimationBuilder
    ) => {
      if (skipTransition) {
        skipTransition = false;
        return Promise.resolve(false);
      }

      if (enteringEl === leavingEl) {
        return Promise.resolve(false);
      }

      enteringEl.classList.add("ion-page-invisible");

      const hasRootDirection =
        direction === undefined || direction === "root" || direction === "none";
      const result = await ionRouterOutlet.value.commit(enteringEl, leavingEl, {
        /**
         * replace operations result in a direction of none.
         * These typically do not have need animations, so we set
         * the duration to 0. However, if a developer explicitly
         * passes an animationBuilder, we should assume that
         * they want an animation to be played even
         * though it is a replace operation.
         */
        duration:
          hasRootDirection && animationBuilder === undefined ? 0 : undefined,
        direction,
        showGoBack,
        progressAnimation,
        animationBuilder,
      });

      return result;
    };

    const canGoBackTo = (viewItem: any) => {
      const routeInfos = [
        ...ionRouter.getPreviousRouteInfos(),
        ionRouter.getCurrentRouteInfo(),
      ];
      return routeInfos.some((routeInfo: any, i: number) => {
        const nextRouteInfo = routeInfos[i + 1];
        /**
         * A push with a back direction unmounts the page it left,
         * so that history entry doesn't keep its page around.
         */
        const leftByBackPush =
          nextRouteInfo?.routerAction === "push" &&
          nextRouteInfo.routerDirection === "back";
        return (
          nextRouteInfo !== undefined &&
          !leftByBackPush &&
          viewStacks.findViewItemByPathname(routeInfo.pathname, id) === viewItem
        );
      });
    };

    const handlePageTransition = async () => {
      const routeInfo = ionRouter.getCurrentRouteInfo();
      const {
        routerDirection,
        routerAction,
        routerAnimation,
        prevRouteLastPathname,
        delta,
      } = routeInfo;

      const enteringViewItem = viewStacks.findViewItemByRouteInfo(
        routeInfo,
        id
      );
      let leavingViewItem = viewStacks.findLeavingViewItemByRouteInfo(
        routeInfo,
        id
      );
      const enteringEl = enteringViewItem.ionPageElement;

      /**
       * Views of a parameterized route (e.g. /page/:id) share a
       * route record, so point it at the entering view or its
       * in-component guards won't run.
       */
      const enteringInstance = enteringViewItem.vueComponentRef.value;
      if (enteringInstance) {
        enteringViewItem.matchedRoute.instances.default = enteringInstance;
      }

      /**
       * A page with child routes can render its <ion-page> after
       * the child route changed. It still needs to transition in.
       */
      if (
        enteringViewItem === leavingViewItem &&
        enteringViewItem === lastEnteredViewItem
      ) {
        return;
      }

      if (!leavingViewItem && prevRouteLastPathname) {
        leavingViewItem = viewStacks.findViewItemByPathname(
          prevRouteLastPathname,
          id
        );
      }

      /**
       * The lookups above can miss the page on screen, such as when
       * the route being left never showed its <ion-page> or is in
       * another outlet, or they find a page that's already hidden, as
       * router.go() into tabs can. Hide the page on screen instead, and
       * keep it mounted when going back reaches it. Check ion-page-hidden
       * rather than visibility, since a page still transitioning in is
       * the one to leave.
       */
      const isOffScreen = (viewItem: any) =>
        !viewItem?.ionPageElement ||
        viewItem.ionPageElement.classList.contains("ion-page-hidden");
      const lastViewItem = viewStacks.findViewItemByPathname(
        routeInfo.lastPathname,
        id
      );
      let leavingPickedOnScreen = false;
      let leavingOnlyOnScreen = false;
      if (
        (lastViewItem && isOffScreen(lastViewItem)) ||
        isOffScreen(leavingViewItem) ||
        leavingViewItem === enteringViewItem
      ) {
        const viewStack = viewStacks.getViewStack(id) ?? [];
        const lastEnteredEl = lastEnteredViewItem?.ionPageElement;
        const visibleViewItem =
          lastEnteredViewItem !== enteringViewItem &&
          lastEnteredEl &&
          !lastEnteredEl.classList.contains("ion-page-hidden")
            ? lastEnteredViewItem
            : viewStack.find(
                (viewItem: any) =>
                  viewItem !== enteringViewItem &&
                  viewItem.ionPageElement &&
                  isViewVisible(viewItem.ionPageElement)
              );
        if (visibleViewItem) {
          leavingViewItem = visibleViewItem;
          leavingPickedOnScreen = true;
          leavingOnlyOnScreen = canGoBackTo(visibleViewItem);
        }
      }

      lastEnteredViewItem = enteringViewItem;

      const leavingViewAlreadyLeft =
        leavingViewItem !== undefined && leavingViewItem === leftWithParent;
      leftWithParent = undefined;

      /**
       * If the entering view is already
       * visible, then no transition is needed.
       * This is most common when navigating
       * from a tabs page to a non-tabs page
       * and then back to the tabs page.
       * Even when the tabs context navigated away,
       * the inner tabs page was still active.
       * This also avoids an issue where
       * the previous tabs page is incorrectly
       * unmounted since it would automatically
       * unmount the previous view.
       *
       * This should also only apply to entering and
       * leaving items in the same router outlet (i.e.
       * Tab1 and Tab2), otherwise this will
       * return early for swipe to go back when
       * going from a non-tabs page to a tabs page.
       */
      if (
        isViewVisible(enteringEl) &&
        leavingViewItem?.ionPageElement !== undefined &&
        !isViewVisible(leavingViewItem.ionPageElement)
      ) {
        return;
      }

      fireLifecycle(
        enteringViewItem.vueComponent,
        enteringViewItem.vueComponentRef,
        LIFECYCLE_WILL_ENTER
      );

      if (
        leavingViewItem?.ionPageElement &&
        enteringViewItem !== leavingViewItem
      ) {
        let animationBuilder = routerAnimation;
        const leavingEl = leavingViewItem.ionPageElement;

        if (!leavingViewAlreadyLeft) {
          fireLifecycle(
            leavingViewItem.vueComponent,
            leavingViewItem.vueComponentRef,
            LIFECYCLE_WILL_LEAVE
          );
        }

        /**
         * If we are going back from a page that
         * was presented using a custom animation
         * we should default to using that
         * unless the developer explicitly
         * provided another animation.
         */
        const customAnimation = enteringViewItem.routerAnimation;
        if (
          animationBuilder === undefined &&
          routerDirection === "back" &&
          customAnimation !== undefined
        ) {
          animationBuilder = customAnimation;
        }

        leavingViewItem.routerAnimation = animationBuilder;

        await transition(
          enteringEl,
          leavingEl,
          routerDirection,
          !!routeInfo.pushedByRoute,
          false,
          animationBuilder
        );

        /**
         * The user can return to the leaving page before it finishes
         * leaving. The newer transition shows it, so don't hide or
         * unmount it here.
         */
        const isReentering = leavingViewItem === lastEnteredViewItem;
        if (!isReentering) {
          hidePage(leavingEl);
        }

        const usingLinearNavigation = viewStacks.size() === 1;

        if (!leavingOnlyOnScreen && !isReentering) {
          if (routerAction === "replace") {
            leavingViewItem.mount = false;
            leavingViewItem.ionPageElement = undefined;
            leavingViewItem.ionRoute = false;
          } else if (
            !(routerAction === "push" && routerDirection === "forward") ||
            /**
             * Remove a page picked from the screen that going back
             * can't reach, even on a forward push.
             */
            leavingPickedOnScreen
          ) {
            const shouldLeavingViewBeRemoved =
              routerDirection !== "none" &&
              leavingViewItem &&
              enteringViewItem !== leavingViewItem;
            if (shouldLeavingViewBeRemoved) {
              leavingViewItem.mount = false;
              leavingViewItem.ionPageElement = undefined;
              leavingViewItem.ionRoute = false;

              /**
               * router.go() expects navigation to be
               * linear. If an app is using multiple stacks then
               * it is not using linear navigation. As a result, router.go()
               * will not give the results that developers are expecting.
               */
              if (usingLinearNavigation) {
                viewStacks.unmountLeavingViews(id, enteringViewItem, delta);
              }
            }
          } else if (usingLinearNavigation) {
            viewStacks.mountIntermediaryViews(id, leavingViewItem, delta);
          }
        }

        if (!leavingViewAlreadyLeft) {
          fireLifecycle(
            leavingViewItem.vueComponent,
            leavingViewItem.vueComponentRef,
            LIFECYCLE_DID_LEAVE
          );
        }
      } else {
        /**
         * If there is no leaving element, just show
         * the entering element. Wrap it in an raf
         * in case ion-content's fullscreen callback
         * is running. Otherwise we'd have a flicker.
         * Unhide it too, since a page that rendered late
         * can be hidden while it waits in history.
         */
        requestAnimationFrame(() => showPage(enteringEl));
      }

      fireLifecycle(
        enteringViewItem.vueComponent,
        enteringViewItem.vueComponentRef,
        LIFECYCLE_DID_ENTER
      );

      components.value = viewStacks.getChildrenToRender(id);
    };

    const setupViewItem = (matchedRouteRef: any) => {
      const firstMatchedRoute = route.matched[0];
      if (!parentOutletPath) {
        parentOutletPath = firstMatchedRoute.path;
      }

      /**
       * If no matched route, do not do anything in this outlet.
       * If there is a match, but it the first matched path
       * is not the root path for this outlet, then this view
       * change needs to be rendered in a different outlet.
       * We also add an exception for when the matchedRouteRef is
       * equal to the first matched route (i.e. the base router outlet).
       * This logic is mainly to help nested outlets/multi-tab
       * setups work better.
       */
      if (
        !matchedRouteRef.value ||
        (matchedRouteRef.value !== firstMatchedRoute &&
          firstMatchedRoute.path !== parentOutletPath)
      ) {
        return;
      }

      const currentRoute = ionRouter.getCurrentRouteInfo();
      let enteringViewItem = viewStacks.findViewItemByRouteInfo(
        currentRoute,
        id
      );

      if (!enteringViewItem) {
        enteringViewItem = viewStacks.createViewItem(
          id,
          matchedRouteRef.value.components.default,
          matchedRouteRef.value,
          currentRoute
        );
        viewStacks.add(enteringViewItem);
      }

      /**
       * A page that hasn't rendered its <ion-page> yet, including one
       * router.go() remounted, transitions once it does.
       */
      if (!enteringViewItem.ionPageElement) {
        enteringViewItem.mount = true;
        enteringViewItem.registerCallback = () => {
          enteringViewItem.registerCallback = undefined;

          /**
           * If the route moved on before this page rendered its
           * <ion-page>, the current route's view runs the transition.
           * Hide this page so it isn't picked as that transition's
           * leaving view, and unmount it unless going back reaches it.
           */
          const currentViewItem = viewStacks.findViewItemByRouteInfo(
            ionRouter.getCurrentRouteInfo(),
            id
          );
          if (currentViewItem !== enteringViewItem) {
            if (canGoBackTo(enteringViewItem)) {
              hidePage(enteringViewItem.ionPageElement);
            } else {
              enteringViewItem.mount = false;
              enteringViewItem.ionPageElement = undefined;
              enteringViewItem.ionRoute = false;
              components.value = viewStacks.getChildrenToRender(id);
            }
            return;
          }

          handlePageTransition();
        };
      } else {
        handlePageTransition();
      }

      components.value = viewStacks.getChildrenToRender(id);
    };

    if (matchedRouteRef.value) {
      setupViewItem(matchedRouteRef);
    }

    /**
     * Remove stack data for this outlet
     * when outlet is destroyed otherwise
     * we will see cached view data.
     */
    onUnmounted(() => viewStacks.clear(id));

    /**
     * The view picked on the parent's `ionViewWillLeave`, so the parent's
     * `ionViewDidLeave` fires on the same one.
     */
    let leavingWithParent: any;

    /**
     * Core dispatches lifecycle events with `bubbles: false` on the page
     * the parent outlet is transitioning. When that page hosts this outlet
     * (such as a page containing `ion-tabs`), the page visible in this
     * outlet never gets leave hooks, so fire them in step with the parent
     * page. The events are also dispatched on the page so an outlet
     * nested inside it forwards them in turn.
     */
    const forwardParentLeave = (ev: Event) => {
      if (ev.type === LIFECYCLE_WILL_LEAVE) {
        const activeViewItem = viewStacks
          .getViewStack(id)
          ?.find(
            (viewItem: any) =>
              viewItem.ionPageElement && isViewVisible(viewItem.ionPageElement)
          );
        leavingWithParent =
          activeViewItem !== leftWithParent ? activeViewItem : undefined;
      }

      const viewItem = leavingWithParent;
      if (!viewItem) {
        return;
      }

      const lifecycle = ev.type as
        | typeof LIFECYCLE_WILL_LEAVE
        | typeof LIFECYCLE_DID_LEAVE;
      fireLifecycle(viewItem.vueComponent, viewItem.vueComponentRef, lifecycle);
      viewItem.ionPageElement.dispatchEvent(
        new CustomEvent(lifecycle, { bubbles: false, cancelable: false })
      );

      if (lifecycle === LIFECYCLE_DID_LEAVE) {
        leftWithParent = viewItem;
        leavingWithParent = undefined;
      }
    };

    /**
     * The page in the parent outlet that contains this outlet, if any.
     */
    const getParentPageElement = (): HTMLElement | undefined => {
      let el: HTMLElement = ionRouterOutlet.value;
      while (
        el.parentElement &&
        el.parentElement.tagName !== "ION-ROUTER-OUTLET"
      ) {
        el = el.parentElement;
      }
      return el.parentElement ? el : undefined;
    };

    let unbindParentLifecycle: (() => void) | undefined;

    onMounted(() => {
      const parentPageEl = getParentPageElement();
      if (!parentPageEl) {
        return;
      }

      const events = [LIFECYCLE_WILL_LEAVE, LIFECYCLE_DID_LEAVE];
      events.forEach((eventName) =>
        parentPageEl.addEventListener(eventName, forwardParentLeave)
      );
      unbindParentLifecycle = () =>
        events.forEach((eventName) =>
          parentPageEl.removeEventListener(eventName, forwardParentLeave)
        );
    });

    onUnmounted(() => unbindParentLifecycle?.());

    const registerIonPage = (viewItem: any, ionPageEl: HTMLElement) => {
      const oldIonPageEl = viewItem.ionPageElement;

      viewStacks.registerIonPage(viewItem, ionPageEl);

      /**
       * If there is a registerCallback,
       * then this component is being registered
       * as a result of a navigation change.
       */
      if (viewItem.registerCallback) {
        /**
         * Page should be hidden initially
         * to avoid flickering.
         */
        ionPageEl.classList.add("ion-page-invisible");
        viewItem.registerCallback();

        /**
         * If there is no registerCallback, then
         * this component is likely being re-registered
         * as a result of a hot module replacement.
         * We need to see if the oldIonPageEl has
         * .ion-page-invisible. If it does not then we
         * need to remove it from the new ionPageEl otherwise
         * the page will be hidden when it is replaced.
         */
      } else if (
        oldIonPageEl &&
        !oldIonPageEl.classList.contains("ion-page-invisible")
      ) {
        ionPageEl.classList.remove("ion-page-invisible");
      } else if (
        !oldIonPageEl &&
        viewStacks.findViewItemByRouteInfo(
          ionRouter.getCurrentRouteInfo(),
          id
        ) !== viewItem
      ) {
        /**
         * A page router.go() remounted behind the current one
         * renders without a transition, so hide it.
         */
        hidePage(ionPageEl);
      }
    };
    return {
      id,
      components,
      injectedRoute,
      ionRouterOutlet,
      registerIonPage,
    };
  },
  render() {
    const { components, registerIonPage, injectedRoute } = this;

    /**
     * Forward props selectively to avoid setting undefined values
     * that would override the web component's config-based defaults.
     */
    const routerOutletProps: Record<string, any> = { ref: "ionRouterOutlet" };
    if (this.$props.swipeGesture !== undefined) {
      routerOutletProps.swipeGesture = this.$props.swipeGesture;
    }

    return h(
      "ion-router-outlet",
      routerOutletProps,
      components &&
        components.map((c: any) => {
          let props = {
            ref: (instance: any) => {
              /**
               * Clear the route record on unmount like RouterView
               * does, otherwise it keeps the page's DOM alive. Only
               * read the ref here since reading it while mounting
               * re-renders the outlet.
               */
              if (instance === null) {
                const { instances } = c.matchedRoute;
                const previousInstance = c.vueComponentRef.value;
                if (
                  previousInstance &&
                  instances.default === previousInstance
                ) {
                  instances.default = null;
                }
              }
              c.vueComponentRef.value = instance;
            },
            key: c.pathname,
            registerIonPage: (ionPageEl: HTMLElement) =>
              registerIonPage(c, ionPageEl),
          };

          /**
           * IonRouterOutlet does not support named outlets.
           */
          const routePropsOption = c.matchedRoute?.props?.default;

          /**
           * Since IonRouterOutlet renders multiple components,
           * each render will cause all props functions to be
           * called again. As a result, we need to cache the function
           * result and provide it on each render so that the props
           * are not lost when navigating from and back to a page.
           * When a component is destroyed and re-created, the
           * function is called again.
           */
          const getPropsFunctionResult = () => {
            const cachedPropsResult = c.vueComponentData?.propsFunctionResult;
            if (cachedPropsResult) {
              return cachedPropsResult;
            } else {
              const propsFunctionResult = routePropsOption(injectedRoute);
              c.vueComponentData = {
                ...c.vueComponentData,
                propsFunctionResult,
              };
              return propsFunctionResult;
            }
          };
          const routeProps = routePropsOption
            ? routePropsOption === true
              ? c.params
              : typeof routePropsOption === "function"
              ? getPropsFunctionResult()
              : routePropsOption
            : null;

          props = {
            ...props,
            ...routeProps,
          };

          return h(c.vueComponent, props);
        })
    );
  },
});
