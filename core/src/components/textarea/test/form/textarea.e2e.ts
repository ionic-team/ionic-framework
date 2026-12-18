import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: form'), () => {
    test('should be marked as invalid when required and empty', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="onSubmit(event)">
          <ion-textarea label="textarea" required></ion-textarea>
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

      const textarea = page.locator('ion-textarea');
      const submitButton = page.locator('button[type="submit"]');

      // Check that the textarea's browser validation is working before submission
      const validationInfo = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        if (!nativeTextarea) {
          return { isValid: false, willValidate: false, validationMessage: '', checkValidity: false };
        }
        return {
          isValid: nativeTextarea.validity.valid,
          willValidate: nativeTextarea.willValidate,
          validationMessage: nativeTextarea.validationMessage,
          checkValidity: nativeTextarea.checkValidity(),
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

      // Verify the textarea's validity is still false after submit attempt
      const isValidAfterSubmit = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        return nativeTextarea?.validity.valid ?? false;
      });
      expect(isValidAfterSubmit).toBe(false);
    });

    test('should be marked as valid when required and filled', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="onSubmit(event)">
          <ion-textarea label="textarea" required></ion-textarea>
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

      const textarea = page.locator('ion-textarea');
      const submitButton = page.locator('button[type="submit"]');

      // Type into the native textarea
      await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        if (nativeTextarea) {
          nativeTextarea.value = 'Test value';
          nativeTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Check that the textarea's browser validation is working before submission
      const isValidBeforeSubmit = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        return nativeTextarea?.validity.valid ?? false;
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

      // Verify the textarea's validity is still true after submit
      const isValidAfterSubmit = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        return nativeTextarea?.validity.valid ?? false;
      });
      expect(isValidAfterSubmit).toBe(true);
    });

    test('should set formData when submit button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-textarea label="textarea" name="textarea" required></ion-textarea>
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

      const textarea = page.locator('ion-textarea');
      const submitButton = page.locator('button[type="submit"]');

      // Type into the native textarea
      await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        if (nativeTextarea) {
          nativeTextarea.value = 'Test value';
          nativeTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Click submit button and wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Verify that the textarea's value is set
      const textareaValue = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        return nativeTextarea?.value ?? '';
      });
      expect(textareaValue).toBe('Test value');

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
      expect(formData?.['textarea']).toBe('Test value');
    });

    test('should reset formData when reset button is clicked', async ({ page }) => {
      await page.setContent(
        `
        <form onsubmit="return onSubmit(event)">
          <ion-textarea label="textarea" name="textarea" required></ion-textarea>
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

      const textarea = page.locator('ion-textarea');
      const submitButton = page.locator('button[type="submit"]');
      const resetButton = page.locator('button[type="reset"]');

      // Type into the native textarea
      await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        if (nativeTextarea) {
          nativeTextarea.value = 'Test value';
          nativeTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      // Click submit button and wait for any async operations to complete
      await submitButton.click();
      await page.waitForChanges();

      // Click reset button and wait for any async operations to complete
      await resetButton.click();
      await page.waitForChanges();

      // Verify that the textarea's value is cleared
      const textareaValue = await textarea.evaluate((el: HTMLIonTextareaElement) => {
        const nativeTextarea = el.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement | null;
        return nativeTextarea?.value ?? '';
      });
      expect(textareaValue).toBe('');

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
      expect(formData?.['textarea']).toBe('');
    });

    test('should update validity when a required textarea is enabled', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-textarea label="textarea" name="textarea" required disabled></ion-textarea>
        </form>
      `,
        config
      );

      const textarea = page.locator('ion-textarea');

      await textarea.evaluate((el: HTMLIonTextareaElement) => (el.disabled = false));
      await page.waitForChanges();

      const isValid = await page.evaluate(() => document.querySelector('form')!.checkValidity());
      expect(isValid).toBe(false);
    });

    test('should submit the value under a name set as a property', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-textarea label="textarea" value="Test value"></ion-textarea>
        </form>
      `,
        config
      );

      const textarea = page.locator('ion-textarea');
      await textarea.evaluate((el: HTMLIonTextareaElement) => (el.name = 'notes'));
      await page.waitForChanges();

      const formData = await page.evaluate(() => {
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ notes: 'Test value' });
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
          <ion-textarea label="textarea" name="textarea"></ion-textarea>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-textarea textarea').evaluate((textareaEl: HTMLTextAreaElement) => {
        textareaEl.value = 'Typed value';
        textareaEl.dispatchEvent(new Event('input', { bubbles: true }));
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ textarea: 'Typed value' });
    });

    test('should include a value set as a property in formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-textarea label="textarea" name="textarea"></ion-textarea>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-textarea').evaluate((el: HTMLIonTextareaElement) => {
        el.value = 'New value';
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({ textarea: 'New value' });
    });

    test('should leave out a value disabled as a property from formData before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-textarea label="textarea" name="textarea" value="Test value"></ion-textarea>
        </form>
      `,
        config
      );

      const formData = await page.locator('ion-textarea').evaluate((el: HTMLIonTextareaElement) => {
        el.disabled = true;
        return Object.fromEntries(new FormData(document.querySelector('form')!).entries());
      });

      expect(formData).toEqual({});
    });

    test('should report validity for required set as a property before the next render', async ({ page }) => {
      await page.setContent(
        `
        <form>
          <ion-textarea label="textarea" name="textarea"></ion-textarea>
        </form>
      `,
        config
      );

      const isValid = await page.locator('ion-textarea').evaluate((el: HTMLIonTextareaElement) => {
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
            <ion-textarea label="textarea" name="textarea" value="Test value"></ion-textarea>
          </fieldset>
        </form>
      `,
        config
      );

      const textarea = page.locator('ion-textarea');
      const nativeTextarea = textarea.locator('textarea');

      await expect(textarea).toHaveClass(/textarea-disabled/);
      await expect(nativeTextarea).toBeDisabled();

      const getFormData = () =>
        page.evaluate(() => Object.fromEntries(new FormData(document.querySelector('form')!).entries()));

      expect(await getFormData()).toEqual({});

      await page.evaluate(() => (document.querySelector('fieldset')!.disabled = false));
      await page.waitForChanges();

      await expect(textarea).not.toHaveClass(/textarea-disabled/);
      await expect(nativeTextarea).toBeEnabled();
      expect(await getFormData()).toEqual({ textarea: 'Test value' });
    });
  });
});
