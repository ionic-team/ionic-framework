import { defineCustomElement } from "@ionic/core/components/ion-tab-button.js";
import { h, defineComponent, inject } from "vue";

import { getConfig } from "../utils";

export const IonTabButton = /*@__PURE__*/ defineComponent({
  name: "IonTabButton",
  props: {
    _getTabState: {
      type: Function,
      default: () => {
        return {};
      },
    },
    disabled: Boolean,
    download: String,
    href: String,
    rel: String,
    layout: String,
    selected: Boolean,
    tab: String,
    target: String,
    _onClick: {
      type: Function,
      required: false,
    },
  },
  setup(props, { slots }) {
    defineCustomElement();

    // TODO(FW-2969): type
    const ionRouter: any = inject("navManager", null);
    const onClick = (ev: Event) => {
      if (ev.cancelable) {
        ev.preventDefault();
      }

      /**
       * Keeping track of the originalHref
       * (i.e. /tabs/tab1) lets us redirect
       * users back to a child page using currentHref
       * (i.e. /tabs/tab1/child).
       */
      const { tab, href, _getTabState } = props;
      const tabState = _getTabState();
      const hasRouterOutlet = tabState.hasRouterOutlet;
      const tappedTab = tabState.tabs[String(tab)] || {};
      const originalHref = tappedTab.originalHref || href;
      /**
       * If the router outlet is not defined, then the tabs is being used
       * as a basic tab navigation without the router. In this case, we
       * don't want to update the href else the URL will change.
       */
      const currentHref = hasRouterOutlet ? tappedTab.currentHref || href : "";
      const prevActiveTab = tabState.activeTab;

      if (!hasRouterOutlet && props._onClick) {
        props._onClick(
          new CustomEvent("ionTabButtonClick", {
            detail: {
              href: currentHref,
              selected: tab === prevActiveTab,
              tab,
            },
          })
        );
      }

      /**
       * If we are still on the same
       * tab as before, but the base href
       * does not equal the current href,
       * then we must be on a child page and
       * should direct users back to the root
       * of the tab.
       *
       * Without a router outlet, the tabs are not
       * tied to the router, so the router must not
       * navigate when a tab button is clicked.
       */
      if (hasRouterOutlet && ionRouter !== null) {
        if (prevActiveTab === tab) {
          if (originalHref !== currentHref) {
            ionRouter.resetTab(tab, originalHref);
          } else if (
            hasRouterOutlet &&
            getConfig()?.getBoolean("tabTap", false)
          ) {
            const page = (ev.currentTarget as HTMLElement)
              .closest("ion-tabs")
              ?.querySelector(
                "ion-router-outlet > .ion-page:not(.ion-page-hidden)"
              );

            page?.querySelector("ion-content")?.scrollToTop(300);
          }
        } else {
          ionRouter.changeTab(tab, currentHref);
        }
      }
    };
    return () => {
      return h(
        "ion-tab-button",
        {
          onClick,
          ...props,
        },
        slots.default && slots.default()
      );
    };
  },
});
