/**
 * `StackManager` is responsible for managing page transitions, keeping track
 * of views (pages), and ensuring that navigation behaves like native apps —
 * particularly with animations and swipe gestures.
 */

import {
  LIFECYCLE_DID_ENTER,
  LIFECYCLE_DID_LEAVE,
  LIFECYCLE_WILL_ENTER,
  LIFECYCLE_WILL_LEAVE,
} from '@ionic/core/components';
import type { RouteInfo, StackContextState, ViewItem } from '@ionic/react';
import { IonRoute, RouteManagerContext, StackContext, createDebugLogger, generateId, getConfig } from '@ionic/react';
import React from 'react';
import type { RouteObject } from 'react-router-dom';
import { Route, UNSAFE_RouteContext as RouteContext, matchRoutes } from 'react-router-dom';

import { clonePageElement } from './clonePageElement';
import {
  analyzeRouteChildren,
  computeCommonPrefix,
  computeParentPath,
  isPathnameInScope,
} from './utils/computeParentPath';
import { derivePathnameToMatch, matchPath } from './utils/pathMatching';
import { stripTrailingSlash } from './utils/pathNormalization';
import { extractRouteChildren, getRoutesChildren, isNavigateElement } from './utils/routeElements';
import {
  clearSwipeRevealed,
  isBrowserForward,
  isForwardPush,
  isOverMatchingRoute,
  markSwipeRevealed,
} from './utils/viewItemUtils';

/**
 * Delay in milliseconds before unmounting a view after a transition completes.
 * This ensures the page transition animation finishes before the view is removed.
 */
const VIEW_UNMOUNT_DELAY_MS = 250;

/**
 * Delay (ms) to wait for an IonPage to mount before proceeding with a
 * page transition. Only container routes (nested outlets with no direct
 * IonPage) actually hit this timeout; normal routes clear it early via
 * registerIonPage, so a larger value here doesn't affect the happy path.
 */
const ION_PAGE_WAIT_TIMEOUT_MS = 300;

/** Off unless the app sets `logLevel: 'DEBUG'`. */
const debug = createDebugLogger('react-router');

interface StackManagerProps {
  children: React.ReactNode;
  routeInfo: RouteInfo;
  id?: string;
}

const isViewVisible = (el: HTMLElement) =>
  !el.classList.contains('ion-page-invisible') &&
  !el.classList.contains('ion-page-hidden') &&
  el.style.visibility !== 'hidden';

const hideIonPageElement = (element: HTMLElement | undefined): void => {
  if (element) {
    element.classList.add('ion-page-hidden');
    element.setAttribute('aria-hidden', 'true');
  }
};

const showIonPageElement = (element: HTMLElement | undefined): void => {
  if (element) {
    element.style.removeProperty('visibility');
    // core transitions (md.transition.ts, ios.transition.ts) leave inline styles
    // on the leaving page after animation: `display: none` plus the final
    // keyframe values for `transform` and `opacity` (MD only). Preserved views
    // must clear all of these on re-entry so they render in the correct
    // position when the back direction entering animation is a no-op.
    element.style.removeProperty('display');
    element.style.removeProperty('transform');
    element.style.removeProperty('opacity');
    element.classList.remove('ion-page-hidden');
    element.removeAttribute('aria-hidden');
  }
};

/**
 * Variant of `showIonPageElement` for the swipe-back gesture start. Clears
 * `display: none` and the hidden class/attribute so the entering view is
 * visible, but intentionally keeps any inline `transform` and `opacity` set
 * by core's prior forward transition. The gesture's progress animation starts
 * from that pose, so clearing them here would cause a visible jump before
 * core's progress animation takes over.
 */
const revealIonPageForSwipeBack = (element: HTMLElement | undefined): void => {
  if (element) {
    element.style.removeProperty('display');
    element.classList.remove('ion-page-hidden');
    element.removeAttribute('aria-hidden');
  }
};

type ViewLifecycleEvent =
  | typeof LIFECYCLE_WILL_ENTER
  | typeof LIFECYCLE_DID_ENTER
  | typeof LIFECYCLE_WILL_LEAVE
  | typeof LIFECYCLE_DID_LEAVE;

/** Dispatches a view lifecycle event the way core's `lifecycle()` does. */
const dispatchLifecycleEvent = (element: HTMLElement | undefined, eventName: ViewLifecycleEvent): void => {
  if (element) {
    element.dispatchEvent(new CustomEvent(eventName, { bubbles: false, cancelable: false }));
  }
};

/**
 * A leaf view is "preservable" on browser-back (pop) when its React state
 * should survive a forward-pop round-trip. Non-parameterized leaf paths
 * resolve to the same view item on re-entry, so keeping them mounted retains
 * user-visible state (scroll, inputs, cleared lists, etc.).
 *
 * Excluded:
 * - Parameterized routes (`/users/:id`): each param value gets a distinct
 *   view item, so preserving them accumulates hidden views in the DOM.
 * - Wildcard container routes (`/tabs/*`, `*`): wrap nested outlets and must
 *   be destroyed so nested outlet state rebuilds cleanly on re-entry.
 */
const isViewItemPreservableOnPop = (viewItem: ViewItem | undefined): boolean => {
  const path = viewItem?.reactElement?.props?.path as string | undefined;
  if (!path) {
    return false;
  }
  if (path === '*' || path.endsWith('/*')) {
    return false;
  }
  return !path.includes(':');
};

export class StackManager extends React.PureComponent<StackManagerProps> {
  id: string; // Unique id for the router outlet aka outletId
  declare context: React.ContextType<typeof RouteManagerContext>;
  ionRouterOutlet?: React.ReactElement;
  routerOutletElement: HTMLIonRouterOutletElement | undefined;
  prevProps?: StackManagerProps;
  skipTransition: boolean;
  /** The view item the in-flight swipe gesture revealed, so the same one gets cleared. */
  private swipeRevealedViewItem?: ViewItem;

  stackContextValue: StackContextState = {
    registerIonPage: this.registerIonPage.bind(this),
    isInOutlet: () => true,
  };

  private pendingPageTransition = false;
  private waitingForIonPage = false;
  private ionPageWaitTimeout?: ReturnType<typeof setTimeout>;
  private outOfScopeUnmountTimeout?: ReturnType<typeof setTimeout>;
  /** Whether this outlet was previously in scope. */
  private wasInScope = true;
  /**
   * Track the last transition's entering and leaving view IDs, plus the entering IonPage, to
   * prevent duplicate transitions during rapid navigation (e.g., Navigate redirects)
   */
  private lastTransition?: { enteringId: string; leavingId?: string; enteringEl?: HTMLElement };
  /**
   * Views that have been explicitly kept alive by the pop-preserve logic
   * (shouldPreserveLeavingView) so a future forward-pop can restore their React
   * state. These are candidates for cleanup when a fresh push invalidates the
   * forward-history path that made them reachable. Views mounted through
   * normal forward-push (which keeps the leaving view alive by default) are
   * NOT tracked here.
   */
  private preservedViewItems = new Set<ViewItem>();
  /** Tracks whether the component is mounted to guard async transition paths. */
  private _isMounted = false;
  /** In-flight requestAnimationFrame IDs from transitionPage, cancelled on unmount. */
  private transitionRafIds: number[] = [];
  /** In-flight MutationObserver from waitForComponentsReady, disconnected on unmount. */
  private transitionObserver?: MutationObserver;
  /**
   * Monotonically increasing counter incremented at the start of each transitionPage call.
   * Used to detect when an async commit() resolves after a newer transition has already run,
   * preventing the stale commit from hiding an element that the newer transition made visible.
   */
  private transitionGeneration = 0;
  /**
   * The entering element of the most recent transitionPage call.
   * Used alongside transitionGeneration to undo incorrect ion-page-hidden applied
   * by a stale animated commit that raced with a newer non-animated transition.
   */
  private transitionEnteringElement?: HTMLElement;
  /** A swapped-in page waiting for its deferred enter events. */
  private pendingSwappedInPage?: { element: HTMLElement; timeout: ReturnType<typeof setTimeout> };
  /** The page whose `commit()` is running. */
  private committingElement?: HTMLElement;
  /** A back button state that arrived for the committing page while its commit was running. */
  private pendingCanGoBack?: { element: HTMLElement; canGoBack: boolean };

  constructor(props: StackManagerProps) {
    super(props);
    this.registerIonPage = this.registerIonPage.bind(this);
    this.transitionPage = this.transitionPage.bind(this);
    this.handlePageTransition = this.handlePageTransition.bind(this);
    this.id = props.id || `routerOutlet-${generateId('routerOutlet')}`;
    this.prevProps = undefined;
    this.skipTransition = false;
  }

  private outletMountPath: string | undefined = undefined;
  /**
   * Whether this outlet is at the root level (no parent route matches).
   * Derived from UNSAFE_RouteContext in render() — empty matches means root.
   */
  private isRootOutlet = true;

  /**
   * Determines the parent path for nested routing in React Router 6.
   *
   * When the mount path is known (seeded from UNSAFE_RouteContext), returns
   * it directly — no iterative discovery needed. The computeParentPath
   * fallback only runs for root outlets where RouteContext doesn't provide
   * a parent match.
   */
  private getParentPath(): string | undefined {
    const currentPathname = this.props.routeInfo.pathname;

    // Prevent out-of-scope outlets from adopting unrelated routes.
    // Uses segment-aware comparison: /tabs-secondary must NOT match /tabs scope.
    if (this.outletMountPath && !isPathnameInScope(currentPathname, this.outletMountPath)) {
      return undefined;
    }

    // Fast path: mount path is known from RouteContext. The parent path IS the
    // mount path — no need to run the iterative computeParentPath algorithm.
    if (this.outletMountPath && !this.isRootOutlet) {
      return this.outletMountPath;
    }

    // Fallback: root outlet or mount path not yet seeded. Run the full
    // computeParentPath algorithm to discover the parent depth.
    if (this.ionRouterOutlet) {
      const routeChildren = extractRouteChildren(this.ionRouterOutlet.props.children);
      const { hasRelativeRoutes, hasIndexRoute, hasWildcardRoute } = analyzeRouteChildren(routeChildren);

      if (!this.isRootOutlet || hasRelativeRoutes || hasIndexRoute) {
        const result = computeParentPath({
          currentPathname,
          outletMountPath: this.outletMountPath,
          routeChildren,
          hasRelativeRoutes,
          hasIndexRoute,
          hasWildcardRoute,
        });

        // A root outlet is mounted under nothing, so caching the inferred path would scope
        // it to whatever route was active and make every other pathname look out of scope.
        if (!this.isRootOutlet && result.outletMountPath && !this.outletMountPath) {
          this.outletMountPath = result.outletMountPath;
        }

        return result.parentPath;
      }
    }

    return this.outletMountPath;
  }

