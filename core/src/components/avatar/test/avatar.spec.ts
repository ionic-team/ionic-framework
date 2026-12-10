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
