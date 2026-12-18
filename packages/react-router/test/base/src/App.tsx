import { IonApp, IonRouterOutlet } from '@ionic/react';
import React from 'react';
import { Route, Navigate } from 'react-router-dom';

/* Ionic CSS and setupIonicReact */
import './ionic-setup';
import Main from './pages/Main';

import { IonReactRouter } from '@ionic/react-router';

import ModeSwitcher from './components/ModeSwitcher';

import DynamicIonpageClassnames from './pages/dynamic-ionpage-classnames/DynamicIonpageClassnames';
import DynamicRoutes from './pages/dynamic-routes/DynamicRoutes';
import DynamicTabs from './pages/dynamic-tabs/DynamicTabs';
import MultipleTabs from './pages/muiltiple-tabs/MultipleTabs';
import NestedOutlet from './pages/nested-outlet/NestedOutlet';
import NestedOutlet2 from './pages/nested-outlet/NestedOutlet2';
import NestedParams from './pages/nested-params/NestedParams';
import RelativeLinksDeep from './pages/relative-links-deep/RelativeLinksDeep';
import RelativePaths from './pages/relative-paths/RelativePaths';
import { OutletRef } from './pages/outlet-ref/OutletRef';
import Params from './pages/params/Params';
import Refs from './pages/refs/Refs';
import { Page1, Page2, Page3 } from './pages/replace-action/Replace';
import Routing from './pages/routing/Routing';
import { SwipeToGoBack, SwipeToGoBackDisabled } from './pages/swipe-to-go-back/SwipeToGoBack';
import TabsContext from './pages/tab-context/TabContext';
import Tabs from './pages/tabs/Tabs';
import TabsSecondary from './pages/tabs/TabsSecondary';
import TabHistoryIsolation from './pages/tab-history-isolation/TabHistoryIsolation';
import Overlays from './pages/overlays/Overlays';
import ModalIonPage from './pages/overlays/ModalIonPage';
import ModalRouterOutlet from './pages/overlays/ModalRouterOutlet';
import NestedTabsRelativeLinks from './pages/nested-tabs-relative-links/NestedTabsRelativeLinks';
import RootSplatTabs from './pages/root-splat-tabs/RootSplatTabs';
import ContentChangeNavigation from './pages/content-change-navigation/ContentChangeNavigation';
import SearchParams from './pages/search-params/SearchParams';
import IonRoutePropsTest from './pages/ion-route-props/IonRouteProps';
import PrefixMatchWildcard from './pages/prefix-match-wildcard/PrefixMatchWildcard';
import StaleViewCleanup from './pages/stale-view-cleanup/StaleViewCleanup';
import IndexParamPriority from './pages/index-param-priority/IndexParamPriority';
import IndexRouteReuse from './pages/index-route-reuse/IndexRouteReuse';
import TailSliceAmbiguity from './pages/tail-slice-ambiguity/TailSliceAmbiguity';
import WildcardNoHeuristic from './pages/wildcard-no-heuristic/WildcardNoHeuristic';
import RouteContextShape from './pages/route-context-shape/RouteContextShape';
import ModalAriaHidden from './pages/modal-aria-hidden/ModalAriaHidden';
import RedirectParams from './pages/redirect-params/RedirectParams';
import MultiStepBack from './pages/multi-step-back/MultiStepBack';
import DirectionNoneBack from './pages/direction-none-back/DirectionNoneBack';
import TabSearchParams from './pages/tab-search-params/TabSearchParams';
import { Step1, Step2, Step3, Step4 } from './pages/replace-params/ReplaceParams';
import { ParamSwipeBack, ParamSwipeBackB } from './pages/param-swipe-back/ParamSwipeBack';
import HiddenViewRenders from './pages/hidden-view-renders/HiddenViewRenders';
import TabLifecycle from './pages/tab-lifecycle/TabLifecycle';
import TabLifecycleOutside from './pages/tab-lifecycle/TabLifecycleOutside';
import {
  RouterLinkModifierClick,
  RouterLinkModifierClickTarget,
} from './pages/router-link-modifier-click/RouterLinkModifierClick';
import { NavigateRootPageA, NavigateRootPageB, NavigateRootPageC } from './pages/navigate-root/NavigateRoot';
import SuspenseOutlet from './pages/suspense-outlet/SuspenseOutlet';
import OutletUnmountBeforeReady from './pages/outlet-unmount-before-ready/OutletUnmountBeforeReady';
import SameViewOutletUnmount from './pages/same-view-outlet-unmount/SameViewOutletUnmount';
import { PropsUpdateDirect, PropsUpdateRoutesWrapper } from './pages/props-update/PropsUpdate';
import DisabledButton from './pages/disabled-button/DisabledButton';
import SplatSibling from './pages/splat-sibling/SplatSibling';
import StaleRegister from './pages/stale-register/StaleRegister';
import { EmptyPathSibling, IndexSibling } from './pages/index-sibling/IndexSibling';
import RedirectStaleCommit from './pages/redirect-stale-commit/RedirectStaleCommit';
import SwipePreservedPage from './pages/swipe-preserved-page/SwipePreservedPage';
import PreservedPush from './pages/preserved-push/PreservedPush';
import {
  ReplaceSiblingDetail,
  ReplaceSiblingGateTarget,
  ReplaceSiblingHome,
  ReplaceSiblingHop,
  ReplaceSiblingLessonContent,
  ReplaceSiblingLessonQuiz,
  ReplaceSiblingList,
  ReplaceSiblingNew,
} from './pages/replace-sibling/ReplaceSibling';