  /**
   * Finds the entering and leaving view items, handling redirect cases.
   */
  private findViewItems(routeInfo: RouteInfo): {
    enteringViewItem: ViewItem | undefined;
    leavingViewItem: ViewItem | undefined;
  } {
    const enteringViewItem = this.context.findViewItemByRouteInfo(routeInfo, this.id);
    let leavingViewItem = this.context.findLeavingViewItemByRouteInfo(routeInfo, this.id);

    // Try to find leaving view by previous pathname
    if (!leavingViewItem && routeInfo.prevRouteLastPathname) {
      leavingViewItem = this.context.findViewItemByPathname(routeInfo.prevRouteLastPathname, this.id);
    }

    // For redirects where entering === leaving, find the actual previous view
    if (
      enteringViewItem &&
      leavingViewItem &&
      enteringViewItem === leavingViewItem &&
      routeInfo.routeAction === 'replace' &&
      routeInfo.prevRouteLastPathname
    ) {
      const actualLeavingView = this.context.findViewItemByPathname(routeInfo.prevRouteLastPathname, this.id);
      if (actualLeavingView && actualLeavingView !== enteringViewItem) {
        leavingViewItem = actualLeavingView;
      }
    }

    // Handle redirect scenario with no leaving view
    if (
      enteringViewItem &&
      !leavingViewItem &&
      routeInfo.routeAction === 'replace' &&
      routeInfo.prevRouteLastPathname
    ) {
      const actualLeavingView = this.context.findViewItemByPathname(routeInfo.prevRouteLastPathname, this.id);
      if (actualLeavingView && actualLeavingView !== enteringViewItem) {
        leavingViewItem = actualLeavingView;
      }
    }

    return { enteringViewItem, leavingViewItem };
  }

  private shouldUnmountLeavingView(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem | undefined,
    leavingViewItem: ViewItem | undefined
  ): boolean {
    if (!leavingViewItem) {
      return false;
    }

    if (routeInfo.routeAction === 'replace') {
      const leavingRoutePath = leavingViewItem?.reactElement?.props?.path as string | undefined;

      // Never unmount root path or views without a path - needed for back navigation
      if (!leavingRoutePath || leavingRoutePath === '/' || leavingRoutePath === '') {
        return false;
      }

      // Replace actions unmount the leaving view since it's being replaced in history.
      return true;
    }

    // For non-replace actions, only unmount for back navigation
    if (!isForwardPush(routeInfo) && routeInfo.routeDirection !== 'none' && enteringViewItem !== leavingViewItem) {
      return true;
    }

    return false;
  }

  /** Clears the reveal flag from the view item the gesture marked. */
  private clearSwipeRevealedView(): void {
    clearSwipeRevealed(this.swipeRevealedViewItem);
    this.swipeRevealedViewItem = undefined;
  }

  /**
   * Handles out-of-scope outlet. Returns true if transition should be aborted.
   */
  private handleOutOfScopeOutlet(routeInfo: RouteInfo): boolean {
    if (!this.outletMountPath || isPathnameInScope(routeInfo.pathname, this.outletMountPath)) {
      this.wasInScope = true;
      // Cancel any pending deferred unmount from a previous out-of-scope transition.
      if (this.outOfScopeUnmountTimeout) {
        clearTimeout(this.outOfScopeUnmountTimeout);
        this.outOfScopeUnmountTimeout = undefined;
      }
      return false;
    }

    // Only run the out-of-scope cleanup on the first transition out of scope.
    // When parameterized routes create multiple StackManager instances with the
    // same outlet ID, a stale (hidden) instance must not destroy views that an
    // active instance just created. After the initial cleanup, the stale instance
    // stays dormant until its mount path becomes in-scope again.
    if (!this.wasInScope) {
      return true;
    }
    this.wasInScope = false;

    // For ionPage outlets whose parent outlet has swipe-to-go-back enabled,
    // preserve child views so they remain visible during the swipe gesture.
    // Without this, the deferred unmount removes child pages before the gesture
    // starts, showing an empty shell when swiping back. Views are cleaned up
    // when the parent outlet pops this view (componentWillUnmount -> clearOutlet).
    //
    // Lifecycle events are skipped in this branch because the view stays mounted
    // and visible. Firing ionViewWillLeave/DidLeave here would be asymmetric with
    // no matching ionViewWillEnter/DidEnter when the view comes back in scope.
    const isIonPageOutlet = this.routerOutletElement?.classList.contains('ion-page');
    if (isIonPageOutlet) {
      const parentOutlet =
        this.routerOutletElement?.parentElement?.closest<HTMLIonRouterOutletElement>('ion-router-outlet');
      if (parentOutlet?.swipeGesture === true) {
        this.dismissPresentedOverlays();
        return true;
      }
    }

    // Fire lifecycle events on any visible view before unmounting.
    // When navigating away from a tabbed section, the parent outlet fires
    // ionViewDidLeave on the tabs container, but the active tab child page
    // never receives its own lifecycle events because the core transition
    // dispatches events with bubbles:false. This ensures tab child pages
    // get ionViewWillLeave/ionViewDidLeave so useIonViewDidLeave fires.
    const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
    allViewsInOutlet.forEach((viewItem) => {
      if (viewItem.ionPageElement && isViewVisible(viewItem.ionPageElement)) {
        dispatchLifecycleEvent(viewItem.ionPageElement, LIFECYCLE_WILL_LEAVE);
        dispatchLifecycleEvent(viewItem.ionPageElement, LIFECYCLE_DID_LEAVE);
      }
    });

    // Defer removal of view items to allow the parent outlet's leaving-page
    // animation to complete with content still visible. When the nested outlet
    // unmounts views immediately, React removes the child DOM elements before
    // the parent's transition animation can render them. On MD mode the back
    // animation only animates the leaving page (slide down + fade), so an
    // empty shell is invisible and the transition appears instant.
    //
    // VIEW_UNMOUNT_DELAY_MS exceeds the MD back transition (200ms).
    this.outOfScopeUnmountTimeout = setTimeout(() => {
      if (!this._isMounted) return;
      allViewsInOutlet.forEach((viewItem) => {
        this.context.unMountViewItem(viewItem);
      });
      this.forceUpdate();
    }, VIEW_UNMOUNT_DELAY_MS);

    return true;
  }

  /**
   * Handles root navigation by unmounting all non-entering views in this outlet.
   * Fires ionViewWillLeave / ionViewDidLeave only on views that are currently visible.
   * Views that are mounted but not visible (e.g., pages earlier in the back stack)
   * are silently unmounted without lifecycle events, consistent with the behavior
   * of out-of-scope outlet cleanup.
   */
  private handleRootNavigation(enteringViewItem: ViewItem | undefined): void {
    const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
    allViewsInOutlet.forEach((viewItem) => {
      if (viewItem === enteringViewItem) {
        return;
      }
      if (viewItem.ionPageElement && isViewVisible(viewItem.ionPageElement)) {
        dispatchLifecycleEvent(viewItem.ionPageElement, LIFECYCLE_WILL_LEAVE);
        dispatchLifecycleEvent(viewItem.ionPageElement, LIFECYCLE_DID_LEAVE);
      }
      this.context.unMountViewItem(viewItem);
    });
  }

  /**
   * Handles nested outlet with relative routes but no parent path. Returns true to abort.
   */
  private handleOutOfContextNestedOutlet(
    parentPath: string | undefined,
    leavingViewItem: ViewItem | undefined
  ): boolean {
    if (this.isRootOutlet || parentPath !== undefined || !this.ionRouterOutlet) {
      return false;
    }

    const routesChildren =
      getRoutesChildren(this.ionRouterOutlet.props.children) ?? this.ionRouterOutlet.props.children;
    const routeChildren = React.Children.toArray(routesChildren).filter(
      (child): child is React.ReactElement =>
        React.isValidElement(child) && (child.type === Route || child.type === IonRoute)
    );

    const hasRelativeRoutes = routeChildren.some((route) => {
      const path = route.props.path;
      return path && !path.startsWith('/') && path !== '*';
    });

    if (hasRelativeRoutes) {
      hideIonPageElement(leavingViewItem?.ionPageElement);
      if (leavingViewItem) {
        leavingViewItem.mount = false;
      }
      this.forceUpdate();
      return true;
    }

    return false;
  }

  /**
   * Handles nested outlet with no matching route. Returns true to abort.
   */
  private handleNoMatchingRoute(
    enteringRoute: React.ReactElement | undefined,
    enteringViewItem: ViewItem | undefined,
    leavingViewItem: ViewItem | undefined
  ): boolean {
    if (this.isRootOutlet || enteringRoute || enteringViewItem) {
      return false;
    }

    hideIonPageElement(leavingViewItem?.ionPageElement);
    if (leavingViewItem) {
      leavingViewItem.mount = false;
    }
    this.forceUpdate();
    return true;
  }

  /**
   * Fires the enter events for a page swapped into a view without a transition.
   * Deferred because the page registers before it attaches its listeners, and
   * `useIonViewWillEnter` callbacks register in an effect after that.
   */
  private fireSwappedInPageEnterEvents(enteringEl: HTMLElement): void {
    if (this.pendingSwappedInPage) {
      clearTimeout(this.pendingSwappedInPage.timeout);
    }
    const timeout = setTimeout(() => {
      if (this.pendingSwappedInPage?.timeout === timeout) {
        this.pendingSwappedInPage = undefined;
      }
      if (!enteringEl.isConnected) {
        return;
      }
      dispatchLifecycleEvent(enteringEl, LIFECYCLE_WILL_ENTER);
      dispatchLifecycleEvent(enteringEl, LIFECYCLE_DID_ENTER);
    });
    this.pendingSwappedInPage = { element: enteringEl, timeout };
  }

