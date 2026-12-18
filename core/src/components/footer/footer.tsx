import type { ComponentInterface } from '@stencil/core';
import { Build, Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import { win } from '@utils/browser';
import { findIonContent, getScrollElement, printIonContentErrorMsg } from '@utils/content';
import { raf } from '@utils/helpers';
import type { KeyboardController } from '@utils/keyboard/keyboard-controller';
import { createKeyboardController, isEditableElementFocused } from '@utils/keyboard/keyboard-controller';

import { getIonMode } from '../../global/ionic-global';

import { handleFooterFade } from './footer.utils';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines which platform styles to use.
 */
@Component({
  tag: 'ion-footer',
  styleUrls: {
    ios: 'footer.ios.scss',
    md: 'footer.md.scss',
  },
})
export class Footer implements ComponentInterface {
  private scrollEl?: HTMLElement;
  private contentScrollCallback?: () => void;
  private keyboardCtrl: KeyboardController | null = null;
  private keyboardCtrlPromise: Promise<KeyboardController> | null = null;
  private tabsMutationObserver?: MutationObserver;
  private tabsResizeObserver?: ResizeObserver;
  private keyboardDidHideHandler?: () => void;

  @State() private keyboardVisible = false;

  /**
   * Starts `true` so a footer that first renders inside a hidden
   * `ion-tabs` skips the padding until the tabs are shown.
   */
  @State() private bottomTabBarVisible = true;

  @Watch('keyboardVisible')
  keyboardVisibleChanged(keyboardVisible: boolean) {
    if (!keyboardVisible) {
      /**
       * Tab bar changes are skipped while the keyboard is open, so
       * re-check once it closes. Wait two frames so the tab bar has
       * re-rendered for the keyboard closing first.
       */
      raf(() => raf(() => this.updateBottomTabBarVisible(true)));
    }
  }

  @Element() el!: HTMLIonFooterElement;

  /**
   * Describes the scroll effect that will be applied to the footer.
   * Only applies in iOS mode.
   */
  @Prop() collapse?: 'fade';

  /**
   * If `true`, the footer will be translucent.
   * Only applies when the mode is `"ios"` and the device supports
   * [`backdrop-filter`](https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter#Browser_compatibility).
   *
   * Note: In order to scroll content behind the footer, the `fullscreen`
   * attribute needs to be set on the content.
   */
  @Prop() translucent = false;

  componentDidLoad() {
    this.checkCollapsibleFooter();
  }

  componentDidUpdate() {
    this.checkCollapsibleFooter();
  }

  async connectedCallback() {
    this.watchTabBar();
    this.updateBottomTabBarVisible();

    const promise = createKeyboardController(async (keyboardOpen, waitForResize) => {
      /**
       * If the keyboard is hiding, then we need to wait
       * for the webview to resize. Otherwise, the footer
       * will flicker before the webview resizes.
       */
      if (keyboardOpen === false && waitForResize !== undefined) {
        await waitForResize;
      }

      this.keyboardVisible = keyboardOpen; // trigger re-render by updating state
    });
    this.keyboardCtrlPromise = promise;

    const keyboardCtrl = await promise;

    /**
     * Only assign if this is still the current promise.
     * Otherwise, a new connectedCallback has started or
     * disconnectedCallback was called, so destroy this instance.
     */
    if (this.keyboardCtrlPromise === promise) {
      this.keyboardCtrl = keyboardCtrl;
      this.keyboardCtrlPromise = null;
    } else {
      keyboardCtrl.destroy();
    }
  }

  disconnectedCallback() {
    this.unwatchTabBar();

    if (this.keyboardCtrlPromise) {
      this.keyboardCtrlPromise.then((ctrl) => ctrl.destroy());
      this.keyboardCtrlPromise = null;
    }

    if (this.keyboardCtrl) {
      this.keyboardCtrl.destroy();
      this.keyboardCtrl = null;
    }
  }

  /**
   * Updates the footer's padding when the bottom tab bar hides,
   * shows, or is added or removed.
   */
  private watchTabBar() {
    this.unwatchTabBar();

    const tabs = this.el.closest('ion-tabs');
    if (!Build.isBrowser || !tabs || typeof MutationObserver === 'undefined' || typeof ResizeObserver === 'undefined') {
      return;
    }

    const tabsResizeObserver = (this.tabsResizeObserver = new ResizeObserver(() => this.updateBottomTabBarVisible()));
    const observeTabBar = () => {
      tabsResizeObserver.disconnect();
      // Observing `ion-tabs` re-checks the tab bar when a hidden tabs view is shown again
      tabsResizeObserver.observe(tabs);

      const tabBar = getTabBar(tabs);
      if (tabBar) {
        tabsResizeObserver.observe(tabBar);
      }
    };

    this.tabsMutationObserver = new MutationObserver(() => {
      observeTabBar();
      this.updateBottomTabBarVisible();
    });
    this.tabsMutationObserver.observe(tabs, { childList: true });

    observeTabBar();
  }

  private unwatchTabBar() {
    this.removeKeyboardDidHideListener();
    this.tabsMutationObserver?.disconnect();
    this.tabsMutationObserver = undefined;
    this.tabsResizeObserver?.disconnect();
    this.tabsResizeObserver = undefined;
  }

  /**
   * A bottom tab bar pads itself for the home indicator, but only
   * while it takes up space. While the whole `ion-tabs` is hidden,
   * such as on a page the user navigated away from, the last result
   * is kept so the footer doesn't paint with stale padding on return.
   *
   * @param keyboardClosed `true` when the keyboard just closed.
   */
  private updateBottomTabBarVisible(keyboardClosed = false) {
    const tabs = this.el.closest('ion-tabs');
    const tabBar = tabs ? getTabBar(tabs) : undefined;

    // mock-doc in the hydrate build doesn't implement the `slot` property
    if (!tabs || tabBar?.getAttribute('slot') !== 'bottom') {
      this.bottomTabBarVisible = false;
      return;
    }

    // mock-doc has no layout, so assume the tab bar is visible on the server
    if (!Build.isBrowser) {
      this.bottomTabBarVisible = true;
      return;
    }

    /**
     * The tab bar also hides while the keyboard is open, and the
     * footer already drops its padding then.
     */
    if (this.keyboardVisible || tabs.getClientRects().length === 0) {
      return;
    }

    /**
     * A footer added while the keyboard is open missed keyboardWillShow,
     * so only trust `tab-bar-hidden` while something editable has focus.
     * After the keyboard closes, focus can stay in the input, so the
     * class then means the tab bar is stuck.
     */
    if (!keyboardClosed && tabBar.classList.contains('tab-bar-hidden') && isEditableElementFocused()) {
      this.recheckOnKeyboardDidHide();
      return;
    }

    this.bottomTabBarVisible = tabBar.getClientRects().length > 0;
  }

  /**
   * Nothing else re-checks if the tab bar keeps its keyboard class
   * after the keyboard closes.
   */
  private recheckOnKeyboardDidHide() {
    if (this.keyboardDidHideHandler) {
      return;
    }

    this.keyboardDidHideHandler = () => {
      this.removeKeyboardDidHideListener();
      raf(() => raf(() => this.updateBottomTabBarVisible(true)));
    };
    win?.addEventListener('keyboardDidHide', this.keyboardDidHideHandler);
  }

  private removeKeyboardDidHideListener() {
    if (this.keyboardDidHideHandler) {
      win?.removeEventListener('keyboardDidHide', this.keyboardDidHideHandler);
      this.keyboardDidHideHandler = undefined;
    }
  }

  private checkCollapsibleFooter = () => {
    const mode = getIonMode(this);
    if (mode !== 'ios') {
      return;
    }

    const { collapse } = this;
    const hasFade = collapse === 'fade';

    this.destroyCollapsibleFooter();

    if (hasFade) {
      const pageEl = this.el.closest('ion-app,ion-page,.ion-page,page-inner');
      const contentEl = pageEl ? findIonContent(pageEl) : null;

      if (!contentEl) {
        printIonContentErrorMsg(this.el);
        return;
      }

      this.setupFadeFooter(contentEl);
    }
  };

  private setupFadeFooter = async (contentEl: HTMLElement) => {
    const scrollEl = (this.scrollEl = await getScrollElement(contentEl));

    /**
     * Handle fading of toolbars on scroll
     */
    this.contentScrollCallback = () => {
      handleFooterFade(scrollEl, this.el);
    };
    scrollEl.addEventListener('scroll', this.contentScrollCallback);

    handleFooterFade(scrollEl, this.el);
  };

  private destroyCollapsibleFooter() {
    if (this.scrollEl && this.contentScrollCallback) {
      this.scrollEl.removeEventListener('scroll', this.contentScrollCallback);
      this.contentScrollCallback = undefined;
    }
  }

  render() {
    const { translucent, collapse, keyboardVisible, bottomTabBarVisible } = this;
    const mode = getIonMode(this);

    return (
      <Host
        role="contentinfo"
        class={{
          [mode]: true,

          // Used internally for styling
          [`footer-${mode}`]: true,

          [`footer-translucent`]: translucent,
          [`footer-translucent-${mode}`]: translucent,
          ['footer-toolbar-padding']: !keyboardVisible && !bottomTabBarVisible,

          [`footer-collapse-${collapse}`]: collapse !== undefined,
        }}
      >
        {mode === 'ios' && translucent && <div class="footer-background"></div>}
        <slot></slot>
      </Host>
    );
  }
}

/**
 * Finds the tab bar that is a direct child of `ion-tabs`. This walks
 * `children` because mock-doc in the hydrate build doesn't support `:scope`.
 */
const getTabBar = (tabs: HTMLIonTabsElement) => {
  return Array.from(tabs.children).find((el): el is HTMLIonTabBarElement => el.tagName === 'ION-TAB-BAR');
};
