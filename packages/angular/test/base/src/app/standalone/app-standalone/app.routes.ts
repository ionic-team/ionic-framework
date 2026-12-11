import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { EMPTY, of } from 'rxjs';
import { BackHistoryBlockService } from '../back-history/back-history-block.service';
import { AppComponent } from './app.component';

export const routes: Routes = [
  {
    path: '',
    component: AppComponent,
    children: [
      { path: '', loadComponent: () => import('../home-page/home-page.component').then(c => c.HomePageComponent) },
      { path: 'inputs', loadComponent: () => import('../inputs/inputs.component').then(c => c.InputsComponent) },
      { path: 'toggle-icons', loadComponent: () => import('../toggle-icons/toggle-icons.component').then(c => c.ToggleIconsComponent) },
      { path: 'async-change-detection', loadComponent: () => import('../async-change-detection/async-change-detection.component').then(c => c.AsyncChangeDetectionComponent) },
      { path: 'async-change-detection-tabs', redirectTo: '/standalone/async-change-detection-tabs/tab-one', pathMatch: 'full' },
      {
        path: 'async-change-detection-tabs',
        loadComponent: () => import('../async-change-detection/async-change-detection-tabs.component').then(c => c.AsyncChangeDetectionTabsComponent),
        children: [
          { path: 'tab-one', loadComponent: () => import('../async-change-detection/async-change-detection.component').then(c => c.AsyncChangeDetectionComponent) }
        ]
      },
      { path: 'menu-controller', loadComponent: () => import('../menu-controller/menu-controller.component').then(c => c.MenuControllerComponent) },
      { path: 'action-sheet-controller', loadComponent: () => import('../action-sheet-controller/action-sheet-controller.component').then(c => c.ActionSheetControllerComponent) },
      { path: 'popover', loadComponent: () => import('../popover/popover.component').then(c => c.PopoverComponent) },
      { path: 'modal', loadComponent: () => import('../modal/modal.component').then(c => c.ModalComponent) },
      { path: 'modal-sheet-inline', loadComponent: () => import('../modal-sheet-inline/modal-sheet-inline.component').then(c => c.ModalSheetInlineComponent) },
      { path: 'modal-dynamic-wrapper', loadComponent: () => import('../modal-dynamic-wrapper/modal-dynamic-wrapper.component').then(c => c.ModalDynamicWrapperComponent) },
      { path: 'modal-child-route', redirectTo: '/standalone/modal-child-route/child', pathMatch: 'full' },
      {
        path: 'modal-child-route',
        loadComponent: () => import('../modal-child-route/modal-child-route-parent.component').then(c => c.ModalChildRouteParentComponent),
        children: [
          { path: 'child', loadComponent: () => import('../modal-child-route/modal-child-route-child.component').then(c => c.ModalChildRouteChildComponent) },
        ]
      },
      { path: 'programmatic-modal', loadComponent: () => import('../programmatic-modal/programmatic-modal.component').then(c => c.ProgrammaticModalComponent) },
      { path: 'modal-custom-injector', loadComponent: () => import('../modal-custom-injector/modal-custom-injector.component').then(c => c.ModalCustomInjectorComponent) },
      { path: 'modal-options-generic', loadComponent: () => import('../modal-options-generic/modal-options-generic.component').then(c => c.ModalOptionsGenericComponent) },
      { path: 'popover-custom-injector', loadComponent: () => import('../popover-custom-injector/popover-custom-injector.component').then(c => c.PopoverCustomInjectorComponent) },
      { path: 'router-outlet', loadComponent: () => import('../router-outlet/router-outlet.component').then(c => c.RouterOutletComponent) },
      {
        path: 'router-outlet-query-params',
        loadComponent: () => import('../router-outlet-query-params/router-outlet-query-params-parent.component').then(c => c.RouterOutletQueryParamsParentComponent),
        children: [
          { path: '', loadComponent: () => import('../router-outlet-query-params/router-outlet-query-params.component').then(c => c.RouterOutletQueryParamsComponent) },
          { path: 'details', loadComponent: () => import('../router-outlet-query-params/router-outlet-query-params-details.component').then(c => c.RouterOutletQueryParamsDetailsComponent) },
        ]
      },
      { path: 'back-button', loadComponent: () => import('../back-button/back-button.component').then(c => c.BackButtonComponent) },
      {
        path: 'back-history',
        loadComponent: () => import('../back-history/back-history.component').then(c => c.BackHistoryComponent),
        // A guard on a parent the pages share, which doesn't run when going back.
        canActivate: [() => true],
        children: [
          { path: '', loadComponent: () => import('../back-history/back-history-a.component').then(c => c.BackHistoryAComponent) },
          { path: 'b', loadComponent: () => import('../back-history/back-history-b.component').then(c => c.BackHistoryBComponent) },
          { path: 'c', loadComponent: () => import('../back-history/back-history-c.component').then(c => c.BackHistoryCComponent) },
          { path: 'd', loadComponent: () => import('../back-history/back-history-d.component').then(c => c.BackHistoryDComponent) },
          {
            path: 'guarded',
            loadComponent: () => import('../back-history/back-history-guarded.component').then(c => c.BackHistoryGuardedComponent),
            canDeactivate: [(component: { blockLeave: boolean }) => !component.blockLeave]
          },
          {
            // A guard on a componentless parent of the page.
            path: 'wrapped',
            canActivate: [() => !inject(BackHistoryBlockService).block],
            children: [
              { path: '', loadComponent: () => import('../back-history/back-history-wrapped.component').then(c => c.BackHistoryWrappedComponent) },
            ]
          },
          {
            // A guard that redirects cancels the navigation without changing history.
            path: 'redirected',
            canActivate: [() => inject(Router).parseUrl('/standalone/back-history/d')],
            children: []
          },
          {
            // A resolver that emits nothing cancels the navigation.
            path: 'resolved',
            resolve: { item: () => (inject(BackHistoryBlockService).block ? EMPTY : of(true)) },
            loadComponent: () => import('../back-history/back-history-wrapped.component').then(c => c.BackHistoryWrappedComponent)
          },
        ]
      },
      { path: 'router-link', loadComponent: () => import('../router-link/router-link.component').then(c => c.RouterLinkComponent) },
      { path: 'nav', loadComponent: () => import('../nav/nav.component').then(c => c.NavComponent) },
      { path: 'nav-modal-root', loadComponent: () => import('../nav-modal-root/nav-modal-root.component').then(c => c.NavModalRootComponent) },
      { path: 'providers', loadComponent: () => import('../providers/providers.component').then(c => c.ProvidersComponent) },
      { path: 'overlay-controllers', loadComponent: () => import('../overlay-controllers/overlay-controllers.component').then(c => c.OverlayControllersComponent) },
      { path: 'button', loadComponent: () => import('../button/button.component').then(c => c.ButtonComponent) },
      { path: 'refresher', loadComponent: () => import('../refresher/refresher.component').then(c => c.RefresherComponent) },
      { path: 'reorder-group', loadComponent: () => import('../reorder-group/reorder-group.component').then(c => c.ReorderGroupComponent) },
      { path: 'icon', loadComponent: () => import('../icon/icon.component').then(c => c.IconComponent) },
      { path: 'split-pane', redirectTo: '/standalone/split-pane/inbox', pathMatch: 'full' },
      {
        path: 'split-pane',
        loadComponent: () => import('../split-pane/split-pane.component').then(c => c.SplitPaneComponent),
        children: [
          { path: ':id', loadComponent: () => import('../split-pane/split-pane-page.component').then(c => c.SplitPanePageComponent) },
        ]
      },
      { path: 'tabs', redirectTo: '/standalone/tabs/tab-one', pathMatch: 'full' },
      {
        path: 'tabs',
        loadComponent: () => import('../tabs/tabs.component').then(c => c.TabsComponent),
        children: [
          { path: 'tab-one', loadComponent: () => import('../tabs/tab1.component').then(c => c.TabOneComponent) },
          { path: 'tab-two', loadComponent: () => import('../tabs/tab2.component').then(c => c.TabTwoComponent) },
          { path: 'tab-three', loadComponent: () => import('../tabs/tab3.component').then(c => c.TabThreeComponent) }
        ]
      },
      { path: 'tabs-basic', loadComponent: () => import('../tabs-basic/tabs-basic.component').then(c => c.TabsBasicComponent) },
      { path: 'tabs-search-params', redirectTo: '/standalone/tabs-search-params/tab1?foo=bar', pathMatch: 'full' },
      {
        path: 'tabs-search-params',
        loadComponent: () => import('../tabs-search-params/tabs-search-params.component').then(c => c.TabsSearchParamsComponent),
        children: [
          { path: 'tab1', loadComponent: () => import('../tabs-search-params/tab1.component').then(c => c.TabsSearchParamsTab1Component) },
          { path: 'tab2', loadComponent: () => import('../tabs-search-params/tab2.component').then(c => c.TabsSearchParamsTab2Component) },
          { path: 'tab3', loadComponent: () => import('../tabs-search-params/tab3.component').then(c => c.TabsSearchParamsTab3Component) },
          { path: 'tab4', loadComponent: () => import('../tabs-search-params/tab4.component').then(c => c.TabsSearchParamsTab4Component) }
        ]
      },
      { path: 'tab-lifecycle', redirectTo: '/standalone/tab-lifecycle/home', pathMatch: 'full' },
      {
        path: 'tab-lifecycle',
        loadComponent: () => import('../tab-lifecycle/tab-lifecycle.component').then(c => c.TabLifecycleComponent),
        children: [
          { path: 'home', loadComponent: () => import('../tab-lifecycle/tab-lifecycle-home.component').then(c => c.TabLifecycleHomeComponent) },
          { path: 'settings', loadComponent: () => import('../tab-lifecycle/tab-lifecycle-settings.component').then(c => c.TabLifecycleSettingsComponent) },
          {
            path: 'nested',
            loadComponent: () => import('../tab-lifecycle/tab-lifecycle-nested.component').then(c => c.TabLifecycleNestedComponent),
            children: [
              { path: '', loadComponent: () => import('../tab-lifecycle/tab-lifecycle-inner.component').then(c => c.TabLifecycleInnerComponent) }
            ]
          }
        ]
      },
      { path: 'tab-lifecycle-outside', loadComponent: () => import('../tab-lifecycle/tab-lifecycle-outside.component').then(c => c.TabLifecycleOutsideComponent) },
      {
        path: 'swipe-gesture-disabled',
        loadComponent: () => import('../swipe-gesture-disabled/swipe-gesture-disabled.component').then(c => c.SwipeGestureDisabledComponent),
        children: [
          { path: '', loadComponent: () => import('../swipe-gesture-disabled/swipe-gesture-disabled-main.component').then(c => c.SwipeGestureDisabledMainComponent) },
          { path: 'details', loadComponent: () => import('../swipe-gesture-disabled/swipe-gesture-disabled-details.component').then(c => c.SwipeGestureDisabledDetailsComponent) }
        ]
      },
      {
        path: 'swipe-animated-disabled',
        loadComponent: () => import('../swipe-animated-disabled/swipe-animated-disabled.component').then(c => c.SwipeAnimatedDisabledComponent),
        children: [
          { path: '', loadComponent: () => import('../swipe-animated-disabled/swipe-animated-disabled-main.component').then(c => c.SwipeAnimatedDisabledMainComponent) },
          { path: 'details', loadComponent: () => import('../swipe-animated-disabled/swipe-animated-disabled-details.component').then(c => c.SwipeAnimatedDisabledDetailsComponent) }
        ]
      },
      {
        path: 'swipe-back-change-detection',
        loadComponent: () => import('../swipe-back-change-detection/swipe-back-change-detection.component').then(c => c.SwipeBackChangeDetectionComponent),
        children: [
          { path: '', loadComponent: () => import('../swipe-back-change-detection/swipe-back-change-detection-main.component').then(c => c.SwipeBackChangeDetectionMainComponent) },
          { path: 'details', loadComponent: () => import('../swipe-back-change-detection/swipe-back-change-detection-details.component').then(c => c.SwipeBackChangeDetectionDetailsComponent) }
        ]
      },
      { path: 'rapid-navigation', redirectTo: '/standalone/rapid-navigation/a', pathMatch: 'full' },
      {
        path: 'rapid-navigation',
        loadComponent: () => import('../rapid-navigation/rapid-navigation.component').then(c => c.RapidNavigationComponent),
        children: [
          { path: 'a', loadComponent: () => import('../rapid-navigation/rapid-navigation-page.component').then(c => c.RapidNavigationPageComponent) },
          { path: 'b', loadComponent: () => import('../rapid-navigation/rapid-navigation-page.component').then(c => c.RapidNavigationPageComponent) },
          { path: 'c', loadComponent: () => import('../rapid-navigation/rapid-navigation-page.component').then(c => c.RapidNavigationPageComponent) }
        ]
      },
      {
        path: 'validation',
        children: [
          { path: 'input-validation', loadComponent: () => import('../validation/input-validation/input-validation.component').then(c => c.InputValidationComponent) },
          { path: 'textarea-validation', loadComponent: () => import('../validation/textarea-validation/textarea-validation.component').then(c => c.TextareaValidationComponent) },
          { path: 'select-validation', loadComponent: () => import('../validation/select-validation/select-validation.component').then(c => c.SelectValidationComponent) },
          { path: 'checkbox-validation', loadComponent: () => import('../validation/checkbox-validation/checkbox-validation.component').then(c => c.CheckboxValidationComponent) },
          { path: 'toggle-validation', loadComponent: () => import('../validation/toggle-validation/toggle-validation.component').then(c => c.ToggleValidationComponent) },
          { path: 'radio-group-validation', loadComponent: () => import('../validation/radio-group-validation/radio-group-validation.component').then(c => c.RadioGroupValidationComponent) },
          { path: '**', redirectTo: 'input-validation' }
        ]
      },
      { path: 'version-test', loadChildren: () => import('../version-test/version-test.routes').then(m => m.routes) },
      {
        path: 'value-accessors',
        children: [
          { path: 'checkbox', loadComponent: () => import('../value-accessors/checkbox/checkbox.component').then(c => c.CheckboxComponent) },
          { path: 'datetime', loadComponent: () => import('../value-accessors/datetime/datetime.component').then(c => c.DatetimeComponent) },
          { path: 'input', loadComponent: () => import('../value-accessors/input/input.component').then(c => c.InputComponent) },
          { path: 'input-otp', loadComponent: () => import('../value-accessors/input-otp/input-otp.component').then(c => c.InputOtpComponent) },
          { path: 'radio-group', loadComponent: () => import('../value-accessors/radio-group/radio-group.component').then(c => c.RadioGroupComponent) },
          { path: 'range', loadComponent: () => import('../value-accessors/range/range.component').then(c => c.RangeComponent) },
          { path: 'searchbar', loadComponent: () => import('../value-accessors/searchbar/searchbar.component').then(c => c.SearchbarComponent) },
          { path: 'segment', loadComponent: () => import('../value-accessors/segment/segment.component').then(c => c.SegmentComponent) },
          { path: 'select', loadComponent: () => import('../value-accessors/select/select.component').then(c => c.SelectComponent) },
          { path: 'textarea', loadComponent: () => import('../value-accessors/textarea/textarea.component').then(c => c.TextareaComponent) },
          { path: 'toggle', loadComponent: () => import('../value-accessors/toggle/toggle.component').then(c => c.ToggleComponent) },
          { path: '**', redirectTo: 'checkbox' }
        ]
      }
    ]
  },
];