  /**
   * Handles transition when entering view has ion-page element ready.
   */
  private handleReadyEnteringView(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem: ViewItem | undefined,
    shouldUnmountLeavingViewItem: boolean
  ): void {
    const routePath = enteringViewItem.reactElement?.props?.path as string | undefined;
    const isParameterizedRoute = routePath ? routePath.includes(':') : false;
    const isWildcardContainerRoute = routePath ? routePath.endsWith('/*') : false;
    const isBareSplatRoute = routePath === '*';

    // Handle same-view transitions (parameterized routes like /user/:id, container routes like /tabs/*,
    // or a bare * catch-all). When entering === leaving, skip the transition to prevent a flash, and
    // reveal the page directly in case it was just swapped into the view.
    if (enteringViewItem === leavingViewItem) {
      if (isParameterizedRoute || isWildcardContainerRoute || isBareSplatRoute) {
        const updatedMatch = matchComponent(
          enteringViewItem.reactElement,
          routeInfo.pathname,
          true,
          this.outletMountPath
        );
        if (updatedMatch) {
          enteringViewItem.routeData.match = updatedMatch;
        }

        const enteringEl = enteringViewItem.ionPageElement;
        if (enteringEl) {
          /**
           * A page that is still invisible was just swapped into this view (e.g. a splat route
           * rendering <Routes>), so it has not had its enter events. Skip it if a transitionPage
           * call already owns it, since that commit fires them.
           */
          const isSwappedInPage =
            enteringEl.classList.contains('ion-page-invisible') && enteringEl !== this.transitionEnteringElement;

          showIonPageElement(enteringEl);
          enteringEl.classList.remove('ion-page-invisible');

          if (isSwappedInPage) {
            this.fireSwappedInPageEnterEvents(enteringEl);
          }

          // Maintain can-go-back state since we skip transitionPage/commit.
          // Without this, the back button disappears on re-navigation to a
          // parameterized route within a nested outlet (e.g. welcome -> item -> back -> item).
          if (routeInfo.pushedByRoute) {
            enteringEl.classList.add('can-go-back');
          } else {
            enteringEl.classList.remove('can-go-back');
          }

          // A commit still running for this page was started with older route info, and its
          // transition may set the back button after this, so re-apply this one once it resolves.
          if (enteringEl === this.committingElement) {
            this.pendingCanGoBack = { element: enteringEl, canGoBack: !!routeInfo.pushedByRoute };
          }
        }

        this.forceUpdate();
        return;
      }
    }

    // For wildcard container routes, check if we're navigating within the same container.
    // If both the current pathname and the previous pathname match the same container route,
    // skip the transition - the nested outlet will handle the actual page change.
    // This handles cases where leavingViewItem lookup fails (e.g., no IonPage wrapper).
    if (isWildcardContainerRoute && routeInfo.lastPathname) {
      // routePath is guaranteed to exist since isWildcardContainerRoute checks routePath?.endsWith('/*')
      const containerBase = routePath!.replace(/\/\*$/, '');
      const currentInContainer =
        routeInfo.pathname.startsWith(containerBase + '/') || routeInfo.pathname === containerBase;
      const previousInContainer =
        routeInfo.lastPathname.startsWith(containerBase + '/') || routeInfo.lastPathname === containerBase;

      // A root-level "/*" leaves an empty base, so both checks above are true for every
      // pathname and the shortcut would otherwise skip every navigation in this outlet.
      if (containerBase !== '' && currentInContainer && previousInContainer) {
        const updatedMatch = matchComponent(
          enteringViewItem.reactElement,
          routeInfo.pathname,
          true,
          this.outletMountPath
        );
        if (updatedMatch) {
          enteringViewItem.routeData.match = updatedMatch;
        }
        this.forceUpdate();
        return;
      }
    }

    if (!leavingViewItem && this.props.routeInfo.prevRouteLastPathname) {
      leavingViewItem = this.context.findViewItemByPathname(this.props.routeInfo.prevRouteLastPathname, this.id);
    }

    // Re-mount views that were previously unmounted (e.g., navigating back to home)
    if (!enteringViewItem.mount) {
      enteringViewItem.mount = true;
    }
    // A view that becomes the entering view is no longer a stale preserved view.
    // It's back in the active navigation path, so drop it from the cleanup set.
    this.preservedViewItems.delete(enteringViewItem);

    // Check visibility state BEFORE showing entering view
    const enteringWasVisible = enteringViewItem.ionPageElement && isViewVisible(enteringViewItem.ionPageElement);
    const leavingIsHidden =
      leavingViewItem !== undefined && leavingViewItem.ionPageElement && !isViewVisible(leavingViewItem.ionPageElement);

    const currentTransition = {
      enteringId: enteringViewItem.id,
      leavingId: leavingViewItem?.id,
      enteringEl: enteringViewItem.ionPageElement,
    };

    // A view can swap in a new IonPage while keeping its id (e.g. a splat route rendering
    // <Routes>), so compare the element too or the new page is skipped and stays invisible.
    const isDuplicateTransition =
      leavingViewItem &&
      this.lastTransition &&
      this.lastTransition.leavingId &&
      this.lastTransition.enteringId === currentTransition.enteringId &&
      this.lastTransition.leavingId === currentTransition.leavingId &&
      this.lastTransition.enteringEl === currentTransition.enteringEl;

    // Skip if transition already performed (e.g., via swipe gesture)
    if (enteringWasVisible && leavingIsHidden && isDuplicateTransition) {
      if (
        this.skipTransition &&
        shouldUnmountLeavingViewItem &&
        leavingViewItem &&
        enteringViewItem !== leavingViewItem
      ) {
        leavingViewItem.mount = false;
        // Trigger ionViewDidLeave lifecycle for ViewLifeCycleManager cleanup
        this.transitionPage(routeInfo, enteringViewItem, leavingViewItem, 'back');
      }
      this.skipTransition = false;
      this.forceUpdate();
      return;
    }

    showIonPageElement(enteringViewItem.ionPageElement);

    // Handle duplicate transition or swipe gesture completion
    if (isDuplicateTransition || this.skipTransition) {
      if (
        this.skipTransition &&
        shouldUnmountLeavingViewItem &&
        leavingViewItem &&
        enteringViewItem !== leavingViewItem
      ) {
        leavingViewItem.mount = false;
        // Re-fire ionViewDidLeave since gesture completed before mount=false was set
        this.transitionPage(routeInfo, enteringViewItem, leavingViewItem, 'back');
      }
      this.skipTransition = false;
      this.forceUpdate();
      return;
    }

    this.lastTransition = currentTransition;

    // A page-less leaving view (e.g. a redirect) has nothing to animate out,
    // so transition the page shown before it instead. Look it up once and reuse
    // it for cleanup: applySkipAnimationIfNeeded may hide it, and the fallback
    // lookup only matches visible pages.
    const pageBehindPagelessView = this.findPageBehindPagelessView(routeInfo, enteringViewItem, leavingViewItem);
    const pageBehindIsVisible =
      pageBehindPagelessView?.ionPageElement && isViewVisible(pageBehindPagelessView.ionPageElement);
    const transitionLeavingViewItem = pageBehindIsVisible ? pageBehindPagelessView : leavingViewItem;

    const shouldSkipAnimation = this.applySkipAnimationIfNeeded(enteringViewItem, transitionLeavingViewItem);

    // Pass the page that will animate out so the page behind a page-less view isn't hidden.
    this.hideOtherVisibleViews(enteringViewItem, transitionLeavingViewItem);

    this.transitionPage(routeInfo, enteringViewItem, transitionLeavingViewItem, undefined, false, shouldSkipAnimation);

    if (shouldUnmountLeavingViewItem && leavingViewItem && enteringViewItem !== leavingViewItem) {
      // For replace actions, skip setting mount=false here. handleLeavingViewUnmount
      // sets it only after its container-to-container guard passes, avoiding zombie state.
      //
      // For pop (browser back) on preservable routes (see isViewItemPreservableOnPop),
      // keep the view alive (hidden by the transition) so its React state survives a
      // forward-pop round-trip. ionViewDidLeave already fired via the transitionPage()
      // call above. Swipe-to-go-back still destroys views through the skipTransition
      // path earlier in this method, matching native gesture behavior.
      //
      // handleLeavingViewUnmount below is a no-op for non-replace actions (early return),
      // so pop-preserved views pass through it untouched.
      const shouldPreserveLeavingView = routeInfo.routeAction === 'pop' && isViewItemPreservableOnPop(leavingViewItem);
      if (routeInfo.routeAction !== 'replace' && !shouldPreserveLeavingView) {
        leavingViewItem.mount = false;
      } else if (shouldPreserveLeavingView) {
        this.preservedViewItems.add(leavingViewItem);
      }
      this.handleLeavingViewUnmount(routeInfo, enteringViewItem, leavingViewItem);
    }

    this.cleanupPageBehindPagelessView(routeInfo, pageBehindPagelessView);

    // Clean up orphaned sibling views after replace actions or push-to-container navigations
    this.cleanupOrphanedSiblingViews(routeInfo, enteringViewItem, leavingViewItem);

    // On a fresh push, browser forward history is invalidated. Any views we
    // previously preserved on pop (to support forward navigation) are now
    // unreachable and should be unmounted so they don't accumulate in the DOM.
    this.cleanupPreservedViewsOnPush(routeInfo, enteringViewItem, leavingViewItem);
  }

  /**
   * Unmounts views previously kept alive by the pop-preserve logic when a fresh
   * push invalidates the forward-history path that made them reachable. Only
   * iterates views explicitly tracked in `preservedViewItems` so that views
   * naturally mounted through forward-push (the default leaving-view behavior)
   * are left untouched.
   */
  private cleanupPreservedViewsOnPush(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem: ViewItem | undefined
  ): void {
    if (routeInfo.routeAction !== 'push') {
      return;
    }
    if (this.preservedViewItems.size === 0) {
      return;
    }

    for (const viewItem of Array.from(this.preservedViewItems)) {
      if (viewItem === enteringViewItem || viewItem === leavingViewItem) {
        this.preservedViewItems.delete(viewItem);
        continue;
      }
      if (!viewItem.mount) {
        this.preservedViewItems.delete(viewItem);
        continue;
      }
      this.preservedViewItems.delete(viewItem);
      this.scheduleViewUnmount(viewItem);
    }
  }

  /**
   * Handles leaving view unmount for replace actions.
   */
  private handleLeavingViewUnmount(routeInfo: RouteInfo, enteringViewItem: ViewItem, leavingViewItem: ViewItem): void {
    // Only replace actions unmount views; push/pop cache for navigation history
    if (routeInfo.routeAction !== 'replace') {
      return;
    }

    if (!leavingViewItem.ionPageElement) {
      this.scheduleViewUnmount(leavingViewItem);
      return;
    }

    const enteringRoutePath = enteringViewItem.reactElement?.props?.path as string | undefined;
    const leavingRoutePath = leavingViewItem.reactElement?.props?.path as string | undefined;
    const isEnteringContainerRoute = enteringRoutePath && enteringRoutePath.endsWith('/*');
    const isLeavingSpecificRoute =
      leavingRoutePath &&
      leavingRoutePath !== '' &&
      leavingRoutePath !== '*' &&
      !leavingRoutePath.endsWith('/*') &&
      !leavingViewItem.reactElement?.props?.index;

    // Skip removal for container-to-container transitions (e.g., /tabs/* → /settings/*).
    // These routes manage their own nested outlets; unmounting would disrupt child views.
    if (isEnteringContainerRoute && !isLeavingSpecificRoute) {
      return;
    }

    this.scheduleViewUnmount(leavingViewItem);
  }

  /**
   * Marks a view unmounted and removes it after VIEW_UNMOUNT_DELAY_MS, unless a
   * follow-up transition re-enters it first (mount flips back to true).
   */
  private scheduleViewUnmount(viewItem: ViewItem): void {
    viewItem.mount = false;
    setTimeout(() => {
      if (viewItem.mount) {
        return;
      }
      this.context.unMountViewItem(viewItem);
      this.forceUpdate();
    }, VIEW_UNMOUNT_DELAY_MS);
  }