const App: React.FC = () => {
  return (
    <IonApp>
      <ModeSwitcher />
      {/* Vercel previews serve this app under /react-router/, so derive basename from Vite's base URL */}
      <IonReactRouter basename={import.meta.env?.BASE_URL?.replace(/\/$/, '') || undefined}>
        <IonRouterOutlet>
          <Route path="/" element={<Main />} />
          <Route path="/disabled-button" element={<DisabledButton />} />
          <Route path="/routing/*" element={<Routing />} />
          <Route path="/dynamic-routes/*" element={<DynamicRoutes />} />
          <Route path="/multiple-tabs/*" element={<MultipleTabs />} />
          <Route path="/dynamic-tabs/*" element={<DynamicTabs />} />
          <Route path="/nested-outlet/*" element={<NestedOutlet />} />
          <Route path="/nested-outlet2/*" element={<NestedOutlet2 />} />
          <Route path="/replace-action/page1" element={<Page1 />} />
          <Route path="/replace-action/page2" element={<Page2 />} />
          <Route path="/replace-action/page3" element={<Page3 />} />
          <Route path="/replace-action" element={<Navigate to="/replace-action/page1" replace />} />
          <Route path="/tab-context/*" element={<TabsContext />} />
          <Route path="/outlet-ref" element={<OutletRef />} />
          <Route path="/swipe-to-go-back/*" element={<SwipeToGoBack />} />
          <Route path="/swipe-to-go-back-disabled/*" element={<SwipeToGoBackDisabled />} />
          <Route path="/dynamic-ionpage-classnames" element={<DynamicIonpageClassnames />} />
          <Route path="/tabs/*" element={<Tabs />} />
          <Route path="/tabs-secondary/*" element={<TabsSecondary />} />
          <Route path="/tab-history-isolation/*" element={<TabHistoryIsolation />} />
          <Route path="/refs/*" element={<Refs />} />
          <Route path="/overlays" element={<Overlays />} />
          <Route path="/overlays/modal-ionpage" element={<ModalIonPage />} />
          <Route path="/overlays/modal-outlet/*" element={<ModalRouterOutlet />} />
          <Route path="/params/:id" element={<Params />} />
          <Route path="/nested-params/*" element={<NestedParams />} />
          <Route path="/relative-links-deep/*" element={<RelativeLinksDeep />} />
          {/* Test root-level relative path - no leading slash */}
          <Route path="relative-paths/*" element={<RelativePaths />} />
          <Route path="/nested-tabs-relative-links/*" element={<NestedTabsRelativeLinks />} />
          <Route path="/root-splat-tabs/*" element={<RootSplatTabs />} />
          <Route path="/content-change-navigation/*" element={<ContentChangeNavigation />} />
          <Route path="/search-params" element={<SearchParams />} />
          <Route path="/ion-route-props/*" element={<IonRoutePropsTest />} />
          <Route path="/prefix-match-wildcard/*" element={<PrefixMatchWildcard />} />
          <Route path="/stale-view-cleanup/*" element={<StaleViewCleanup />} />
          <Route path="/index-param-priority/*" element={<IndexParamPriority />} />
          <Route path="/index-route-reuse/*" element={<IndexRouteReuse />} />
          <Route path="/tail-slice-ambiguity/*" element={<TailSliceAmbiguity />} />
          <Route path="/wildcard-no-heuristic/*" element={<WildcardNoHeuristic />} />
          <Route path="/route-context-shape/*" element={<RouteContextShape />} />
          <Route path="/modal-aria-hidden/*" element={<ModalAriaHidden />} />
          <Route path="/redirect-params/*" element={<RedirectParams />} />
          <Route path="/multi-step-back/*" element={<MultiStepBack />} />
          <Route path="/direction-none-back/*" element={<DirectionNoneBack />} />
          <Route path="/tab-search-params/*" element={<TabSearchParams />} />
          <Route path="/param-swipe-back/*" element={<ParamSwipeBack />} />
          <Route path="/param-swipe-back-b/*" element={<ParamSwipeBackB />} />
          <Route path="/replace-params/step1" element={<Step1 />} />
          <Route path="/replace-params/step2/:id" element={<Step2 />} />
          <Route path="/replace-params/step3/:id" element={<Step3 />} />
          <Route path="/replace-params/step4/:id" element={<Step4 />} />
          <Route path="/replace-params" element={<Navigate to="/replace-params/step1" replace />} />
          <Route path="/tab-lifecycle/*" element={<TabLifecycle />} />
          <Route path="/tab-lifecycle-outside" element={<TabLifecycleOutside />} />
          <Route path="/hidden-view-renders/*" element={<HiddenViewRenders />} />
          <Route path="/router-link-modifier-click" element={<RouterLinkModifierClick />} />
          <Route path="/router-link-modifier-click/target" element={<RouterLinkModifierClickTarget />} />
          <Route path="/navigate-root/page-a" element={<NavigateRootPageA />} />
          <Route path="/navigate-root/page-b" element={<NavigateRootPageB />} />
          <Route path="/navigate-root/page-c" element={<NavigateRootPageC />} />
          <Route path="/suspense-outlet/*" element={<SuspenseOutlet />} />
          <Route path="/outlet-unmount-before-ready" element={<OutletUnmountBeforeReady />} />
          <Route path="/same-view-outlet-unmount/*" element={<SameViewOutletUnmount />} />
          <Route path="/props-update-routes/*" element={<PropsUpdateRoutesWrapper />} />
          <Route path="/props-update-direct/*" element={<PropsUpdateDirect />} />
          <Route path="/splat-sibling/*" element={<SplatSibling />} />
          <Route path="/stale-register/*" element={<StaleRegister base="/stale-register" catchAll />} />
          <Route
            path="/stale-register-no-catch-all/*"
            element={<StaleRegister base="/stale-register-no-catch-all" catchAll={false} />}
          />
          <Route path="/index-sibling/*" element={<IndexSibling />} />
          <Route path="/empty-path-sibling/*" element={<EmptyPathSibling />} />
          <Route path="/redirect-stale-commit/*" element={<RedirectStaleCommit />} />
          <Route path="/swipe-preserved-page/*" element={<SwipePreservedPage />} />
          <Route path="/preserved-push/*" element={<PreservedPush />} />
          <Route path="/replace-sibling/home" element={<ReplaceSiblingHome />} />
          <Route path="/replace-sibling/detail" element={<ReplaceSiblingDetail />} />
          <Route path="/replace-sibling/new" element={<ReplaceSiblingNew />} />
          <Route path="/replace-sibling/list" element={<ReplaceSiblingList />} />
          <Route path="/replace-sibling-redirect" element={<Navigate to="/replace-sibling/list" replace />} />
          <Route path="/replace-sibling/hop1" element={<ReplaceSiblingHop to="/replace-sibling/hop2" />} />
          <Route path="/replace-sibling/hop2" element={<ReplaceSiblingHop to="/replace-sibling/list" />} />
          {/* Outside /replace-sibling so Home isn't a sibling of the target and only the page-less view cleanup can unmount it */}
          <Route path="/replace-sibling-gate" element={<ReplaceSiblingHop to="/replace-sibling-gate/target" />} />
          <Route path="/replace-sibling-gate/target" element={<ReplaceSiblingGateTarget />} />
          <Route path="/replace-sibling/lesson/:lessonId/content" element={<ReplaceSiblingLessonContent />} />
          <Route path="/replace-sibling/lesson/:lessonId/quiz/:questionId" element={<ReplaceSiblingLessonQuiz />} />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
