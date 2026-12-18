import type { SpinnerTypes } from '../components/spinner/spinner-configs';
import type { TabButtonLayout } from '../components/tab-bar/tab-bar-interface';
import type { AnimationBuilder, Mode } from '../interface';

import type { LogLevel } from './logging';
import type { PlatformConfig } from './platform';

export interface IonicConfig {
  /**
   * When it's set to `false`, disables all animation and transition across the app.
   * Can be useful to make ionic smoother in slow devices, when animations can't run smoothly.
   */
  animated?: boolean;

  /**
   * When it's set to `false`, it disables all material-design ripple-effects across the app.
   * Defaults to `true`.
   */
  rippleEffect?: boolean;

  /**
   * The mode determines which platform styles to use for the whole application.
   */
  mode?: Mode;

  /**
   * Wherever ionic will respond to hardware go back buttons in an Android device.
   * Defaults to `true` when ionic runs in a mobile device.
   */
  hardwareBackButton?: boolean;

  /**
   * Whenever clicking the top status bar should cause the scroll to top in an application.
   * Defaults to `true` when ionic runs in a mobile device.
   */
  statusTap?: boolean;

  /**
   * Whether pressing the already selected tab button should scroll the content
   * of the tab to the top. The content only scrolls when the tab is at its root page.
   * Defaults to `false`.
   */
  tabTap?: boolean;

  /**
   * Overrides the default icon in all `<ion-back-button>` components.
   */
  backButtonIcon?: string;

  /**
   * Overrides the default text in all `<ion-back-button>` components.
   */
  backButtonText?: string;

  /**
   * Overrides the default defaultHref in all `<ion-back-button>` components.
   */
  backButtonDefaultHref?: string;

  /**
   * Overrides the default icon in all `<ion-menu-button>` components.
   */
  menuIcon?: string;

  /**
   * Overrides the default menu type for all `<ion-menu>` components.
   * By default the menu type is chosen based in the app's mode.
   */
  menuType?: string;

  /**
   * Overrides the default spinner in all `<ion-spinner>` components.
   * By default the spinner type is chosen based in the mode (ios or md).
   */
  spinner?: SpinnerTypes;

  /**
   * Overrides the default enableOnOffLabels in all `<ion-toggle>` components.
   */
  toggleOnOffLabels?: boolean;

  /**
   * Overrides the default checked icon in all `<ion-toggle>` components.
   * Only shown when on/off labels are enabled.
   */
  toggleCheckedIcon?: string;

  /**
   * Overrides the default unchecked icon in all `<ion-toggle>` components.
   * Only shown when on/off labels are enabled.
   */
  toggleUncheckedIcon?: string;

  /**
   * Overrides the default spinner for all `ion-loading` overlays, ie. the ones
   * created with `ion-loading-controller`.
   */
  loadingSpinner?: SpinnerTypes | null;

  /**
   * Overrides the default icon in all `<ion-refresh-content>` components.
   */
  refreshingIcon?: string;

  /**
   * Overrides the default spinner type in all `<ion-refresh-content>` components.
   */
  refreshingSpinner?: SpinnerTypes | null;

  /**
   * Overrides the default spinner type in all `<ion-infinite-scroll-content>` components.
   */
  infiniteLoadingSpinner?: SpinnerTypes | null;

  /**
   * Global switch that disables or enables "swipe-to-go-back" gesture across all
   * `ion-nav` in your application.
   */
  swipeBackEnabled?: boolean;

  /**
   * Overrides the default "layout" of all `ion-bar-button` across the whole application.
   */
  tabButtonLayout?: TabButtonLayout;

  /**
   * Overrides the default `duration` for all `ion-toast` components.
   */
  toastDuration?: number;