  /**
   * Returns the ids of this outlet's views that a location history entry still
   * resolves to. Those views are reachable with back.
   */
  private getViewIdsInHistory(): Set<string> {
    const viewIds = new Set<string>();
    for (const pathname of this.context.getLocationHistoryPathnames()) {
      const viewItem = this.context.findViewItemByPathname(pathname, this.id);
      if (viewItem) {
        viewIds.add(viewItem.id);
      }
    }
    return viewIds;
  }

  /**
   * When the leaving view renders no IonPage (a redirect, or a component that
   * navigates on mount), returns the page shown before it.
   */
  private findPageBehindPagelessView(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem: ViewItem | undefined
  ): ViewItem | undefined {
    if (
      !leavingViewItem ||
      leavingViewItem.ionPageElement ||
      !routeInfo.prevRouteLastPathname ||
      (routeInfo.routeAction !== 'push' && routeInfo.routeAction !== 'replace')
    ) {
      return undefined;
    }

    const isCandidate = (viewItem: ViewItem | undefined): viewItem is ViewItem =>
      !!viewItem &&
      viewItem !== enteringViewItem &&
      viewItem !== leavingViewItem &&
      viewItem.mount &&
      !!viewItem.ionPageElement;

    const pageBehind = this.context.findViewItemByPathname(routeInfo.prevRouteLastPathname, this.id);
    if (isCandidate(pageBehind)) {
      return pageBehind;
    }

    // In a chain of page-less redirects the previous pathname is another hop,
    // often already unmounted. The page the user was on is the one still
    // showing in this outlet.
    return this.context
      .getViewItemsForOutlet(this.id)
      .find(
        (viewItem) =>
          isCandidate(viewItem) &&
          isViewVisible(viewItem.ionPageElement!) &&
          !(viewItem.reactElement?.props?.path as string | undefined)?.endsWith('/*')
      );
  }

  /**
   * Unmounts the page shown before a page-less view (a redirect, or a component
   * that navigates on mount) unless back can still reach it, since the replace
   * only unmounts the page-less view itself.
   */
  private cleanupPageBehindPagelessView(routeInfo: RouteInfo, pageBehindPagelessView: ViewItem | undefined): void {
    if (routeInfo.routeAction !== 'replace') {
      return;
    }

    if (!pageBehindPagelessView || this.getViewIdsInHistory().has(pageBehindPagelessView.id)) {
      return;
    }

    // Container views (e.g. /tabs/*) host their own nested outlets; leave them alone.
    const pageBehindPagelessViewPath = pageBehindPagelessView.reactElement?.props?.path as string | undefined;
    if (pageBehindPagelessViewPath?.endsWith('/*')) {
      return;
    }

    // No explicit hide: the transition already animates this page out, and
    // hiding it now would cut that animation short.
    this.scheduleViewUnmount(pageBehindPagelessView);
  }

  /**
   * Cleans up orphaned sibling views after replace actions or push-to-container
   * navigations. A view that the location history still resolves to is
   * reachable with back, so it is kept.
   */
  private cleanupOrphanedSiblingViews(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem: ViewItem | undefined
  ): void {
    const enteringRoutePath = enteringViewItem.reactElement?.props?.path as string | undefined;
    if (!enteringRoutePath) {
      return;
    }

    // A push into a container (e.g. a menu link to /tabs/*) can leave behind
    // siblings that an earlier pop already took out of history
    const isPushToContainer =
      routeInfo.routeAction === 'push' && routeInfo.routeDirection === 'none' && enteringRoutePath.endsWith('/*');
    if (routeInfo.routeAction !== 'replace' && !isPushToContainer) {
      return;
    }

    const leavingRoutePath = leavingViewItem?.reactElement?.props?.path as string | undefined;

    // Skip cleanup for tab switches
    const isSameView = enteringViewItem === leavingViewItem;
    const isSameContainerRoute = enteringRoutePath.endsWith('/*') && leavingRoutePath === enteringRoutePath;
    const isNavigatingWithinContainer =
      isPushToContainer &&
      !leavingViewItem &&
      routeInfo.prevRouteLastPathname?.startsWith(enteringRoutePath.replace(/\/\*$/, ''));

    if (isSameView || isSameContainerRoute || isNavigatingWithinContainer) {
      return;
    }

    const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);

    // Views still in history are reachable with back, so they are not orphaned
    // even when they are siblings of the entering route.
    const viewIdsInHistory = this.getViewIdsInHistory();

    const areSiblingRoutes = (path1: string, path2: string): boolean => {
      const path1IsRelative = !path1.startsWith('/');
      const path2IsRelative = !path2.startsWith('/');

      if (path1IsRelative && path2IsRelative) {
        const path1Depth = path1.replace(/\/\*$/, '').split('/').filter(Boolean).length;
        const path2Depth = path2.replace(/\/\*$/, '').split('/').filter(Boolean).length;
        return path1Depth === path2Depth && path1Depth <= 1;
      }

      const getParent = (path: string) => {
        const normalized = path.replace(/\/\*$/, '');
        const segments = normalized.split('/').filter(Boolean);
        // Strip trailing parameter segments (e.g., :id) so that
        // sibling routes like /items/list/:id and /items/detail/:id
        // resolve to the same parent (/items).
        while (segments.length > 0 && segments[segments.length - 1].startsWith(':')) {
          segments.pop();
        }
        segments.pop();
        return segments.length > 0 ? '/' + segments.join('/') : '/';
      };

      const parent = getParent(path1);
      // Exclude root-level routes from sibling detection to avoid unintended
      // cleanup of unrelated top-level routes. Also covers single-depth param
      // routes (e.g., /items/:id) which resolve to root after param stripping.
      if (parent === '/') {
        return false;
      }
      return parent === getParent(path2);
    };

