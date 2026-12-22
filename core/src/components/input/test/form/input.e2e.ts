import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: form'), () => {
    test('should be marked as invalid when required and empty', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="onSubmit(event)">
          <ion-input label="input" required></ion-input>
          <button type="submit">Submit</button>
        </form>
        <script>
          function onSubmit(event) {
            window.formSubmitted = true;
            event.preventDefault();
            return false;
          }
        </script>
      `,
        config
      );

      let formSubmitted = false;

      const input = page.locator('ion-input');
      const submitButton = page.locator('button[type="submit"]');

      // Check that the input's browser validation is working before submission
      const validationInfo = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        if (!nativeInput) {
          return { isValid: false, willValidate: false, validationMessage: '', checkValidity: false };
        }
        return {
          isValid: nativeInput.validity.valid,
          willValidate: nativeInput.willValidate,
          validationMessage: nativeInput.validationMessage,
          checkValidity: nativeInput.checkValidity(),
        };
      });

      expect(validationInfo.willValidate).toBe(true);
      expect(validationInfo.isValid).toBe(false);
      expect(validationInfo.checkValidity).toBe(false);
      expect(validationInfo.validationMessage.length).toBeGreaterThan(0);

      // Click submit button - browser validation should prevent form submission
      // and show the native validation popup
      await submitButton.click();

      // Wait for any async operations to complete
      await page.waitForChanges();

      // Check that form was not submitted (browser validation prevented it)
      formSubmitted = await page.evaluate(() => (window as any).formSubmitted ?? false);
      expect(formSubmitted).toBe(false);

      // Verify that the form's validation was triggered and it's invalid
      const formValidity = await page.evaluate(() => {
        const form = document.querySelector('form');
        return form ? form.checkValidity() : null;
      });
      expect(formValidity).toBe(false);

      // Verify the input's validity is still false after submit attempt
      const isValidAfterSubmit = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        return nativeInput?.validity.valid ?? false;
      });
      expect(isValidAfterSubmit).toBe(false);
    });

    test('should be marked as valid when required and filled', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="onSubmit(event)">
          <ion-input label="input" required></ion-input>
          <button type="submit">Submit</button>
        </form>
        <script>
          function onSubmit(event) {
            window.formSubmitted = true;
            event.preventDefault();
            return false;
          }
        </script>
      `,
        config
      );

      const input = page.locator('ion-input');
      const submitButton = page.locator('button[type="submit"]');

      // Type into the native input
      await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        if (nativeInput) {
          nativeInput.value = 'Test value';
          nativeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Check that the input's browser validation is working before submission
      const isValidBeforeSubmit = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        return nativeInput?.validity.valid ?? false;
      });
      expect(isValidBeforeSubmit).toBe(true);

      // Click submit button - form should submit since validation passes
      await submitButton.click();

      // Wait for any async operations to complete
      await page.waitForChanges();

      // Check that form was submitted (validation passed)
      const formSubmitted = await page.evaluate(() => (window as any).formSubmitted ?? false);
      expect(formSubmitted).toBe(true);

      // Verify that the form's validation passed
      const formValidity = await page.evaluate(() => {
        const form = document.querySelector('form');
        return form ? form.checkValidity() : null;
      });
      expect(formValidity).toBe(true);

      // Verify the input's validity is still true after submit
      const isValidAfterSubmit = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        return nativeInput?.validity.valid ?? false;
      });
      expect(isValidAfterSubmit).toBe(true);
    });

    test('should set formData when submit button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-input label="input" name="input" required></ion-input>
          <button type="submit">Submit</button>
        </form>
        <script>
          function onSubmit(event) {
            window.formSubmitted = true;
            event.preventDefault();
            return false;
          }
        </script>
      `,
        config
      );

      const input = page.locator('ion-input');
      const submitButton = page.locator('button[type="submit"]');

      // Type into the native input
      await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        if (nativeInput) {
          nativeInput.value = 'Test value';
          nativeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Click submit button and wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Verify that the input's value is set
      const inputValue = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        return nativeInput?.value ?? '';
      });
      expect(inputValue).toBe('Test value');

      // Verify that the formData is set
      const formData = await page.evaluate(() => {
        const form = document.querySelector('form');
        if (!form) {
          return null;
        }
        const formData = new FormData(form);
        const entries: Record<string, string> = {};
        for (const [key, value] of formData.entries()) {
          entries[key] = value.toString();
        }
        return entries;
      });
      expect(formData).toBeDefined();
      expect(formData?.['input']).toBe('Test value');
    });

    test('should reset formData when reset button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-input label="input" name="input" required></ion-input>
          <button type="submit">Submit</button>
          <button type="reset">Reset</button>
        </form>
        <script>
          function onSubmit(event) {
            window.formSubmitted = true;
            event.preventDefault();
            return false;
          }
        </script>
      `,
        config
      );

      const input = page.locator('ion-input');
      const submitButton = page.locator('button[type="submit"]');
      const resetButton = page.locator('button[type="reset"]');

      // Type into the native input
      await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        if (nativeInput) {
          nativeInput.value = 'Test value';
          nativeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Click submit button and wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Click reset button and wait for any async operations to complete
      await resetButton.click();
      await page.waitForChanges();

      // Verify that the input's value is cleared
      const inputValue = await input.evaluate((el: HTMLIonInputElement) => {
        const nativeInput = el.shadowRoot?.querySelector('input') as HTMLInputElement | null;
        return nativeInput?.value ?? '';
      });
      expect(inputValue).toBe('');

      // Verify that the formData is cleared
      const formData = await page.evaluate(() => {
        const form = document.querySelector('form');
        if (!form) {
          return null;
        }
        const formData = new FormData(form);
        const entries: Record<string, string> = {};
        for (const [key, value] of formData.entries()) {
          entries[key] = value.toString();
        }
        return entries;
      });
      expect(formData?.['input']).toBe('');
    });

    test('should not include the value in formData when disabled', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input" value="Test value" disabled></ion-input>
        </form>
      `,
        config
      );

      const getFormData = () =>
        page.evaluate(() => {
          const form = document.querySelector('form')!;
          return Object.fromEntries(new FormData(form).entries());
        });

      expect(await getFormData()).toEqual({});

      const input = page.locator('ion-input');
      await input.evaluate((el: HTMLIonInputElement) => (el.disabled = false));
      await page.waitForChanges();

      expect(await getFormData()).toEqual({ input: 'Test value' });
    });

    test('should report validity from the native input constraints', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input" type="email" value="not-an-email"></ion-input>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');

      const getValidity = () =>
        page.evaluate(() => {
          const form = document.querySelector('form')!;
          return form.checkValidity();
        });

      expect(await getValidity()).toBe(false);

      await input.evaluate((el: HTMLIonInputElement) => (el.value = 'test@example.com'));
      await page.waitForChanges();

      expect(await getValidity()).toBe(true);
    });

    test('should update validity when required changes', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');

      const getValidity = () =>
        page.evaluate(() => {
          const form = document.querySelector('form')!;
          return form.checkValidity();
        });

      expect(await getValidity()).toBe(true);

      await input.evaluate((el: HTMLIonInputElement) => (el.required = true));
      await page.waitForChanges();

      await expect(input).toHaveAttribute('required');
      expect(await getValidity()).toBe(false);
    });

    test('should update validity when a required input is enabled', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input" required disabled></ion-input>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');

      await input.evaluate((el: HTMLIonInputElement) => (el.disabled = false));
      await page.waitForChanges();

      const isValid = await page.evaluate(() => document.querySelector('form')!.checkValidity());
      expect(isValid).toBe(false);
    });

    test('should update validity when a constraint changes after load', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input" type="number" value="5" min="1" max="10"></ion-input>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');

      const getValidity = () => page.evaluate(() => document.querySelector('form')!.checkValidity());

      expect(await getValidity()).toBe(true);

      await input.evaluate((el: HTMLIonInputElement) => (el.min = '6'));
      await page.waitForChanges();

      expect(await getValidity()).toBe(false);

      await input.evaluate((el: HTMLIonInputElement) => (el.min = '1'));
      await page.waitForChanges();

      expect(await getValidity()).toBe(true);
    });

    test('should submit the value under a name set as a property', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" value="Test value"></ion-input>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');
      await input.evaluate((el: HTMLIonInputElement) => (el.name = 'email'));
      await page.waitForChanges();

      const formData = await page.evaluate(() => {
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ email: 'Test value' });
    });

    /**
     * A form reset does not reach the native input inside the shadow root,
     * so the input resets it through a temporary form, which also clears
     * the autofilled state in Safari.
     */
    test('should reset the native input in place when the form is reset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      await nativeInput.fill('Test value');

      const result = await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => {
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
      await expect(page.locator('ion-input')).toHaveJSProperty('value', '');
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
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-input input').evaluate((inputEl: HTMLInputElement) => {
        inputEl.value = 'Typed value';
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ input: 'Typed value' });
    });

    test('should include a value set as a property in formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => {
        el.value = 'New value';
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ input: 'New value' });
    });

    test('should leave out a value disabled as a property from formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input" value="Test value"></ion-input>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => {
        el.disabled = true;
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({});
    });

    test('should report validity for required set as a property before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      const isValid = await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => {
        el.required = true;
        return document.querySelector('form')!.checkValidity();
      });

      expect(isValid).toBe(false);
    });

    test('should be disabled by a disabled fieldset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <fieldset disabled>
            <ion-input label="input" name="input" value="Test value"></ion-input>
          </fieldset>
        </form>
      `,
        config
      );

      const input = page.locator('ion-input');
      const nativeInput = input.locator('input');

      await expect(input).toHaveClass(/input-disabled/);
      await expect(nativeInput).toBeDisabled();

      const getFormData = () =>
        page.evaluate(() => Object.fromEntries(new FormData(document.querySelector('form')!).entries()));

      expect(await getFormData()).toEqual({});

      await page.evaluate(() => (document.querySelector('fieldset')!.disabled = false));
      await page.waitForChanges();

      await expect(input).not.toHaveClass(/input-disabled/);
      await expect(nativeInput).toBeEnabled();
      expect(await getFormData()).toEqual({ input: 'Test value' });
    });
  });

  test.describe(title('input: form: implicit submission'), () => {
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
     * The input submits the form in a timer after the keydown finishes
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
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
    });

    test('should click the submit button when Enter is pressed', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <ion-input label="input 2" name="input2"></ion-input>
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

      await page.locator('ion-input').first().locator('input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
      expect(await page.evaluate(() => (window as any).buttonClicked)).toBe(true);
    });

    test('should click an image button when it is the first submit button', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <ion-input label="input 2" name="input2"></ion-input>
          <input type="image" alt="Submit" />
          <button type="submit">Submit</button>
        </form>
      `,
        config
      );

      await page.evaluate(() => {
        document.querySelector('input[type="image"]')!.addEventListener('click', () => {
          (window as any).imageButtonClicked = true;
        });
      });

      await page.locator('ion-input').first().locator('input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
      expect(await page.evaluate(() => (window as any).imageButtonClicked)).toBe(true);
    });

    test('should not submit the form when the submit button is disabled', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <button type="submit" disabled>Submit</button>
        </form>
      `,
        config
      );

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit a form that has several fields and no submit button', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <ion-input label="input 2" name="input2"></ion-input>
        </form>
      `,
        config
      );

      await page.locator('ion-input').first().locator('input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should submit the form when its other field does not block implicit submission', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <input type="checkbox" name="checkbox" />
        </form>
      `,
        config
      );

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(1);
    });

    test('should not submit a form that also has a native text field and no submit button', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
          <input type="text" name="text" />
        </form>
      `,
        config
      );

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when a keydown listener cancels Enter', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      await page.evaluate(() => {
        const form = document.querySelector('form')!;
        form.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
          }
        });
      });

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when a keydown listener on the input cancels Enter', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
        </form>
      `,
        config
      );

      await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => {
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
          }
        });
      });

      await page.locator('ion-input input').press('Enter');

      expect(await getSubmitCount(page)).toBe(0);
    });

    test('should not submit the form when Enter confirms an IME candidate', async ({ page }) => {
      await page.setContent(
        `
        ${COUNT_SUBMISSIONS}
        <form>
          <ion-input label="input" name="input"></ion-input>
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
      await page.locator('ion-input input').evaluate((input: HTMLInputElement) => {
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
