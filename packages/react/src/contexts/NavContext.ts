import type { AnimationBuilder, RouterDirection } from '@ionic/core/components';
import React from 'react';

import type { RouteInfo } from '../models';

// TODO(FW-2959): types

export interface NavContextState {
  getIonRoute: () => any;
  getStackManager: () => any;
  goBack: (route?: string | RouteInfo, animationBuilder?: AnimationBuilder) => void;
  navigate: (
    path: string,
    direction?: RouterDirection | 'none',
    ionRouteAction?: 'push' | 'replace' | 'pop',
    animationBuilder?: AnimationBuilder,
    options?: any,
    tab?: string
  ) => void;
  hasIonicRouter: () => boolean;
  /**
   * Converts an app path to the URL to render in `href`, such as by adding the
   * router's `basename`. Undefined when there is no Ionic router.
   */
  createHref?: (path: string) => string;
  routeInfo?: RouteInfo;
  setCurrentTab: (tab: string, routeInfo: RouteInfo) => void;
  changeTab: (tab: string, path: string, routeOptions?: any) => void;
  resetTab: (tab: string, originalHref: string, originalRouteOptions?: any) => void;
}

export const NavContext = /*@__PURE__*/ React.createContext<NavContextState>({
  getIonRoute: () => undefined,
  getStackManager: () => undefined,
  goBack: (route?: string | RouteInfo) => {
    if (typeof window !== 'undefined') {
      if (typeof route === 'string') {
        window.location.pathname = route;
      } else {
        window.history.back();
      }
    }
  },
  navigate: (path: string) => {
    if (typeof window !== 'undefined') {
      window.location.pathname = path;
    }
  },
  hasIonicRouter: () => false,
  routeInfo: undefined,
  setCurrentTab: () => undefined,
  changeTab: (_tab: string, path: string) => {
    if (typeof window !== 'undefined') {
      window.location.pathname = path;
    }
  },
  resetTab: (_tab: string, path: string) => {
    if (typeof window !== 'undefined') {
      window.location.pathname = path;
    }
  },
});