    for (const viewItem of allViewsInOutlet) {
      const viewRoutePath = viewItem.reactElement?.props?.path as string | undefined;

      const shouldSkip =
        viewItem.id === enteringViewItem.id ||
        (leavingViewItem && viewItem.id === leavingViewItem.id) ||
        !viewItem.mount ||
        !viewRoutePath ||
        viewIdsInHistory.has(viewItem.id) ||
        // Don't clean up container routes when entering a container route
        // (e.g., /tabs/* and /settings/* coexist for tab switching)
        (viewRoutePath.endsWith('/*') && enteringRoutePath.endsWith('/*'));

      if (shouldSkip) {
        continue;
      }

      // Clean up sibling non-container routes that are no longer reachable.
      const isSpecificRoute = !viewRoutePath.endsWith('/*');
      if (isSpecificRoute && areSiblingRoutes(enteringRoutePath, viewRoutePath)) {
        hideIonPageElement(viewItem.ionPageElement);
        this.scheduleViewUnmount(viewItem);
      }
    }
  }

  /**
   * When the transition has no leaving page to animate out, hides any other
   * visible page in this outlet so a stale or preserved page doesn't stay on
   * screen. Container routes stay visible when entering a container route.
   */
  private hideOtherVisibleViews(enteringViewItem: ViewItem, leavingViewItem: ViewItem | undefined): void {
    if (leavingViewItem?.ionPageElement) {
      return;
    }

    const enteringRoutePath = enteringViewItem.reactElement?.props?.path as string | undefined;
    const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
    for (const viewItem of allViewsInOutlet) {
      if (viewItem === enteringViewItem) {
        continue;
      }
      if (!viewItem.mount || !viewItem.ionPageElement || !isViewVisible(viewItem.ionPageElement)) {
        continue;
      }
      // Don't hide container routes when entering a container route
      // (e.g., /tabs/* and /settings/* coexist for tab switching).
      const viewRoutePath = viewItem.reactElement?.props?.path as string | undefined;
      if (viewRoutePath?.endsWith('/*') && enteringRoutePath?.endsWith('/*')) {
        continue;
      }
      hideIonPageElement(viewItem.ionPageElement);
    }
  }

  /**
   * Determines whether to skip the transition animation and, if so, immediately
   * hides the leaving view with inline `visibility:hidden`.
   *
   * Skips transitions only for outlets nested inside a parent IonPage's content
   * area (i.e., an ion-content sits between the outlet and the .ion-page). These
   * outlets render child pages inside a parent page's scrollable area, and the MD
   * animation shows both entering and leaving pages simultaneously — causing text
   * overlap and nested scrollbars. Standard page-level outlets (tabs, routing,
   * swipe-to-go-back) animate normally even though they sit inside a framework-
   * managed .ion-page wrapper from the parent outlet's view stack.
   *
   * Uses inline visibility:hidden rather than ion-page-hidden class because
   * core's beforeTransition() removes ion-page-hidden via setPageHidden().
   * Inline visibility:hidden survives that removal, keeping the page hidden
   * until React unmounts it after ionViewDidLeave fires. Unlike display:none,
   * visibility:hidden preserves element geometry so commit() animations
   * can resolve normally.
   */
  private applySkipAnimationIfNeeded(enteringViewItem: ViewItem, leavingViewItem: ViewItem | undefined): boolean {
    // Only skip for outlets genuinely nested inside a page's content area.
    // Walk from the outlet up to the nearest .ion-page; if an ion-content
    // sits in between, the outlet is inside scrollable page content and
    // animating would cause overlapping pages with duplicate scrollbars.
    let isInsidePageContent = false;
    let el: HTMLElement | null = this.routerOutletElement?.parentElement ?? null;
    while (el) {
      if (el.classList.contains('ion-page')) break;
      if (el.tagName === 'ION-CONTENT') {
        isInsidePageContent = true;
        break;
      }
      el = el.parentElement;
    }

    const shouldSkip = isInsidePageContent && !!leavingViewItem && enteringViewItem !== leavingViewItem;

    if (shouldSkip && leavingViewItem?.ionPageElement) {
      leavingViewItem.ionPageElement.style.setProperty('visibility', 'hidden');
      leavingViewItem.ionPageElement.setAttribute('aria-hidden', 'true');
    }

    return shouldSkip;
  }

  /**
   * Handles entering view with no ion-page element yet (waiting for render).
   */
  private handleWaitingForIonPage(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem: ViewItem | undefined,
    shouldUnmountLeavingViewItem: boolean
  ): void {
    const enteringRouteElement = enteringViewItem.reactElement?.props?.element;

    // Handle Navigate components (they never render an IonPage)
    if (isNavigateElement(enteringRouteElement)) {
      this.waitingForIonPage = false;
      if (this.ionPageWaitTimeout) {
        clearTimeout(this.ionPageWaitTimeout);
        this.ionPageWaitTimeout = undefined;
      }
      this.pendingPageTransition = false;

      // Hide ALL other visible views in this outlet for Navigate redirects.
      // Same rationale as the timeout path: intermediate redirects can shift
      // the leaving view reference, leaving the original page visible.
      const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
      allViewsInOutlet.forEach((viewItem) => {
        if (viewItem.id !== enteringViewItem.id && viewItem.ionPageElement) {
          hideIonPageElement(viewItem.ionPageElement);
        }
      });

      // Don't unmount if entering and leaving are the same view item
      if (shouldUnmountLeavingViewItem && leavingViewItem && enteringViewItem !== leavingViewItem) {
        const shouldPreserveLeavingView =
          routeInfo.routeAction === 'pop' && isViewItemPreservableOnPop(leavingViewItem);
        if (routeInfo.routeAction !== 'replace' && !shouldPreserveLeavingView) {
          leavingViewItem.mount = false;
        } else if (shouldPreserveLeavingView) {
          this.preservedViewItems.add(leavingViewItem);
        }
        this.handleLeavingViewUnmount(routeInfo, enteringViewItem, leavingViewItem);
      }

      this.cleanupPreservedViewsOnPush(routeInfo, enteringViewItem, leavingViewItem);

      this.forceUpdate();
      return;
    }

    // Do not hide the leaving view here - wait until the entering view is ready.
    // Hiding the leaving view while the entering view is still mounting causes a flash
    // where both views are hidden/invisible simultaneously.
    // The leaving view will be hidden in transitionPage() after the entering view is visible.

    this.waitingForIonPage = true;

    if (this.ionPageWaitTimeout) {
      clearTimeout(this.ionPageWaitTimeout);
    }

    this.ionPageWaitTimeout = setTimeout(() => {
      this.ionPageWaitTimeout = undefined;

      if (!this.waitingForIonPage) {
        return;
      }
      this.waitingForIonPage = false;

      const latestEnteringView = this.context.findViewItemByRouteInfo(routeInfo, this.id) ?? enteringViewItem;
      const latestLeavingView = this.context.findLeavingViewItemByRouteInfo(routeInfo, this.id) ?? leavingViewItem;

      if (latestEnteringView?.ionPageElement) {
        const shouldSkipAnimation = this.applySkipAnimationIfNeeded(latestEnteringView, latestLeavingView ?? undefined);
        this.transitionPage(
          routeInfo,
          latestEnteringView,
          latestLeavingView ?? undefined,
          undefined,
          false,
          shouldSkipAnimation
        );

        if (shouldUnmountLeavingViewItem && latestLeavingView && latestEnteringView !== latestLeavingView) {
          const shouldPreserveLeavingView =
            routeInfo.routeAction === 'pop' && isViewItemPreservableOnPop(latestLeavingView);
          if (routeInfo.routeAction !== 'replace' && !shouldPreserveLeavingView) {
            latestLeavingView.mount = false;
          } else if (shouldPreserveLeavingView) {
            this.preservedViewItems.add(latestLeavingView);
          }
          this.handleLeavingViewUnmount(routeInfo, latestEnteringView, latestLeavingView);
        }

        this.cleanupPreservedViewsOnPush(routeInfo, latestEnteringView, latestLeavingView ?? undefined);

        this.forceUpdate();
      } else {
        /**
         * Timeout fired and entering view still has no ionPageElement.
         * This happens for container routes that render nested outlets without a direct IonPage.
         * Hide ALL other visible views in this outlet, not just the computed leaving view.
         * This handles cases where intermediate redirects (e.g., Navigate in nested routes)
         * change the leaving view reference, leaving the original page still visible.
         */
        const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
        allViewsInOutlet.forEach((viewItem) => {
          if (viewItem.id !== latestEnteringView.id && viewItem.ionPageElement) {
            hideIonPageElement(viewItem.ionPageElement);
          }
        });
        this.forceUpdate();

        // Safety net: after forceUpdate triggers a React render cycle, check if
        // any pages in this outlet are stuck with ion-page-invisible. This can
        // happen when view lookup fails (e.g., wildcard-to-index transitions
        // where the view item gets corrupted). The forceUpdate above causes
        // React to render the correct component, but ion-page-invisible may
        // persist if no transition runs for that page.
        setTimeout(() => {
          if (!this._isMounted || !this.routerOutletElement) return;
          const stuckPages = this.routerOutletElement.querySelectorAll(':scope > .ion-page-invisible');
          stuckPages.forEach((page) => {
            page.classList.remove('ion-page-invisible');
          });
        }, ION_PAGE_WAIT_TIMEOUT_MS);
      }
    }, ION_PAGE_WAIT_TIMEOUT_MS);

    this.forceUpdate();
  }

  /**
   * Gets the route info to use for finding views during swipe-to-go-back gestures.
   * This pattern is used in multiple places in setupRouterOutlet.
   */
  private getSwipeBackRouteInfo(): RouteInfo {
    const { routeInfo } = this.props;
    return this.prevProps && this.prevProps.routeInfo.pathname === routeInfo.pushedByRoute
      ? this.prevProps.routeInfo
      : ({ pathname: routeInfo.pushedByRoute || '' } as RouteInfo);
  }

  componentDidMount() {
    this._isMounted = true;
    if (this.routerOutletElement) {
      this.setupRouterOutlet(this.routerOutletElement);
      // Defer to a microtask to avoid calling forceUpdate() synchronously during
      // React 19's reappearLayoutEffects phase, which re-runs componentDidMount
      // without a preceding componentWillUnmount and causes "Maximum update depth exceeded".
      const routeInfo = this.props.routeInfo;
      queueMicrotask(() => {
        if (this._isMounted && this.props.routeInfo.pathname === routeInfo.pathname) {
          this.handlePageTransition(routeInfo);
        }
      });
    }
  }

  componentDidUpdate(prevProps: StackManagerProps) {
    const { pathname } = this.props.routeInfo;
    const { pathname: prevPathname } = prevProps.routeInfo;

    if (pathname !== prevPathname) {
      this.prevProps = prevProps;
      this.handlePageTransition(this.props.routeInfo);
    } else if (this.pendingPageTransition) {
      this.handlePageTransition(this.props.routeInfo);
      this.pendingPageTransition = false;
    }
  }

  componentWillUnmount() {
    this._isMounted = false;

    // Cancel any in-flight transition rAFs
    for (const id of this.transitionRafIds) {
      cancelAnimationFrame(id);
    }
    this.transitionRafIds = [];

    // Disconnect any in-flight MutationObserver from waitForComponentsReady
    if (this.transitionObserver) {
      this.transitionObserver.disconnect();
      this.transitionObserver = undefined;
    }

    if (this.ionPageWaitTimeout) {
      clearTimeout(this.ionPageWaitTimeout);
      this.ionPageWaitTimeout = undefined;
    }
    if (this.outOfScopeUnmountTimeout) {
      clearTimeout(this.outOfScopeUnmountTimeout);
      this.outOfScopeUnmountTimeout = undefined;
    }
    if (this.pendingSwappedInPage) {
      clearTimeout(this.pendingSwappedInPage.timeout);
      this.pendingSwappedInPage = undefined;
    }
    this.waitingForIonPage = false;
    this.preservedViewItems.clear();
    this.clearSwipeRevealedView();

    // Hide all views in this outlet before clearing.
    // This is critical for nested outlets - when the parent component unmounts,
    // the nested outlet's componentDidUpdate won't be called, so we must hide
    // the ion-page elements here to prevent them from remaining visible on top
    // of other content after navigation to a different route.
    const allViewsInOutlet = this.context.getViewItemsForOutlet(this.id);
    allViewsInOutlet.forEach((viewItem) => {
      hideIonPageElement(viewItem.ionPageElement);
    });

    this.context.clearOutlet(this.id);
  }

  /**
   * Sets the transition between pages within this router outlet.
   * This function determines the entering and leaving views based on the
   * provided route information and triggers the appropriate animation.
   * It also handles scenarios like initial loads, back navigation, and
   * navigation to the same view with different parameters.
   *
   * @param routeInfo It contains info about the current route,
   * the previous route, and the action taken (e.g., push, replace).
   *
   * @returns A promise that resolves when the transition is complete.
   * If no transition is needed or if the router outlet isn't ready,
   * the Promise may resolve immediately.
   */
  async handlePageTransition(routeInfo: RouteInfo) {
    // Wait for router outlet to mount
    if (!this.routerOutletElement || !this.routerOutletElement.commit) {
      this.pendingPageTransition = true;
      return;
    }

    // A completed swipe keeps its reveal flag past goBack() so the deactivation scan does
    // not re-hide the page between the gesture ending and the URL settling. Clear it at
    // the start of the transition for the new pathname.
    this.clearSwipeRevealedView();

    // Find entering and leaving view items
    const viewItems = this.findViewItems(routeInfo);
    let enteringViewItem = viewItems.enteringViewItem;
    let leavingViewItem = viewItems.leavingViewItem;

    // Get parent path for nested outlets
    const parentPath = this.getParentPath();

    // Find the matching route element. This is React Router's own ranking of the outlet's
    // routes, so it decides which route owns the pathname.
    const enteringRoute = findRouteByRouteInfo(this.ionRouterOutlet?.props.children, routeInfo, parentPath) as
      | React.ReactElement
      | undefined;

    // The lookup above only matches view items that already exist, so a sibling route with
    // no view item yet never wins there and an over-matching route (splat, index, empty
    // path) comes back for pathnames it does not own. Drop it rather than reusing it,
    // because overwriting its reactElement below would swap its page for the winning
    // route's and unmount it. This has to resolve before shouldUnmountLeavingView and
    // handleRootNavigation, which both branch on the entering view item.
    const matchedRouteProps = enteringViewItem?.routeData?.childProps;
    const matchedAnOverMatchingRoute = isOverMatchingRoute(matchedRouteProps ?? {});
    const routeOwnerDisagrees = enteringRoute !== undefined && enteringRoute.props.path !== matchedRouteProps?.path;

    if (enteringViewItem && matchedAnOverMatchingRoute && routeOwnerDisagrees) {
      enteringViewItem = undefined;
    }

    // A view preserved on pop is kept so the browser's forward button can restore its state.
    // Any other push opens the route anew, as it did before views were preserved, so drop the
    // preserved view and let the route mount a fresh one below.
    if (
      enteringViewItem &&
      routeInfo.routeAction === 'push' &&
      !isBrowserForward(routeInfo) &&
      this.preservedViewItems.has(enteringViewItem)
    ) {
      this.preservedViewItems.delete(enteringViewItem);
      this.context.unMountViewItem(enteringViewItem);
      enteringViewItem = undefined;
    }

    let shouldUnmountLeavingViewItem = this.shouldUnmountLeavingView(routeInfo, enteringViewItem, leavingViewItem);

    // Handle out-of-scope outlet (route outside mount path)
    if (this.handleOutOfScopeOutlet(routeInfo)) {
      return;
    }

    // Handle root navigation: unmount all non-entering views
    if (routeInfo.routeDirection === 'root') {
      this.handleRootNavigation(enteringViewItem);
      leavingViewItem = undefined;
      shouldUnmountLeavingViewItem = false;
    }

    // Clear any pending out-of-scope unmount timeout
    if (this.outOfScopeUnmountTimeout) {
      clearTimeout(this.outOfScopeUnmountTimeout);
      this.outOfScopeUnmountTimeout = undefined;
    }

    // Handle nested outlet with relative routes but no valid parent path
    if (this.handleOutOfContextNestedOutlet(parentPath, leavingViewItem)) {
      return;
    }

    // Handle nested outlet with no matching route
    if (this.handleNoMatchingRoute(enteringRoute, enteringViewItem, leavingViewItem)) {
      return;
    }

    // Create or update the entering view item
    if (enteringViewItem && enteringRoute) {
      enteringViewItem.reactElement = enteringRoute;
    } else if (enteringRoute) {
      enteringViewItem = this.context.createViewItem(this.id, enteringRoute, routeInfo);
      this.context.addViewItem(enteringViewItem);
    }

    // Handle transition based on ion-page element availability
    // Check if the ionPageElement is still in the document.
    // If the view was previously unmounted (mount=false), the ViewLifeCycleManager
    // removes the React component from the tree, which removes the IonPage from the DOM.
    // The ionPageElement reference becomes stale and we need to wait for a new one.
    const ionPageIsInDocument =
      enteringViewItem?.ionPageElement && document.body.contains(enteringViewItem.ionPageElement);

    if (enteringViewItem && ionPageIsInDocument) {
      // Clear waiting state
      if (this.waitingForIonPage) {
        this.waitingForIonPage = false;
      }
      if (this.ionPageWaitTimeout) {
        clearTimeout(this.ionPageWaitTimeout);
        this.ionPageWaitTimeout = undefined;
      }

      this.handleReadyEnteringView(routeInfo, enteringViewItem, leavingViewItem, shouldUnmountLeavingViewItem);
    } else if (enteringViewItem && !ionPageIsInDocument) {
      // Wait for ion-page to mount
      // This handles both: no ionPageElement, or stale ionPageElement (not in document)
      // Clear stale reference if the element is no longer in the document
      if (enteringViewItem.ionPageElement && !document.body.contains(enteringViewItem.ionPageElement)) {
        enteringViewItem.ionPageElement = undefined;
      }
      // Ensure the view is marked as mounted so ViewLifeCycleManager renders the IonPage
      if (!enteringViewItem.mount) {
        enteringViewItem.mount = true;
      }
      this.handleWaitingForIonPage(routeInfo, enteringViewItem, leavingViewItem, shouldUnmountLeavingViewItem);
      return;
    } else if (!enteringViewItem && !enteringRoute) {
      // No view or route found - likely leaving to another outlet
      if (leavingViewItem) {
        hideIonPageElement(leavingViewItem.ionPageElement);
        const shouldPreserveLeavingView =
          routeInfo.routeAction === 'pop' && isViewItemPreservableOnPop(leavingViewItem);
        if (shouldUnmountLeavingViewItem && !shouldPreserveLeavingView) {
          leavingViewItem.mount = false;
        } else if (shouldUnmountLeavingViewItem && shouldPreserveLeavingView) {
          this.preservedViewItems.add(leavingViewItem);
        }
      }
    }

    this.forceUpdate();
  }

  /**
   * Registers an `<IonPage>` DOM element with the `StackManager`.
   * This is called when `<IonPage>` has been mounted.
   *
   * @param page The element of the rendered `<IonPage>`.
   * @param routeInfo The route information that associates with `<IonPage>`.
   * @param ownerViewItem The view item that rendered `<IonPage>`, if known.
   */
  registerIonPage(page: HTMLElement, routeInfo: RouteInfo, ownerViewItem?: ViewItem) {
    /**
     * DO NOT remove ion-page-invisible here.
     *
     * PageManager's ref callback adds ion-page-invisible synchronously to prevent flash.
     * At this point, the <IonPage> div exists but its CHILDREN (header, toolbar, menu-button)
     * have NOT rendered yet. If we remove ion-page-invisible now, the page becomes visible
     * with empty/incomplete content, causing a flicker (especially for ion-menu-button which
     * starts with menu-button-hidden class).
     *
     * Instead, let transitionPage handle visibility AFTER waiting for components to be ready.
     * This ensures the page only becomes visible when its content is fully rendered.
     */
    this.waitingForIonPage = false;
    if (this.ionPageWaitTimeout) {
      clearTimeout(this.ionPageWaitTimeout);
      this.ionPageWaitTimeout = undefined;
    }
    this.pendingPageTransition = false;

    const pathView = this.context.findViewItemByRouteInfo(routeInfo, this.id);
    /**
     * The lookup can use a stale pathname (see `ViewStackContextProvider`), so
     * prefer the view that rendered the page when the two disagree.
     */
    const foundView =
      pathView && ownerViewItem?.outletId === this.id && pathView !== ownerViewItem ? ownerViewItem : pathView;

    if (foundView) {
      const oldPageElement = foundView.ionPageElement;

      /**
       * FIX for issue #28878: Reject orphaned IonPage registrations.
       *
       * When a component conditionally renders different IonPages (e.g., list vs empty state)
       * using React keys, and state changes simultaneously with navigation, the new IonPage
       * tries to register for a route we're navigating away from. This creates a stale view.
       *
       * Only reject if both pageIds exist and differ, to allow nested outlet registrations.
       */
      if (this.shouldRejectOrphanedPage(page, oldPageElement, routeInfo)) {
        this.hideAndRemoveOrphanedPage(page);
        return;
      }

      /**
       * Don't let a nested element (e.g., ion-router-outlet with ionPage prop)
       * override an existing IonPage registration when the existing element is
       * an ancestor of the new one. This ensures ionPageElement always points
       * to the outermost IonPage, which is needed to properly hide the entire
       * page during back navigation (not just the inner outlet).
       */
      if (oldPageElement && oldPageElement !== page && oldPageElement.isConnected && oldPageElement.contains(page)) {
        return;
      }

      foundView.ionPageElement = page;
      foundView.ionRoute = true;

      /**
       * React 18 will unmount and remount IonPage
       * elements in development mode when using createRoot.
       * This can cause duplicate page transitions to occur.
       */
      if (oldPageElement === page) {
        return;
      }
    }
    this.handlePageTransition(routeInfo);
  }

  /**
   * Checks if a new IonPage should be rejected (component re-rendered while navigating away).
   */
  private shouldRejectOrphanedPage(
    newPage: HTMLElement,
    oldPageElement: HTMLElement | undefined,
    routeInfo: RouteInfo
  ): boolean {
    if (!oldPageElement || oldPageElement === newPage) {
      return false;
    }

    const newPageId = newPage.getAttribute('data-pageid');
    const oldPageId = oldPageElement.getAttribute('data-pageid');

    if (!newPageId || !oldPageId || newPageId === oldPageId) {
      return false;
    }

    return this.props.routeInfo.pathname !== routeInfo.pathname;
  }

  private hideAndRemoveOrphanedPage(page: HTMLElement): void {
    page.classList.add('ion-page-hidden');
    page.setAttribute('aria-hidden', 'true');

    setTimeout(() => {
      if (page.parentElement) {
        page.remove();
      }
    }, VIEW_UNMOUNT_DELAY_MS);
  }

  /**
   * Dismisses every presented Ionic overlay in the document. Core moves overlays
   * to ion-app when presented, so they are no longer descendants of this outlet
   * and stay visible even after the outlet is hidden, blocking the entering view.
   *
   * Scope is document-wide because the original outlet-to-overlay DOM linkage is
   * lost after presentation. Overlays without a trackable presenting element
   * cannot be safely attributed to a specific outlet.
   */
  private dismissPresentedOverlays(): void {
    type PresentedOverlay =
      | HTMLIonModalElement
      | HTMLIonPopoverElement
      | HTMLIonActionSheetElement
      | HTMLIonAlertElement
      | HTMLIonLoadingElement;
    // Matches the overlay set tracked by core's getPresentedOverlays (see
    // core/src/utils/overlays.ts). An overlay is "presented" when it lacks the
    // `overlay-hidden` class.
    const overlaySelector = 'ion-modal, ion-popover, ion-action-sheet, ion-alert, ion-loading';
    document.querySelectorAll<PresentedOverlay>(overlaySelector).forEach((overlay) => {
      if (overlay.classList.contains('overlay-hidden') || typeof overlay.dismiss !== 'function') {
        return;
      }
      overlay.dismiss().catch(() => {
        /* Overlay may already be dismissing or its canDismiss guard may block it. */
      });
    });
  }

  /**
   * Resolves the entering view for a swipe-back gesture.
   *
   * Prefers a view owned by this outlet. Falls back to searching all outlets only
   * when the candidate's ion-page element is a descendant of this outlet. Without
   * the containment guard, a nested child outlet can claim ownership of a sibling
   * outlet's view, running the swipe gesture on the wrong router outlet.
   */
  private findEnteringViewForSwipe(swipeBackRouteInfo: RouteInfo): ViewItem | undefined {
    const enteringViewItem = this.context.findViewItemByRouteInfo(swipeBackRouteInfo, this.id, false);
    if (enteringViewItem) {
      return enteringViewItem;
    }
    const candidate = this.context.findViewItemByRouteInfo(swipeBackRouteInfo, undefined, false);
    if (candidate?.ionPageElement && this.routerOutletElement?.contains(candidate.ionPageElement)) {
      return candidate;
    }
    return undefined;
  }

  /**
   * Configures swipe-to-go-back gesture for the router outlet.
   */
  async setupRouterOutlet(routerOutlet: HTMLIonRouterOutletElement) {
    const canStart = () => {
      const { routeInfo } = this.props;
      const swipeBackRouteInfo = this.getSwipeBackRouteInfo();
      const enteringViewItem = this.findEnteringViewForSwipe(swipeBackRouteInfo);
      const leavingViewItem = this.context.findViewItemByRouteInfo(routeInfo, this.id, false);

      // View might have mount=false but ionPageElement still in DOM
      const ionPageInDocument = Boolean(
        enteringViewItem?.ionPageElement && document.body.contains(enteringViewItem.ionPageElement)
      );

      // A splat consumes whatever is left of the pathname, so its match resolves to the whole
      // current pathname and comparing pathnames can't tell a container page underneath a
      // pushed sibling from the page being left. Compare the view items instead, like onEnd
      // does. Without a leaving view onStart skips the transition, so reject that here too.
      const canStartSwipe =
        !!enteringViewItem &&
        !!leavingViewItem &&
        (enteringViewItem.mount || ionPageInDocument) &&
        enteringViewItem !== leavingViewItem;

      debug('SwipeBackCanStart', () => ({
        outletId: this.id,
        routePathname: routeInfo.pathname,
        swipeBackPathname: swipeBackRouteInfo?.pathname,
        enteringViewId: enteringViewItem?.id,
        enteringViewPath: enteringViewItem?.reactElement?.props?.path,
        enteringMount: enteringViewItem?.mount,
        ionPageInDocument,
        leavingViewId: leavingViewItem?.id,
        canStartSwipe,
      }));

      return canStartSwipe;
    };

    const onStart = async () => {
      // Core skips onEnd when an animated swipe ends without a progress animation, so a
      // previous gesture can leave its mark behind. Drop any stale one before marking.
      this.clearSwipeRevealedView();

      const { routeInfo } = this.props;
      const swipeBackRouteInfo = this.getSwipeBackRouteInfo();
      const enteringViewItem = this.findEnteringViewForSwipe(swipeBackRouteInfo);
      const leavingViewItem = this.context.findViewItemByRouteInfo(routeInfo, this.id, false);

      debug('SwipeBackOnStart:entry', () => ({
        outletId: this.id,
        routePathname: routeInfo.pathname,
        swipeBackPathname: swipeBackRouteInfo?.pathname,
        enteringViewId: enteringViewItem?.id,
        enteringViewPath: enteringViewItem?.reactElement?.props?.path,
        enteringMount: enteringViewItem?.mount,
        hasEnteringIonPageElement: !!enteringViewItem?.ionPageElement,
        leavingViewId: leavingViewItem?.id,
      }));

      // Ensure the entering view is mounted so React keeps rendering it during the gesture.
      // This is important when the view was previously marked for unmount but its
      // ionPageElement is still in the DOM.
      if (enteringViewItem && !enteringViewItem.mount) {
        enteringViewItem.mount = true;
      }

      // Reveal synchronously. `transitionPage` defers this behind async commit,
      // but the gesture's first progress frame fires in the same tick as onStart,
      // so an async reveal leaves the entering page hidden until the next frame.
      revealIonPageForSwipeBack(enteringViewItem?.ionPageElement);

      // When the gesture starts, kick off a transition controlled via swipe gesture
      if (enteringViewItem && leavingViewItem) {
        // Without a leaving view there is no progress animation, and core skips
        // swipeHandler.onEnd for an animated swipe without one, so nothing would clear the
        // mark until the next transition.
        markSwipeRevealed(enteringViewItem);
        this.swipeRevealedViewItem = enteringViewItem;

        await this.transitionPage(routeInfo, enteringViewItem, leavingViewItem, 'back', true);
      }

      debug('SwipeBackOnStart:exit', () => ({
        outletId: this.id,
        enteringFinalComputedDisplay: enteringViewItem?.ionPageElement
          ? getComputedStyle(enteringViewItem.ionPageElement).display
          : null,
        enteringFinalInlineDisplay: enteringViewItem?.ionPageElement?.style.display ?? null,
        enteringFinalHiddenClass: enteringViewItem?.ionPageElement?.classList.contains('ion-page-hidden') ?? null,
      }));

      return Promise.resolve();
    };

    const onEnd = (shouldContinue: boolean) => {
      if (shouldContinue) {
        // User finished the swipe gesture, so complete the back navigation
        this.skipTransition = true;
        this.context.goBack();
      } else {
        // Swipe gesture was aborted - re-hide the page that was going to enter
        const { routeInfo } = this.props;
        const swipeBackRouteInfo = this.getSwipeBackRouteInfo();
        const enteringViewItem = this.findEnteringViewForSwipe(swipeBackRouteInfo);
        const leavingViewItem = this.context.findViewItemByRouteInfo(routeInfo, this.id, false);

        this.clearSwipeRevealedView();

        // Don't hide if entering and leaving are the same (parameterized route edge case)
        if (enteringViewItem !== leavingViewItem && enteringViewItem?.ionPageElement !== undefined) {
          hideIonPageElement(enteringViewItem.ionPageElement);
        }
      }
    };

    routerOutlet.swipeHandler = {
      canStart,
      onStart,
      onEnd,
    };
  }

  /**
   * Animates the transition between the entering and leaving pages within the
   * router outlet.
   *
   * @param routeInfo Info about the current route.
   * @param enteringViewItem The view item that is entering.
   * @param leavingViewItem The view item that is leaving.
   * @param direction The direction of the transition.
   * @param progressAnimation Indicates if the transition is part of a
   * gesture controlled animation (e.g., swipe to go back).
   * Defaults to `false`.
   * @param skipAnimation When true, forces `duration: 0` so the page
   * swap is instant (no visible animation). Used for ionPage outlets
   * and back navigations that unmount the leaving view to prevent
   * overlapping content during the transition. Defaults to `false`.
   */
  async transitionPage(
    routeInfo: RouteInfo,
    enteringViewItem: ViewItem,
    leavingViewItem?: ViewItem,
    direction?: 'forward' | 'back',
    progressAnimation = false,
    skipAnimation = false
  ) {
    const myGeneration = ++this.transitionGeneration;

    const routerOutlet = this.routerOutletElement!;

    const routeInfoFallbackDirection =
      routeInfo.routeDirection === 'none' || routeInfo.routeDirection === 'root' ? undefined : routeInfo.routeDirection;
    const directionToUse = direction ?? routeInfoFallbackDirection;

    /**
     * The cases where we pass `commit()` a duration of 0. It's a function so each
     * caller reads `skipTransition` as of when it runs, since the swipe gesture can
     * set it after we get here.
     */
    const isInstantCommit = () => this.skipTransition || skipAnimation || directionToUse === undefined;

    /**
     * Whether `commit()` will run an animation. Mirrors the check in core's
     * `router-outlet.tsx`, so keep the two in sync: an instant commit never
     * animates, and otherwise the outlet's `animated` prop and the global
     * `animated` config both have to allow it (`ionic:_testing` turns it off).
     */
    const willCommitAnimate = () => {
      if (isInstantCommit()) {
        return false;
      }

      const config = getConfig();
      return !!routerOutlet.animated && (config ? config.getBoolean('animated', true) : true);
    };

    const runCommit = async (enteringEl: HTMLElement, leavingEl?: HTMLElement) => {
      const skipTransition = this.skipTransition;
      const commitDuration = isInstantCommit() ? 0 : undefined;

      /**
       * If the transition was handled
       * via the swipe to go back gesture,
       * then we do not want to perform
       * another transition.
       *
       * We skip adding ion-page or ion-page-invisible
       * because the entering view already exists in the DOM.
       * If we added the classes, there would be a flicker where
       * the view would be briefly hidden.
       */
      if (skipTransition) {
        /**
         * We need to reset skipTransition before
         * we call routerOutlet.commit otherwise
         * the transition triggered by the swipe
         * to go back gesture would reset it. In
         * that case you would see a duplicate
         * transition triggered by handlePageTransition
         * in componentDidUpdate.
         */
        this.skipTransition = false;
      } else {
        enteringEl.classList.add('ion-page');
        /**
         * Only add ion-page-invisible if the element is not already visible.
         * During tab switches, the container page (e.g., TabContext wrapper) is
         * already visible and should remain so. Adding ion-page-invisible would
         * cause a flash where the visible page briefly becomes invisible.
         */
        if (!isViewVisible(enteringEl)) {
          enteringEl.classList.add('ion-page-invisible');
        }
      }

      // Race commit against a timeout to recover from hangs
      const commitPromise = routerOutlet.commit(enteringEl, leavingEl, {
        duration: commitDuration,
        direction: directionToUse,
        showGoBack: !!routeInfo.pushedByRoute,
        progressAnimation,
        animationBuilder: routeInfo.routeAnimation,
      });

      const timeoutMs = 5000;
      const timeoutPromise = new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), timeoutMs));
      this.committingElement = enteringEl;
      const result = await Promise.race([commitPromise.then(() => 'done' as const), timeoutPromise]);
      if (this.committingElement === enteringEl) {
        this.committingElement = undefined;
      }
      if (this.pendingCanGoBack?.element === enteringEl) {
        enteringEl.classList.toggle('can-go-back', this.pendingCanGoBack.canGoBack);
        this.pendingCanGoBack = undefined;
      }

      // Bail out if the component unmounted during the commit animation
      if (!this._isMounted) return;

      if (result === 'timeout') {
        // Force entering page visible even though commit hung
        enteringEl.classList.remove('ion-page-invisible');
      }

      /**
       * If a newer transitionPage call ran while this commit was in-flight (e.g., a tab
       * switch fired during a forward animation), the core commit may have applied
       * ion-page-hidden to leavingEl even though the newer transition already made it
       * visible. Undo that stale hide so the newer transition's DOM state wins.
       */
      if (myGeneration !== this.transitionGeneration && leavingEl && leavingEl === this.transitionEnteringElement) {
        showIonPageElement(leavingEl);
      }

      /**
       * Same idea for enteringEl: if a newer transition showed a different
       * page, the core commit just made this stale page visible again. A
       * redirect mid-transition would otherwise leave it on top.
       */
      if (myGeneration !== this.transitionGeneration && enteringEl !== this.transitionEnteringElement) {
        hideIonPageElement(enteringEl);
      }

      if (!progressAnimation) {
        enteringEl.classList.remove('ion-page-invisible');
      }
    };

    if (enteringViewItem && enteringViewItem.ionPageElement && this.routerOutletElement) {
      this.transitionEnteringElement = enteringViewItem.ionPageElement;

      // This commit fires the enter events, so a deferred dispatch for the same page would repeat them.
      if (this.pendingSwappedInPage?.element === enteringViewItem.ionPageElement) {
        clearTimeout(this.pendingSwappedInPage.timeout);
        this.pendingSwappedInPage = undefined;
      }

      if (leavingViewItem && leavingViewItem.ionPageElement && enteringViewItem === leavingViewItem) {
        // Clone page for same-view transitions (e.g., /user/1 → /user/2)
        const match = matchComponent(leavingViewItem.reactElement, routeInfo.pathname, undefined, this.outletMountPath);
        if (match && willCommitAnimate()) {
          const newLeavingElement = clonePageElement(leavingViewItem.ionPageElement.outerHTML);
          if (newLeavingElement) {
            this.routerOutletElement.appendChild(newLeavingElement);
            await runCommit(enteringViewItem.ionPageElement, newLeavingElement);
            /**
             * The outlet ref can be null here if the outlet unmounted or a
             * Suspense fallback hid it during the animation.
             */
            newLeavingElement.remove();
          }
        } else {
          /**
           * Either the route no longer matches (e.g., /user/1 → /settings), or
           * nothing will animate, so the clone would duplicate the page in the
           * DOM for no benefit.
           */
          await runCommit(enteringViewItem.ionPageElement, undefined);
        }
      } else {
        const leavingEl = leavingViewItem?.ionPageElement;
        // For non-animated transitions, don't pass leaving element to commit() to avoid
        // flicker caused by commit() briefly unhiding the leaving page
        const isNonAnimatedTransition = directionToUse === undefined && !progressAnimation;

        if (isNonAnimatedTransition && leavingEl) {
          /**
           * Skip commit() for non-animated transitions (like tab switches).
           * commit() runs animation logic that can cause intermediate paints
           * even with duration: 0. Instead, swap visibility synchronously.
           *
           * Synchronous DOM class changes are batched into a single browser
           * paint, so there's no gap frame where neither page is visible and
           * no overlap frame where both pages are visible.
           */
          const enteringEl = enteringViewItem.ionPageElement;

          // Ensure entering element has proper base classes
          enteringEl.classList.add('ion-page');

          // Clear ALL hidden state from entering element. showIonPageElement
          // removes visibility:hidden (from applySkipAnimationIfNeeded),
          // ion-page-hidden, and aria-hidden in one call.
          showIonPageElement(enteringEl);

          // Handle can-go-back class since we're skipping commit() which normally sets this
          if (routeInfo.pushedByRoute) {
            enteringEl.classList.add('can-go-back');
          } else {
            enteringEl.classList.remove('can-go-back');
          }

          /**
           * Wait for components to be ready. Menu buttons start hidden (menu-button-hidden)
           * and become visible after componentDidLoad. Wait for hydration and visibility.
           */
          const waitForComponentsReady = () => {
            return new Promise<void>((resolve) => {
              const checkReady = () => {
                const ionicComponents = enteringEl.querySelectorAll(
                  'ion-header, ion-toolbar, ion-buttons, ion-menu-button, ion-title, ion-content'
                );
                const allHydrated = Array.from(ionicComponents).every((el) => el.classList.contains('hydrated'));

                const menuButtons = enteringEl.querySelectorAll('ion-menu-button');
                const menuButtonsReady = Array.from(menuButtons).every(
                  (el) => !el.classList.contains('menu-button-hidden')
                );

                return allHydrated && menuButtonsReady;
              };

              if (checkReady()) {
                resolve();
                return;
              }

              let resolved = false;
              const observer = new MutationObserver(() => {
                if (!resolved && checkReady()) {
                  resolved = true;
                  observer.disconnect();
                  if (this.transitionObserver === observer) {
                    this.transitionObserver = undefined;
                  }
                  resolve();
                }
              });

              // Disconnect any previous observer before tracking the new one
              if (this.transitionObserver) {
                this.transitionObserver.disconnect();
              }
              this.transitionObserver = observer;

              observer.observe(enteringEl, {
                subtree: true,
                attributes: true,
                attributeFilter: ['class'],
              });

              setTimeout(() => {
                if (!resolved) {
                  resolved = true;
                  observer.disconnect();
                  if (this.transitionObserver === observer) {
                    this.transitionObserver = undefined;
                  }
                  resolve();
                }
              }, 100);
            });
          };

          await waitForComponentsReady();

          // Bail out if the component unmounted during waitForComponentsReady
          if (!this._isMounted) return;

          const isCurrent = myGeneration === this.transitionGeneration;
          // A page the newest transition is entering is not leaving after all.
          const isLeaving = isCurrent || leavingEl !== this.transitionEnteringElement;
          // Already hidden means the leave events have fired. This checks the class rather
          // than `isViewVisible` because a nested outlet marks its leaving page
          // `visibility: hidden` before we get here and still needs `ionViewDidLeave`.
          const announceLeaving = isLeaving && !leavingEl.classList.contains('ion-page-hidden');

          /**
           * Dispatch the lifecycle events, since we skipped `commit()`. Only the
           * newest transition fires the entering events, and the class swap follows
           * all four so the ordering matches core's `transition()`.
           *
           * These run after `waitForComponentsReady` because on a first mount the
           * page has not attached its listeners yet.
           */
          if (announceLeaving) {
            dispatchLifecycleEvent(leavingEl, LIFECYCLE_WILL_LEAVE);
          }
          if (isCurrent) {
            dispatchLifecycleEvent(enteringEl, LIFECYCLE_WILL_ENTER);
            dispatchLifecycleEvent(enteringEl, LIFECYCLE_DID_ENTER);
          }
          if (announceLeaving) {
            dispatchLifecycleEvent(leavingEl, LIFECYCLE_DID_LEAVE);
          }

          // Swap visibility synchronously - show entering, hide leaving
          enteringEl.classList.remove('ion-page-invisible');
          if (isLeaving) {
            leavingEl.classList.add('ion-page-hidden');
            leavingEl.setAttribute('aria-hidden', 'true');
          }
        } else {
          await runCommit(enteringViewItem.ionPageElement, leavingEl);
          if (leavingEl && !progressAnimation) {
            // Skip hiding if a newer transition already made leavingEl the entering view
            // runCommit's generation check has already restored its visibility in that case
            if (myGeneration === this.transitionGeneration || leavingEl !== this.transitionEnteringElement) {
              leavingEl.classList.add('ion-page-hidden');
              leavingEl.setAttribute('aria-hidden', 'true');
            }
          }
        }
      }
    }
  }

  render() {
    const { children } = this.props;
    const ionRouterOutlet = React.Children.only(children) as React.ReactElement;
    // Store reference for use in getParentPath() and handlePageTransition()
    this.ionRouterOutlet = ionRouterOutlet;

    return (
      <RouteContext.Consumer>
        {(parentContext) => {
          // Derive the outlet's mount path from React Router's matched route context.
          // This eliminates the need for heuristic-based mount path discovery in
          // computeParentPath, since React Router already knows the matched base path.
          const parentMatches = parentContext?.matches as { pathnameBase: string }[] | undefined;
          const parentPathnameBase =
            parentMatches && parentMatches.length > 0
              ? parentMatches[parentMatches.length - 1].pathnameBase
              : undefined;

          // Derive isRootOutlet from RouteContext: empty matches means root.
          this.isRootOutlet = !parentMatches || parentMatches.length === 0;

          // Seed StackManager's mount path from the parent route context
          if (parentPathnameBase && !this.outletMountPath) {
            this.outletMountPath = parentPathnameBase;
          }

          const components = this.context.getChildrenToRender(
            this.id,
            this.ionRouterOutlet!,
            this.props.routeInfo,
            () => {
              // Callback triggers re-render when view items are modified during getChildrenToRender
              this.forceUpdate();
            },
            parentPathnameBase
          );

          return (
            <StackContext.Provider value={this.stackContextValue}>
              {React.cloneElement(
                ionRouterOutlet as any,
                {
                  ref: (node: HTMLIonRouterOutletElement) => {
                    if (ionRouterOutlet.props.setRef) {
                      // Needed to handle external refs from devs.
                      ionRouterOutlet.props.setRef(node);
                    }
                    if (ionRouterOutlet.props.forwardedRef) {
                      // Needed to handle external refs from devs.
                      ionRouterOutlet.props.forwardedRef.current = node;
                    }
                    this.routerOutletElement = node;
                    const { ref } = ionRouterOutlet as any;
                    // Check for legacy refs.
                    if (typeof ref === 'function') {
                      ref(node);
                    }
                  },
                },
                components
              )}
            </StackContext.Provider>
          );
        }}
      </RouteContext.Consumer>
    );
  }

  static get contextType() {
    return RouteManagerContext;
  }
}

