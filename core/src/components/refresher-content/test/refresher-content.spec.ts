import { newSpecPage } from '@stencil/core/testing';

import { config } from '../../../global/config';
import { initialize } from '../../../global/ionic-global';
import { RefresherContent } from '../refresher-content';

describe('refresher-content: custom html', () => {
  it('should not allow for custom html by default', async () => {
    const page = await newSpecPage({
      components: [RefresherContent],
      html: `<ion-refresher-content pulling-text="<button class='custom-pulling-html'>Custom Pulling Text</button>" refreshing-text="<button class='custom-refreshing-html'>Custom Refreshing Text</button>"></ion-refresher-content>`,
    });

    const pullingContent = page.body.querySelector('.refresher-pulling-text')!;
    expect(pullingContent.textContent).toContain('Custom Pulling Text');
    expect(pullingContent.querySelector('button.custom-pulling-html')).toBe(null);

    const refreshingContent = page.body.querySelector('.refresher-refreshing-text')!;
    expect(refreshingContent.textContent).toContain('Custom Refreshing Text');
    expect(refreshingContent.querySelector('button.custom-refreshing-html')).toBe(null);
  });

  it('should allow for custom html', async () => {
    config.reset({ innerHTMLTemplatesEnabled: true });
    const page = await newSpecPage({
      components: [RefresherContent],
      html: `<ion-refresher-content pulling-text="<button class='custom-pulling-html'>Custom Pulling Text</button>" refreshing-text="<button class='custom-refreshing-html'>Custom Refreshing Text</button>"></ion-refresher-content>`,
    });

    const pullingContent = page.body.querySelector('.refresher-pulling-text')!;
    expect(pullingContent.textContent).toContain('Custom Pulling Text');
    expect(pullingContent.querySelector('button.custom-pulling-html')).not.toBe(null);

    const refreshingContent = page.body.querySelector('.refresher-refreshing-text')!;
    expect(refreshingContent.textContent).toContain('Custom Refreshing Text');
    expect(refreshingContent.querySelector('button.custom-refreshing-html')).not.toBe(null);
  });

  it('should not allow for custom html', async () => {
    config.reset({ innerHTMLTemplatesEnabled: false });
    const page = await newSpecPage({
      components: [RefresherContent],
      html: `<ion-refresher-content pulling-text="<button class='custom-pulling-html'>Custom Pulling Text</button>" refreshing-text="<button class='custom-html'>Custom Refreshing Text</button>"></ion-refresher-content>`,
    });

    const pullingContent = page.body.querySelector('.refresher-pulling-text')!;
    expect(pullingContent.textContent).toContain('Custom Pulling Text');
    expect(pullingContent.querySelector('button.custom-pulling-html')).toBe(null);

    const refreshingContent = page.body.querySelector('.refresher-refreshing-text')!;
    expect(refreshingContent.textContent).toContain('Custom Refreshing Text');
    expect(refreshingContent.querySelector('button.custom-refreshing-html')).toBe(null);
  });
});

describe('refresher-content: pulling icon', () => {
  afterEach(() => {
    // Restore the default mode so later tests do not run in ios.
    initialize();
  });
  it('should show an arrow when the ios native refresher is not supported', async () => {
    // The spec environment has no rubber band scrolling support.
    initialize({ mode: 'ios' });
    const page = await newSpecPage({
      components: [RefresherContent],
      html: `<ion-refresher-content></ion-refresher-content>`,
    });

    const pullingIcon = page.body.querySelector('.refresher-pulling-icon')!;
    expect(pullingIcon.querySelector('ion-icon')).not.toBe(null);
    expect(pullingIcon.querySelector('ion-spinner')).toBe(null);
  });
});
