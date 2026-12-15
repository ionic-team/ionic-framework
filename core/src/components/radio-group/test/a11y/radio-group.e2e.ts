import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('radio-group: accessibility tree'), () => {
    test('should expose the group and each radio with its checked state', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-radio-group value="pro" helper-text="Helper text">
            <ion-list-header>
              <ion-label>Plan</ion-label>
            </ion-list-header>
            <ion-radio value="basic">Basic</ion-radio>
            <ion-radio value="pro">Pro</ion-radio>
            <ion-radio value="team" disabled="true">Team</ion-radio>
          </ion-radio-group>
          <ion-radio-group aria-label="Aria label">
            <ion-radio value="a">A</ion-radio>
          </ion-radio-group>
        </main>
      `,
        config
      );

      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - radiogroup "Plan":
            - text: Helper text Plan
            - radio "Basic" [checked=false]
            - radio "Pro" [checked]
            - radio "Team" [checked=false] [disabled]
          - radiogroup "Aria label":
            - radio "A" [checked=false]
      `);
    });
  });

  // TODO(FW-8205): switch to test() once the description resolves. The host's
  // aria-describedby points at the hint text inside the shadow root, so it's empty.
  test.describe(title('radio-group: accessible description'), () => {
    test.fail('should describe the group with the helper text', async ({ page }) => {
      await page.setContent(
        `<ion-radio-group aria-label="Plan" helper-text="Helper text" error-text="Error text"><ion-radio value="basic">Basic</ion-radio></ion-radio-group>`,
        config
      );

      await expect(page.getByRole('radiogroup', { name: 'Plan' })).toHaveAccessibleDescription('Helper text');
    });

    test.fail('should describe the group with the error text when invalid', async ({ page }) => {
      await page.setContent(
        `<ion-radio-group aria-label="Plan" class="ion-invalid ion-touched" helper-text="Helper text" error-text="Error text"><ion-radio value="basic">Basic</ion-radio></ion-radio-group>`,
        config
      );

      await expect(page.getByRole('radiogroup', { name: 'Plan' })).toHaveAccessibleDescription('Error text');
    });
  });
});
