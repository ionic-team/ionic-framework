import { newSpecPage } from '@stencil/core/testing';

import { Breadcrumb } from '../breadcrumb';

describe('breadcrumb: tabindex', () => {
  it('should move tabindex from the host to the native anchor of a breadcrumb with an href', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb href="#" tabindex="0">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    const nativeEl = breadcrumb.shadowRoot!.querySelector('a')!;

    expect(breadcrumb.hasAttribute('tabindex')).toBe(false);
    expect(nativeEl.getAttribute('tabindex')).toBe('0');
  });

  it('should keep tabindex on the host of a breadcrumb without an href', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb tabindex="0">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    const nativeEl = breadcrumb.shadowRoot!.querySelector('.breadcrumb-native')!;

    expect(breadcrumb.getAttribute('tabindex')).toBe('0');
    expect(nativeEl.hasAttribute('tabindex')).toBe(false);
  });

  it('should move tabindex off the host when the breadcrumb gets an href', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb tabindex="0">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    breadcrumb.href = '#';
    await page.waitForChanges();

    const nativeEl = breadcrumb.shadowRoot!.querySelector('a')!;

    expect(breadcrumb.hasAttribute('tabindex')).toBe(false);
    expect(nativeEl.getAttribute('tabindex')).toBe('0');
  });

  it('should remove the native anchor of a collapsed breadcrumb from the tab order', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb href="#" tabindex="0">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    const nativeEl = breadcrumb.shadowRoot!.querySelector('a')!;

    breadcrumb.collapsed = true;
    await page.waitForChanges();

    expect(nativeEl.getAttribute('tabindex')).toBe('-1');

    breadcrumb.collapsed = false;
    await page.waitForChanges();

    expect(nativeEl.getAttribute('tabindex')).toBe('0');
  });

  it('should drop the tabindex of the native anchor when a breadcrumb without a host tabindex expands', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb href="#">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    const nativeEl = breadcrumb.shadowRoot!.querySelector('a')!;

    breadcrumb.collapsed = true;
    await page.waitForChanges();

    expect(nativeEl.getAttribute('tabindex')).toBe('-1');

    breadcrumb.collapsed = false;
    await page.waitForChanges();

    expect(nativeEl.hasAttribute('tabindex')).toBe(false);
  });

  it('should move tabindex back onto the host when the breadcrumb loses its href', async () => {
    const page = await newSpecPage({
      components: [Breadcrumb],
      html: '<ion-breadcrumb href="#" tabindex="0">Home</ion-breadcrumb>',
    });

    const breadcrumb = page.body.querySelector('ion-breadcrumb')!;
    breadcrumb.href = undefined;
    await page.waitForChanges();

    const nativeEl = breadcrumb.shadowRoot!.querySelector('.breadcrumb-native')!;

    expect(breadcrumb.getAttribute('tabindex')).toBe('0');
    expect(nativeEl.hasAttribute('tabindex')).toBe(false);
  });
});