export default StackManager;

/**
 * Converts React Route elements to RouteObject format for use with matchRoutes().
 * Filters out pathless routes (which are handled by fallback logic separately).
 *
 * When a basename is provided, absolute route paths are relativized by stripping
 * the basename prefix. This is necessary because matchRoutes() strips the basename
 * from the LOCATION pathname but not from route paths — absolute paths must be
 * made relative to the basename for matching to work correctly.
 *
 * @param routeChildren The flat array of Route/IonRoute elements from the outlet.
 * @param basename The resolved parent path (without trailing slash or `/*`) used to relativize absolute paths.
 */
function routeElementsToRouteObjects(routeChildren: React.ReactElement[], basename?: string): RouteObject[] {
  return routeChildren
    .filter((child) => child.props.path != null || child.props.index)
    .map((child): RouteObject => {
      const handle = { _element: child };
      let path = child.props.path as string | undefined;

      // Relativize absolute paths by stripping the basename prefix
      if (path && path.startsWith('/') && basename) {
        if (path === basename) {
          path = '';
        } else if (path.startsWith(basename + '/')) {
          path = path.slice(basename.length + 1);
        }
      }

      if (child.props.index) {
        return {
          index: true,
          handle,
          caseSensitive: child.props.caseSensitive || undefined,
        };
      }
      return {
        path,
        handle,
        caseSensitive: child.props.caseSensitive || undefined,
      };
    });
}

