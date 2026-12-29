import type { RouteID } from '../utils/interface';
import { readNavState, scrollToFragment, waitUntilNavNode } from '../utils/dom';

describe('readNavState', () => {
  const createOutlet = (tag: string, routeId?: RouteID) => {
    const el = document.createElement(tag) as any;
    el.getRouteId = jest.fn().mockResolvedValue(routeId);
    return el;
  };

  /**
   * Builds body > div > ion-tabs with tab-one active and a nested outlet inside tab-two.
   */
  const createTree = () => {
    const nestedOutlet = createOutlet('ion-router-outlet', { id: 'page-two', element: undefined });
    const tabTwo = document.createElement('ion-tab');
    const tabTwoContent = document.createElement('div');
    tabTwoContent.appendChild(nestedOutlet);
    tabTwo.appendChild(tabTwoContent);
    const tabOne = document.createElement('ion-tab');

    const tabs = createOutlet('ion-tabs', { id: 'tab-one', element: tabOne });
    tabs.appendChild(tabOne);
    tabs.appendChild(tabTwo);
    const app = document.createElement('div');
    app.appendChild(tabs);
    document.body.appendChild(app);

    return { tabs, tabOne, tabTwo, nestedOutlet };
  };

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should read the route ids of the active outlets', async () => {
    createTree();

    const { ids, overrideIndex } = await readNavState(document.body);

    expect(ids.map((id) => id.id)).toEqual(['tab-one']);
    expect(overrideIndex).toBe(-1);
  });

  it('should report the override route id and keep reading from its element', async () => {
    const { tabs, tabTwo } = createTree();

    const { ids, overrideIndex } = await readNavState(document.body, {
      outlet: tabs,
      routeId: { id: 'tab-two', element: tabTwo },
    });

    expect(ids.map((id) => id.id)).toEqual(['tab-two', 'page-two']);
    expect(overrideIndex).toBe(0);
    expect(tabs.getRouteId).not.toHaveBeenCalled();
  });

  it('should return an override index of -1 when the override outlet is not reached', async () => {
    const { tabTwo, nestedOutlet } = createTree();

    const { ids, overrideIndex } = await readNavState(document.body, {
      outlet: nestedOutlet,
      routeId: { id: 'page-two', element: tabTwo },
    });

    expect(ids.map((id) => id.id)).toEqual(['tab-one']);
    expect(overrideIndex).toBe(-1);
  });

  it('should skip outlets that have the no-router attribute or sit inside an element that has it', async () => {
    const excludedTabs = createOutlet('ion-tabs', { id: 'excluded-tabs', element: undefined });
    excludedTabs.setAttribute('no-router', '');
    const modal = document.createElement('div');
    modal.setAttribute('no-router', '');
    modal.appendChild(createOutlet('ion-router-outlet', { id: 'modal-page', element: undefined }));
    document.body.appendChild(excludedTabs);
    document.body.appendChild(modal);
    document.body.appendChild(createOutlet('ion-router-outlet', { id: 'app-page', element: undefined }));

    const { ids } = await readNavState(document.body);

    expect(ids.map((id) => id.id)).toEqual(['app-page']);
  });

  it('should not mutate the override route id', async () => {
    const { tabs, tabTwo } = createTree();
    const routeId: RouteID = { id: 'tab-two', element: tabTwo };

    await readNavState(document.body, { outlet: tabs, routeId });

    expect(routeId.element).toBe(tabTwo);
  });
});

