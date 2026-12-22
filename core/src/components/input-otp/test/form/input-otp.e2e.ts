import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input-otp: form'), () => {
    test('should set formData when submit button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-input-otp name="otp">Description</ion-input-otp>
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

      const inputOtp = page.locator('ion-input-otp');
      const submitButton = page.locator('button[type="submit"]');
      const firstInput = page.locator('ion-input-otp input').first();

      // Type into the first input box - this will fill all 4 boxes
      await firstInput.focus();
      await page.keyboard.type('1234');

      // Wait for any async operations to complete
      await page.waitForChanges();

      // Submit the form and then wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Verify that the form's validation passed
      const formValidity = await page.evaluate(() => {
        const form = document.querySelector('form');
        return form ? form.checkValidity() : null;
      });
      expect(formValidity).toBe(true);

      // Verify that the input-otp's value is set
      const inputOtpValue = await inputOtp.evaluate((el: HTMLIonInputOtpElement) => {
        return el.value ?? '';
      });
      expect(inputOtpValue).toBe('1234');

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
      expect(formData?.['otp']).toBe('1234');
    });

    test('should reset formData when reset button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-input-otp label="input-otp" name="otp"></ion-input-otp>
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

      const inputOtp = page.locator('ion-input-otp');
      const submitButton = page.locator('button[type="submit"]');
      const resetButton = page.locator('button[type="reset"]');
      const firstInput = page.locator('ion-input-otp input').first();

      // Type into the first input box - this will fill all 4 boxes
      await firstInput.focus();
      await page.keyboard.type('1234');

      // Wait for any async operations to complete
      await page.waitForChanges();

      // Submit the form and then wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Reset the form and then wait for any async operations to complete
      await resetButton.click();
      await page.waitForChanges();

      // Verify that the input-otp's value is cleared
      const inputOtpValue = await inputOtp.evaluate((el: HTMLIonInputOtpElement) => {
        return el.value ?? '';
      });
      expect(inputOtpValue).toBe('');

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
      expect(formData?.['otp']).toBe('');
    });

    /**
     * A form reset does not reach the native inputs inside the shadow root,
     * so the component resets them through a temporary form, which also
     * clears the autofilled state in Safari.
     */
    test('should reset every native input in place when the form is reset', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input-otp name="otp" value="1234">Description</ion-input-otp>
        </form>
      `,
        config
      );

      const result = await page.locator('ion-input-otp').evaluate((el: HTMLIonInputOtpElement) => {
        el.closest('form')!.reset();
        const natives = Array.from(el.shadowRoot!.querySelectorAll('input'));
        return {
          values: natives.map((native) => native.value),
          formAttributes: natives.filter((native) => native.hasAttribute('form')).length,
          shadowForm: el.shadowRoot!.querySelector('form'),
        };
      });

      expect(result).toEqual({ values: ['', '', '', ''], formAttributes: 0, shadowForm: null });
      await expect(page.locator('ion-input-otp')).toHaveJSProperty('value', '');
    });

    /**
     * The form data is read in the same task as the change, before the
     * component renders again, the way a form submitted right after the
     * value changes would read it.
     */
    test('should include a value set as a property in formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input-otp name="otp">Description</ion-input-otp>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-input-otp').evaluate((el: HTMLIonInputOtpElement) => {
        el.value = '1234';
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ otp: '1234' });
    });

    test('should leave out a value disabled as a property from formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-input-otp name="otp" value="1234"></ion-input-otp>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-input-otp').evaluate((el: HTMLIonInputOtpElement) => {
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
            <ion-input-otp name="otp" value="1234">Description</ion-input-otp>
          </fieldset>
        </form>
      `,
        config
      );

      const inputOtp = page.locator('ion-input-otp');
      const nativeInputs = inputOtp.locator('input');

      await expect(inputOtp).toHaveClass(/input-otp-disabled/);
      for (const nativeInput of await nativeInputs.all()) {
        await expect(nativeInput).toBeDisabled();
      }

      const getFormData = () =>
        page.evaluate(() => Object.fromEntries(new FormData(document.querySelector('form')!).entries()));

      expect(await getFormData()).toEqual({});

      await page.evaluate(() => (document.querySelector('fieldset')!.disabled = false));
      await page.waitForChanges();

      await expect(inputOtp).not.toHaveClass(/input-otp-disabled/);
      for (const nativeInput of await nativeInputs.all()) {
        await expect(nativeInput).toBeEnabled();
      }
      expect(await getFormData()).toEqual({ otp: '1234' });
    });
  });
});
