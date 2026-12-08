import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * Temporary CI probe: asserts nothing. The fixture attaches what
 * VoiceOver said, so read the report's voiceover-spoken-phrases.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ config }) => {
  test.describe('ci probe', () => {
    test.describe.configure({ retries: 0 });

    test('A button and toast', async ({ page, voiceOver }) => {
      await page.setContent(
        `<main><button>Save</button></main><ion-toast message="Your settings have been saved."></ion-toast>`,
        config
      );
      await voiceOver.capture(() => page.locator('ion-toast').evaluate((el: HTMLIonToastElement) => el.present()), {
        capture: true,
      });
    });

    test('B button and plain live region', async ({ page, voiceOver }) => {
      await page.setContent(`<main><button>Save</button><div id="status" role="status"></div></main>`, config);
      await voiceOver.capture(
        () => page.locator('#status').evaluate((el) => (el.textContent = 'Plain region announced')),
        { capture: true }
      );
    });

    test('C button, next onto it, then toast', async ({ page, voiceOver }) => {
      await page.setContent(
        `<main><button>Save</button></main><ion-toast message="Your settings have been saved."></ion-toast>`,
        config
      );
      await voiceOver.next();
      await voiceOver.capture(() => page.locator('ion-toast').evaluate((el: HTMLIonToastElement) => el.present()), {
        capture: true,
      });
    });
  });
});