describe('scrollToFragment', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="ion-page">
        <h2 id="target">target</h2>
      </div>
    `;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should return false for null/undefined/empty fragment', async () => {
    expect(await scrollToFragment(undefined)).toBe(false);
    expect(await scrollToFragment('')).toBe(false);
  });

  it('should find and scroll to an existing target', async () => {
    // No ion-content here, so the function falls back to scrollIntoView. We
    // assert the truthy return (target found, scroll attempted) rather than
    // jsdom-specific scroll state.
    expect(await scrollToFragment('target')).toBe(true);
  });

  it('should not match similarly named fragments', async () => {
    // The lookup uses an exact `#id` selector, so partial/substring matches
    // must not resolve. Regression guard for any future refactor that swaps
    // the selector for fuzzy matching.
    expect(await scrollToFragment('target2')).toBe(false);
    expect(await scrollToFragment('targe')).toBe(false);
  });

  it('should return false when shouldContinue is false from the start', async () => {
    // The target exists in the DOM, so the only reason this can return false
    // is the cancellation predicate firing inside findFragmentTarget.
    expect(await scrollToFragment('target', () => false)).toBe(false);
  });

  it('should respect shouldContinue mid-poll when the target is missing', async () => {
    // Target is not in the DOM; findFragmentTarget enters its poll loop.
    // shouldContinue flips false on the third call, which must abort the loop.
    let calls = 0;
    const result = await scrollToFragment('missing', () => ++calls <= 2);
    expect(result).toBe(false);
    expect(calls).toBeGreaterThan(2);
  });

  it('should not call shouldContinue after returning early on null fragment', async () => {
    let calls = 0;
    await scrollToFragment(undefined, () => {
      calls++;
      return true;
    });
    expect(calls).toBe(0);
  });

  it('should reject a target whose ancestor is .ion-page-hidden', async () => {
    // Back-stack pages stay in the DOM with `.ion-page-hidden`. A target
    // matched only on a hidden page must not win.
    document.body.innerHTML = `
      <div class="ion-page ion-page-hidden">
        <h2 id="stale">stale</h2>
      </div>
    `;
    expect(await scrollToFragment('stale')).toBe(false);
  });

  it('should reject a target whose ancestor is .tab-hidden', async () => {
    // Inactive `ion-tab` elements carry `.ion-page` but use `.tab-hidden`
    // (not `.ion-page-hidden`). A target inside an inactive tab must not win;
    // a naive "last `.ion-page:not(.ion-page-hidden)`" pick would otherwise
    // land on it.
    document.body.innerHTML = `
      <div class="ion-page tab-hidden">
        <h2 id="in-inactive-tab">stale</h2>
      </div>
    `;
    expect(await scrollToFragment('in-inactive-tab')).toBe(false);
  });

  it('should accept a target inside a sibling non-hidden ion-page', async () => {
    // During transitions multiple `.ion-page` elements may briefly coexist
    // without `.ion-page-hidden`. A target inside any non-hidden page must
    // still resolve.
    document.body.innerHTML = `
      <div class="ion-page ion-page-hidden">
        <h2 id="lookup">in hidden page</h2>
      </div>
      <div class="ion-page">
        <h2 id="other">other</h2>
      </div>
    `;
    // Lookup of 'other' must succeed even though a hidden sibling page exists.
    expect(await scrollToFragment('other')).toBe(true);
  });
});

describe('waitUntilNavNode', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    jest.useRealTimers();
  });

  it('should resolve immediately when an outlet is already present', async () => {
    document.body.innerHTML = '<ion-router-outlet></ion-router-outlet>';
    await expect(waitUntilNavNode()).resolves.toBeUndefined();
  });

  it('should resolve when an outlet announces itself via ionNavWillLoad', async () => {
    document.body.innerHTML = '';

    let resolved = false;
    const promise = waitUntilNavNode().then(() => {
      resolved = true;
    });

    // Nothing to render yet, so the router keeps waiting.
    await Promise.resolve();
    expect(resolved).toBe(false);

    // An outlet mounts and fires the load event.
    document.body.innerHTML = '<ion-router-outlet></ion-router-outlet>';
    window.dispatchEvent(new Event('ionNavWillLoad'));

    await promise;
    expect(resolved).toBe(true);
  });

  it('should resolve after a timeout when no outlet is ever found', async () => {
    // Regression guard for the router hanging on a page that has no outlet
    // (e.g. an ion-router with only an ion-nav, which is no longer an outlet as
    // of Ionic 9). Without the timeout the returned promise would never settle.
    jest.useFakeTimers();
    document.body.innerHTML = '';

    let resolved = false;
    const promise = waitUntilNavNode().then(() => {
      resolved = true;
    });

    await Promise.resolve();
    expect(resolved).toBe(false);

    jest.advanceTimersByTime(500);

    await promise;
    expect(resolved).toBe(true);
  });
});