/**
 * Finds the `<Route />` node matching the current route info.
 * If no `<Route />` can be matched, a fallback node is returned.
 * Routes are prioritized by specificity (most specific first).
 *
 * @param node The root node to search for `<Route />` nodes.
 * @param routeInfo The route information to match against.
 * @param parentPath The parent path that was matched by the parent outlet (for nested routing)
 */
function findRouteByRouteInfo(node: React.ReactNode, routeInfo: RouteInfo, parentPath?: string) {
  let matchedNode: React.ReactNode;
  let fallbackNode: React.ReactNode;

  // `<Route />` nodes are rendered inside of a <Routes /> node
  const routesChildren = getRoutesChildren(node) ?? node;

  // Collect all route children
  const routeChildren = React.Children.toArray(routesChildren).filter(
    (child): child is React.ReactElement =>
      React.isValidElement(child) && (child.type === Route || child.type === IonRoute)
  );

  // Delegate route matching to RR6's matchRoutes(), which handles specificity ranking internally.
  const basename = parentPath ? stripTrailingSlash(parentPath.replace('/*', '')) : undefined;
  const routeObjects = routeElementsToRouteObjects(routeChildren, basename);
  const matches = matchRoutes(routeObjects, { pathname: routeInfo.pathname }, basename);

  if (matches && matches.length > 0) {
    const bestMatch = matches[matches.length - 1];
    matchedNode = (bestMatch.route as any).handle?._element ?? undefined;
  }

  // Fallback: try pathless routes, but only if pathname is within scope.
  if (!matchedNode) {
    let pathnameInScope = true;

    if (parentPath) {
      pathnameInScope = isPathnameInScope(routeInfo.pathname, parentPath);
    } else {
      const absolutePathRoutes = routeChildren.filter((r) => r.props.path && r.props.path.startsWith('/'));
      if (absolutePathRoutes.length > 0) {
        const absolutePaths = absolutePathRoutes.map((r) => r.props.path as string);
        const commonPrefix = computeCommonPrefix(absolutePaths);
        if (commonPrefix && commonPrefix !== '/') {
          pathnameInScope = routeInfo.pathname.startsWith(commonPrefix);
        }
      }
    }

    if (pathnameInScope) {
      for (const child of routeChildren) {
        if (!child.props.path) {
          fallbackNode = child;
          break;
        }
      }
    }
  }

  return matchedNode ?? fallbackNode;
}

function matchComponent(node: React.ReactElement, pathname: string, forceExact?: boolean, parentPath?: string) {
  const routePath: string | undefined = node?.props?.path;

  let pathnameToMatch: string;
  if (parentPath && routePath && !routePath.startsWith('/')) {
    // When parent path is known, compute exact relative pathname
    const relative = pathname.startsWith(parentPath) ? pathname.slice(parentPath.length).replace(/^\//, '') : pathname;
    pathnameToMatch = relative;
  } else {
    pathnameToMatch = derivePathnameToMatch(pathname, routePath);
  }

  return matchPath({
    pathname: pathnameToMatch,
    componentProps: {
      ...node.props,
      end: forceExact,
    },
  });
}