  /**
   * Overrides the default "animation" of all `ion-nav` and `ion-router-outlet` across the whole application.
   * This prop allows to replace the default transition and provide a custom one that applies to all navigation outlets.
   */
  navAnimation?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-action-sheet`, overriding the default "animation".
   */
  actionSheetEnter?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-alert`, overriding the default "animation".
   */
  alertEnter?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-loading`, overriding the default "animation".
   */
  loadingEnter?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-modal`, overriding the default "animation".
   */
  modalEnter?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-popover`, overriding the default "animation".
   */
  popoverEnter?: AnimationBuilder;

  /**
   * Provides a custom enter animation for all `ion-toast`, overriding the default "animation".
   */
  toastEnter?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-action-sheet`, overriding the default "animation".
   */
  actionSheetLeave?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-alert`, overriding the default "animation".
   */
  alertLeave?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-loading`, overriding the default "animation".
   */
  loadingLeave?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-modal`, overriding the default "animation".
   */
  modalLeave?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-popover`, overriding the default "animation".
   */
  popoverLeave?: AnimationBuilder;

  /**
   * Provides a custom leave animation for all `ion-toast`, overriding the default "animation".
   */
  toastLeave?: AnimationBuilder;

  /**
   * If `true`, Ionic will enable a basic DOM sanitizer on component properties that accept custom HTML.
   */
  sanitizerEnabled?: boolean;

  /**
   * Relevant Components: ion-alert, ion-infinite-scroll-content, ion-loading, ion-refresher-content, ion-toast
   * If `false`, all `innerHTML` usage will be disabled in Ionic, and
   * custom HTML will not be usable in the relevant components.
   * If `true`, all `innerHTML` usage will be enabled in Ionic, and
   * custom HTML will be usable in the relevant components.
   * `innerHTML` usage is disabled by default.
   */
  innerHTMLTemplatesEnabled?: boolean;

  /**
   * Relevant Components: ion-action-sheet, ion-alert, ion-picker-column, ion-refresher, ion-reorder-group, ion-toggle
   * Haptics are the small vibrations a device plays as touch feedback, such as when a toggle is switched.
   * If `false`, Ionic components won't trigger haptics. Defaults to `true`.
   * Components still dispatch `ionHaptic` wherever they would trigger one, so apps can play their own.
   */
  haptics?: boolean;

  /**
   * Overrides the default platform detection methods.
   */
  platform?: PlatformConfig;

  /**
   * @experimental
   * When defined, Ionic will move focus to the appropriate element after each
   * page transition. This ensures that users relying on assistive technology
   * are informed when a page transition happens.
   */
  focusManagerPriority?: FocusManagerPriority[];

  /**
   * @experimental
   * If `true`, the [CloseWatcher API](https://github.com/WICG/close-watcher) will be used to handle
   * Escape key and Android back button presses that dismiss menus and overlays. It's only active
   * while a menu or an overlay other than a toast is open, so back navigation works as usual
   * otherwise. Hybrid apps still handle the hardware back button through the native `backbutton`
   * event.
   * Note that the `hardwareBackButton` config option must also be `true`.
   */
  experimentalCloseWatcher?: boolean;

  /**
   * Configures the logging level for Ionic Framework:
   *
   * - `'OFF'`: No errors or warnings are logged.
   * - `'ERROR'`: Logs only errors.
   * - `'WARN'`: Logs errors and warnings.
   * - `'DEBUG'`: Logs errors, warnings, and Ionic's internal diagnostics.
   */
  logLevel?: LogLevel;

  // PRIVATE configs
  keyboardHeight?: number;
  inputShims?: boolean;
  scrollPadding?: boolean;
  inputBlurring?: boolean;
  scrollAssist?: boolean;
  hideCaretOnScroll?: boolean;

  // INTERNAL configs
  // TODO(FW-2832): types
  persistConfig?: boolean;
  _forceStatusbarPadding?: boolean;
  _testing?: boolean;
  _zoneGate?: (h: () => any) => any;
}

type FocusManagerPriority = 'content' | 'heading' | 'banner';

export const setupConfig = (config: IonicConfig) => {
  const win = window as any;
  const Ionic = win.Ionic;

  if (Ionic && Ionic.config && Ionic.config.constructor.name !== 'Object') {
    return;
  }
  win.Ionic = win.Ionic || {};
  win.Ionic.config = {
    ...win.Ionic.config,
    ...config,
  };
  return win.Ionic.config;
};

export const getMode = (): Mode => {
  const win = window as any;
  const config = win?.Ionic?.config;
  if (config) {
    if (config.mode) {
      return config.mode;
    } else {
      return config.get('mode');
    }
  }
  return 'md';
};

export const ENABLE_HTML_CONTENT_DEFAULT = false;
