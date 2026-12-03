import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';

import { NavLink } from '../nav-link';

describe('nav-link', () => {
  it('should render with a shadow root', async () => {
    const page = await newSpecPage({
      components: [NavLink],
      template: () => <ion-nav-link router-direction="forward"></ion-nav-link>,
    });

    expect(page.body.querySelector('ion-nav-link')!.shadowRoot).not.toBeNull();
  });

  it('should slot its content', async () => {
    const page = await newSpecPage({
      components: [NavLink],
      template: () => (
        <ion-nav-link router-direction="forward">
          <button>Go to Page Two</button>
        </ion-nav-link>
      ),
    });

    const navLink = page.body.querySelector('ion-nav-link')!;

    expect(navLink.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect(navLink.querySelector('button')).not.toBeNull();
  });
});
