import { newSpecPage } from '@stencil/core/testing';

import { ItemSliding } from '../../../item-sliding/item-sliding';
import { List } from '../../../list/list';
import { RadioGroup } from '../../../radio-group/radio-group';
import { Radio } from '../../../radio/radio';
import { Item } from '../../item';

describe('ion-item', () => {
  it('should not have a role when used without list', async () => {
    const page = await newSpecPage({
      components: [Item],
      html: `<ion-item>Hello World</ion-item>`,
    });

    const item = page.body.querySelector('ion-item')!;
    expect(item.getAttribute('role')).toBe(null);
  });

  it('should have a listitem role when used inside list', async () => {
    const page = await newSpecPage({
      components: [Item, List],
      html: `
        <ion-list>
          <ion-item>
            Hello World
          </ion-item>
        </ion-list>
      `,
    });

    const item = page.body.querySelector('ion-item')!;
    expect(item.getAttribute('role')).toBe('listitem');
  });

  it('should not have a role when used inside radio group and list', async () => {
    const page = await newSpecPage({
      components: [Radio, RadioGroup, Item, List],
      html: `
        <ion-list>
          <ion-radio-group value="a">
            <ion-item>
              <ion-radio value="other-value" aria-label="my radio"></ion-radio>
            </ion-item>
          </ion-radio-group>
        </ion-list>
      `,
    });

    const item = page.body.querySelector('ion-item')!;
    expect(item.getAttribute('role')).toBe(null);
  });

  it('should not have a role when used inside item sliding and list', async () => {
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

    const item = page.body.querySelector('ion-item')!;
    expect(item.getAttribute('role')).toBe(null);
  });

  it('should not have a role when wrapped in another element inside item sliding', async () => {
    const page = await newSpecPage({
      components: [Item, ItemSliding, List],
      html: `
        <ion-list>
          <ion-item-sliding>
            <div>
              <ion-item>Hello World</ion-item>
            </div>
          </ion-item-sliding>
        </ion-list>
      `,
    });

    const item = page.body.querySelector('ion-item')!;
    expect(item.getAttribute('role')).toBe(null);
  });

  it('should keep the listitem role in a list nested inside item sliding', async () => {
    const page = await newSpecPage({
      components: [Item, ItemSliding, List],
      html: `
        <ion-list>
          <ion-item-sliding>
            <ion-item id="sliding-item">
              <ion-list>
                <ion-item id="nested-item">Hello World</ion-item>
              </ion-list>
            </ion-item>
          </ion-item-sliding>
        </ion-list>
      `,
    });

    const nestedItem = page.body.querySelector('#nested-item')!;
    expect(nestedItem.getAttribute('role')).toBe('listitem');
  });
});
