import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * Reads the entries of the page's form as a plain object.
 */
const getFormData = (page: E2EPage) =>
  page.evaluate(() => Object.fromEntries(new FormData(document.querySelector('form')!).entries()));

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('searchbar: form'), () => {
    test('should include the typed value in formData under its name', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').fill('Test value');

      expect(await getFormData(page)).toEqual({ search: 'Test value' });
    });

    test('should include the value in formData under a generated name when no name is set', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar value="Test value"></ion-searchbar>
        </form>
      `,
        config
      );

      const name = await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => el.name);

      expect(name).toMatch(/^ion-searchbar-\d+$/);
      expect(await getFormData(page)).toEqual({ [name]: 'Test value' });
    });

    test('should submit the value under a name set as a property', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar value="Test value"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => (el.name = 'q'));
      await page.waitForChanges();

      expect(await getFormData(page)).toEqual({ q: 'Test value' });
    });

    test('should be the form control returned by form.elements', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      const tagName = await page.evaluate(
        () => (document.querySelector('form')!.elements.namedItem('search') as HTMLElement | null)?.tagName
      );

      expect(tagName).toBe('ION-SEARCHBAR');
    });

    /**
     * The form data is read in the same task as the change, before the
     * component renders again, the way a form submitted right after typing
     * would read it.
     */
    test('should include a typed value in formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-searchbar input').evaluate((inputEl: HTMLInputElement) => {
        inputEl.value = 'Typed value';
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ search: 'Typed value' });
    });

    test('should include a value set as a property in formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => {
        el.value = 'New value';
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ search: 'New value' });
    });

    test('should not include the value in formData when disabled', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" value="Test value" disabled></ion-searchbar>
        </form>
      `,
        config
      );

      expect(await getFormData(page)).toEqual({});

      await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => (el.disabled = false));
      await page.waitForChanges();

      expect(await getFormData(page)).toEqual({ search: 'Test value' });
    });

    /**
     * A form associated element is disabled by any `disabled` attribute,
     * whatever its value.
     */
    test('should be disabled by a disabled attribute set to false', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" value="Test value" disabled="false"></ion-searchbar>
        </form>
      `,
        config
      );

      await expect(page.locator('ion-searchbar input')).toBeDisabled();
      expect(await getFormData(page)).toEqual({});
    });

    test('should leave out a value disabled as a property from formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" value="Test value"></ion-searchbar>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => {
        el.disabled = true;
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({});
    });

    test('should be disabled by a disabled fieldset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <fieldset disabled>
            <ion-searchbar name="search" value="Test value"></ion-searchbar>
          </fieldset>
        </form>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');
      const nativeInput = searchbar.locator('input');

      await expect(searchbar).toHaveClass(/searchbar-disabled/);
      await expect(nativeInput).toBeDisabled();
      expect(await getFormData(page)).toEqual({});

      await page.evaluate(() => (document.querySelector('fieldset')!.disabled = false));
      await page.waitForChanges();

      await expect(searchbar).not.toHaveClass(/searchbar-disabled/);
      await expect(nativeInput).toBeEnabled();
      expect(await getFormData(page)).toEqual({ search: 'Test value' });
    });

    test('should not be reachable with Tab when in a disabled fieldset', async ({ page }) => {
      await page.setContent(
        `
        <button id="before">Before</button>
        <form>
          <fieldset disabled>
            <ion-searchbar name="search" value="Test value" show-cancel-button="always"></ion-searchbar>
          </fieldset>
        </form>
        <button id="after">After</button>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      await expect(searchbar.locator('.searchbar-clear-button')).toBeDisabled();
      await expect(searchbar.locator('.searchbar-cancel-button')).toBeDisabled();

      await page.locator('#before').focus();
      await page.keyboard.press('Tab');

      await expect(page.locator('#after')).toBeFocused();
    });

    test('should report validity from the native input constraints', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" type="email"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').fill('not-an-email');

      const isValid = await page.evaluate(() => document.querySelector('form')!.checkValidity());

      expect(isValid).toBe(false);
    });

    test('should update validity when a constraint changes after load', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" type="text" value="not-an-email"></ion-searchbar>
        </form>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      const getValidity = () => page.evaluate(() => document.querySelector('form')!.checkValidity());

      expect(await getValidity()).toBe(true);

      await searchbar.evaluate((el: HTMLIonSearchbarElement) => (el.type = 'email'));
      await page.waitForChanges();

      expect(await getValidity()).toBe(false);

      await searchbar.evaluate((el: HTMLIonSearchbarElement) => (el.type = 'text'));
      await page.waitForChanges();

      expect(await getValidity()).toBe(true);
    });

    /**
     * A form reset does not reach the native input inside the shadow root,
     * so the searchbar resets it through a temporary form, which also clears
     * the autofilled state in Safari.
     */
    test('should reset the value and the native input in place when the form is reset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').fill('Test value');

      const result = await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => {
        /**
         * The outer form's reset event does not enter the shadow root, so
         * this only counts the reset of the temporary form.
         */
        let nativeResets = 0;
        el.shadowRoot!.addEventListener('reset', () => nativeResets++, true);

        el.closest('form')!.reset();
        const native = el.shadowRoot!.querySelector('input')!;
        return {
          nativeResets,
          value: native.value,
          formAttribute: native.getAttribute('form'),
          shadowForm: el.shadowRoot!.querySelector('form'),
          focused: el.shadowRoot!.activeElement === native,
        };
      });

      expect(result).toEqual({ nativeResets: 1, value: '', formAttribute: null, shadowForm: null, focused: true });
      await expect(page.locator('ion-searchbar')).toHaveJSProperty('value', '');
      expect(await getFormData(page)).toEqual({ search: '' });
    });
  });

  test.describe(title('searchbar: form: implicit submission'), () => {
    /**
     * Counts form submissions and prevents the page from navigating, so the
     * count can be read after Enter is pressed.
     */
    const COUNT_SUBMISSIONS = `
      <script>
        window.submitCount = 0;
        document.addEventListener('submit', (ev) => {
          ev.preventDefault();
          window.submitCount++;
        });
      </script>
    `;

    /**
     * The searchbar submits the form in a timer after the keydown finishes
     * dispatching. Reading the count in a later timer makes sure that
     * submission has already run.
     */
    const getSubmitCount = (page: E2EPage) =>
      page.evaluate(() => new Promise((resolve) => setTimeout(() => resolve((window as any).submitCount))));

    test('should submit the form when Enter is pressed in its only field', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
    });

    test('should click the submit button when Enter is pressed', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
          <ion-input label="input" name="input"></ion-input>
          <button type="submit">Submit</button>
        </form>
      `,
        config
      );

      await page.evaluate(() => {
        document.querySelector('button')!.addEventListener('click', () => {
          (window as any).buttonClicked = true;
        });
      });

      await page.locator('ion-searchbar input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
      expect(await page.evaluate(() => (window as any).buttonClicked)).toBe(true);
    });

    test('should not submit the form when the submit button is disabled', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
          <button type="submit" disabled>Submit</button>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    /**
     * A searchbar blocks implicit submission the same way a text field does,
     * so pressing Enter in either field of a form that also holds the other
     * does not submit it when there is no submit button.
     */
    test('should not submit a form that also has an input and no submit button', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar input').press('Enter');
      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when a keydown listener on the form cancels Enter', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.evaluate(() => {
        document.querySelector('form')!.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
          }
        });
      });

      await page.locator('ion-searchbar input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when a keydown listener on the searchbar cancels Enter', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
        </form>
      `,
        config
      );

      await page.locator('ion-searchbar').evaluate((el: HTMLIonSearchbarElement) => {
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
          }
        });
      });

      await page.locator('ion-searchbar input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when Enter confirms an IME candidate', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-searchbar name="search"></ion-searchbar>
          <button type="submit">Submit</button>
        </form>
      `,
        config
      );

      /**
       * Playwright cannot drive an IME, so this sends the events Safari fires
       * when Enter confirms a candidate. The composition ends before the
       * keydown, which has `isComposing` set to false and a `keyCode` of 229.
       */
      await page.locator('ion-searchbar input').evaluate((input: HTMLInputElement) => {
        input.focus();
        input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true }));
        input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true, data: '日本' }));

        const keydown = new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          composed: true,
          cancelable: true,
          isComposing: false,
        });
        Object.defineProperty(keydown, 'keyCode', { value: 229 });
        input.dispatchEvent(keydown);
      });

      expect(await getSubmitCount(page)).toBe(0);
    });
  });
});

/**
 * Only the iOS theme centers the placeholder of an animated searchbar.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('searchbar: form reset alignment'), () => {
    test('should center the placeholder of an animated searchbar after a form reset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-searchbar name="search" animated="true"></ion-searchbar>
        </form>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');
      const input = searchbar.locator('input');

      await input.fill('Test value');
      await input.blur();
      await expect(searchbar).toHaveClass(/searchbar-left-aligned/);

      await page.locator('form').evaluate((form: HTMLFormElement) => form.reset());

      await expect(searchbar).not.toHaveClass(/searchbar-left-aligned/);
    });
  });
});
