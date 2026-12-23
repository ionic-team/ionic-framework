import { newSpecPage } from '@stencil/core/testing';

import { config } from '../../../global/config';
import { Avatar } from '../avatar';

describe('avatar: classes', () => {
  it('should add the medium size and round shape classes when size and shape are not set', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar>AB</ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-size-medium')).toBe(true);
    expect(page.root!.classList.contains('avatar-shape-round')).toBe(true);
  });

  it('should add the size and shape classes when size and shape are set', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar size="large" shape="soft">AB</ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-size-large')).toBe(true);
    expect(page.root!.classList.contains('avatar-shape-soft')).toBe(true);
    expect(page.root!.classList.contains('avatar-size-medium')).toBe(false);
    expect(page.root!.classList.contains('avatar-shape-round')).toBe(false);
  });

  it('should add the skeleton class when it contains skeleton text', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><ion-skeleton-text></ion-skeleton-text></ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-skeleton')).toBe(true);
  });

  it('should add the icon class when it contains an icon', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><ion-icon></ion-icon></ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-icon')).toBe(true);
  });

  [
    { content: 'an img', html: '<img src="avatar.svg" />' },
    { content: 'an ion-img', html: '<ion-img src="avatar.svg"></ion-img>' },
    { content: 'an img inside a picture', html: '<picture><img src="avatar.svg" /></picture>' },
  ].forEach(({ content, html }) => {
    it(`should add the image class when it contains ${content}`, async () => {
      const page = await newSpecPage({
        components: [Avatar],
        html: `<ion-avatar>${html}</ion-avatar>`,
      });

      expect(page.root!.classList.contains('avatar-image')).toBe(true);
    });
  });
});

describe('avatar: image', () => {
  it('should add the failed class when the image fails to load', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><img src="missing.svg" /></ion-avatar>`,
    });

    page.root!.querySelector('img')!.dispatchEvent(new Event('error', { bubbles: true }));
    await page.waitForChanges();

    expect(page.root!.classList.contains('avatar-image-failed')).toBe(true);
  });

  it('should remove the failed class when a new image loads', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><img src="missing.svg" /></ion-avatar>`,
    });

    const img = page.root!.querySelector('img')!;

    img.dispatchEvent(new Event('error', { bubbles: true }));
    await page.waitForChanges();

    img.dispatchEvent(new Event('load', { bubbles: true }));
    await page.waitForChanges();

    expect(page.root!.classList.contains('avatar-image-failed')).toBe(false);
  });

  it('should add the failed class when an ion-img fails to load', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><ion-img src="missing.svg"></ion-img></ion-avatar>`,
    });

    page.root!.querySelector('ion-img')!.dispatchEvent(new CustomEvent('ionError', { bubbles: true }));
    await page.waitForChanges();

    expect(page.root!.classList.contains('avatar-image-failed')).toBe(true);
  });
});

describe('avatar: badge', () => {
  let originalResizeObserver: typeof globalThis.ResizeObserver | undefined;

  beforeEach(() => {
    // The spec environment does not implement ResizeObserver, which the
    // badge positioning relies on. Provide a no-op stand-in.
    originalResizeObserver = globalThis.ResizeObserver;
    (globalThis as any).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    (globalThis as any).ResizeObserver = originalResizeObserver;
  });

  it('should not add content classes for content inside a badge', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar>AB<ion-badge><ion-icon></ion-icon><img /><ion-skeleton-text></ion-skeleton-text></ion-badge></ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-icon')).toBe(false);
    expect(page.root!.classList.contains('avatar-image')).toBe(false);
    expect(page.root!.classList.contains('avatar-skeleton')).toBe(false);
  });

  it('should not add the failed class when an image inside a badge fails to load', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar><img src="avatar.svg" /><ion-badge><img src="missing.svg" /></ion-badge></ion-avatar>`,
    });

    page.root!.querySelector('ion-badge img')!.dispatchEvent(new Event('error', { bubbles: true }));
    await page.waitForChanges();

    expect(page.root!.classList.contains('avatar-image-failed')).toBe(false);
  });
});

describe('avatar: config', () => {
  beforeEach(() => {
    config.reset({
      customTheme: { config: { components: { IonAvatar: { shape: 'rectangular', size: 'small' } } } },
    });
  });

  afterEach(() => {
    config.reset({});
  });

  it('should use the config size and shape when the props are not set', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar>AB</ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-size-small')).toBe(true);
    expect(page.root!.classList.contains('avatar-shape-rectangular')).toBe(true);
  });

  it('should use the size and shape props over the config values', async () => {
    const page = await newSpecPage({
      components: [Avatar],
      html: `<ion-avatar size="xlarge" shape="soft">AB</ion-avatar>`,
    });

    expect(page.root!.classList.contains('avatar-size-xlarge')).toBe(true);
    expect(page.root!.classList.contains('avatar-shape-soft')).toBe(true);
  });
});
