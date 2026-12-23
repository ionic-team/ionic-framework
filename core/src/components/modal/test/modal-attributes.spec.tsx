import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';

import { Modal } from '../modal';

it('should inherit attributes', async () => {
  /**
   * Note: This example should not be used in production.
   * This only serves to check that `role` can be customized.
   */
  const page = await newSpecPage({
    components: [Modal],
    template: () => <ion-modal overlayIndex={1} aria-label="my label" role="presentation"></ion-modal>,
  });

  const modal = page.body.querySelector('ion-modal')!;
  const contentWrapper = modal.shadowRoot!.querySelector('[part="content"]')!;

  expect(contentWrapper.getAttribute('aria-label')).toBe('my label');
  expect(contentWrapper.getAttribute('role')).toBe('presentation');
});

it('should inherit attributes when set via htmlAttributes', async () => {
  const page = await newSpecPage({
    components: [Modal],
    template: () => (
      <ion-modal overlayIndex={1} htmlAttributes={{ 'aria-label': 'my label', role: 'presentation' }}></ion-modal>
    ),
  });

  const modal = page.body.querySelector('ion-modal')!;
  const contentWrapper = modal.shadowRoot!.querySelector('[part="content"]')!;

  expect(contentWrapper.getAttribute('aria-label')).toBe('my label');
  expect(contentWrapper.getAttribute('role')).toBe('presentation');

  expect(modal.hasAttribute('aria-label')).toBe(false);
  expect(modal.hasAttribute('role')).toBe(false);
});

// Fixes https://github.com/ionic-team/ionic-framework/issues/31950
it('should not modify the htmlAttributes object passed in', async () => {
  const htmlAttributes = { 'aria-label': 'my label', role: 'presentation', 'data-testid': 'my-modal' };
  const page = await newSpecPage({
    components: [Modal],
    template: () => [
      <ion-modal id="first" overlayIndex={1} htmlAttributes={htmlAttributes}></ion-modal>,
      <ion-modal id="second" overlayIndex={2} htmlAttributes={htmlAttributes}></ion-modal>,
    ],
  });

  expect(htmlAttributes).toEqual({ 'aria-label': 'my label', role: 'presentation', 'data-testid': 'my-modal' });

  for (const id of ['first', 'second']) {
    const modal = page.body.querySelector(`#${id}`)!;
    const contentWrapper = modal.shadowRoot!.querySelector('[part="content"]')!;

    expect(contentWrapper.getAttribute('aria-label')).toBe('my label');
    expect(contentWrapper.getAttribute('role')).toBe('presentation');
    expect(modal.hasAttribute('aria-label')).toBe(false);
    expect(modal.hasAttribute('role')).toBe(false);
    expect(modal.getAttribute('data-testid')).toBe('my-modal');
  }
});
