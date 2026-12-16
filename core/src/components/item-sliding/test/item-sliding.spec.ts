import { newSpecPage } from '@stencil/core/testing';

import { Item } from '../../item/item';
import { List } from '../../list/list';
import { RadioGroup } from '../../radio-group/radio-group';
import { ItemSliding } from '../item-sliding';

describe('ion-item-sliding: a11y', () => {
  it('should not have a role when used without list', async () => {
    const page = await newSpecPage({
      components: [Item, ItemSliding],
      html: `
        <ion-item-sliding>
          <ion-item>Hello World</ion-item>
        </ion-item-sliding>
      `,
    });

    const itemSliding = page.body.querySelector('ion-item-sliding')!;
    expect(itemSliding.getAttribute('role')).toBe(null);
  });

  it('should have a listitem role when used inside list', async () => {
    const page = await newSpecPage({
      components: [Item, ItemSliding, List],
      html: `
        <ion-list>
          <ion-item-sliding>
            <ion-item>Hello World</ion-item>
          </ion-item-sliding>
        </ion-list>
      `,
    });

    const itemSliding = page.body.querySelector('ion-item-sliding')!;
    expect(itemSliding.getAttribute('role')).toBe('listitem');
  });

  it('should not have a role when used inside radio group and list', async () => {
    const page = await newSpecPage({
      components: [Item, ItemSliding, List, RadioGroup],
      html: `
        <ion-list>
          <ion-radio-group value="a">
            <ion-item-sliding>
              <ion-item>Hello World</ion-item>
            </ion-item-sliding>
          </ion-radio-group>
        </ion-list>
      `,
    });

    const itemSliding = page.body.querySelector('ion-item-sliding')!;
    expect(itemSliding.getAttribute('role')).toBe(null);
  });
});
