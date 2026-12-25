import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('datetime: custom'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/src/components/datetime/test/custom`, config);

      await page.locator('.datetime-ready').last().waitFor();
    });

    test('should allow styling wheel style datetimes', async ({ page }) => {
      const datetime = page.locator('#custom-wheel');

      await expect(datetime).toHaveScreenshot(screenshot(`datetime-custom-wheel`));
    });

    test('should allow styling time picker in grid style datetimes', async ({ page }) => {
      const timeButton = page.locator('#custom-grid .time-body');
      const popover = page.locator('.popover-viewport');
      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');

      await expect(timeButton).toHaveScreenshot(screenshot(`datetime-custom-time-button`));

      await timeButton.click();
      await ionPopoverDidPresent.next();

      await expect(popover).toHaveScreenshot(screenshot(`datetime-custom-time-picker`));
      await expect(timeButton).toHaveScreenshot(screenshot(`datetime-custom-time-button-active`));
    });

    test('should allow styling calendar days in grid style datetimes', async ({ page }) => {
      const datetime = page.locator('#custom-calendar-days');

      // Wait for calendar days to be rendered
      await page.waitForFunction(() => {
        const datetime = document.querySelector('#custom-calendar-days');
        const calendarDays = datetime?.shadowRoot?.querySelectorAll('.calendar-day');
        return calendarDays && calendarDays.length > 0;
      });

      await expect(datetime).toHaveScreenshot(screenshot(`datetime-custom-calendar-days`));
    });
  });

  test.describe(title('CSS shadow parts'), () => {
    test('should be able to customize wheel part within the wheel style', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30420',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(wheel) {
              background-color: red;
            }
          </style>
          <ion-datetime
            prefer-wheel="true"
            value="2020-03-14T14:23:00.000Z"
          ></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const pickerColumn = datetime.locator('ion-picker-column').first();

      const backgroundColor = await pickerColumn.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(255, 0, 0)');
    });

    test('should be able to customize wheel part within the month/year picker', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30420',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(wheel) {
              background-color: orange;
            }
          </style>
          <ion-datetime
            value="2020-03-14T14:23:00.000Z"
          ></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const monthYearButton = datetime.locator('.calendar-month-year-toggle');

      await monthYearButton.click();

      const pickerColumn = datetime.locator('ion-picker-column').first();

      const backgroundColor = await pickerColumn.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(255, 165, 0)');
    });

    test('should be able to customize wheel part within the time picker', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30420',
      });

      await page.setContent(
        `
          <style>
            ion-picker-column {
              background-color: green;
            }
          </style>
          <ion-datetime
            value="2020-03-14T14:23:00.000Z"
          ></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const timeButton = datetime.locator('.time-body');

      await timeButton.click();

      const pickerColumn = page.locator('ion-picker-column').first();

      const backgroundColor = await pickerColumn.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(0, 128, 0)');
    });

    test('should be able to customize the active time wheel item', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30837',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(wheel-item active) {
              color: red !important;
            }
          </style>
          <ion-modal id="time-picker-modal">
            <ion-datetime
              value="2020-03-14T14:23:00.000Z"
              presentation="date-time"
            ></ion-datetime>
          </ion-modal>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('#time-picker-modal').evaluate((el) => (el as HTMLIonModalElement).present());
      await ionModalDidPresent.next();
      await page.locator('.datetime-ready').waitFor();

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const ionPopoverDidDismiss = await page.spyOnEvent('ionPopoverDidDismiss');
      await datetime.locator('.time-body').click();
      await ionPopoverDidPresent.next();

      const timePopover = datetime.locator('ion-popover');
      const hourColumn = timePopover.locator('ion-picker-column').first();
      const activeOption = hourColumn.locator('ion-picker-column-option[part~="active"]');
      const getOptionTextColor = (option: typeof activeOption) =>
        option.evaluate((el) => {
          const optionText = el.shadowRoot!.querySelector('.picker-column-option-button')!;
          return window.getComputedStyle(optionText).color;
        });

      await expect(activeOption).toBeVisible();
      expect(await getOptionTextColor(activeOption)).toBe('rgb(255, 0, 0)');

      const previousValue = await activeOption.evaluate((el) => (el as HTMLIonPickerColumnOptionElement).value);
      let nextOption = hourColumn.locator('ion-picker-column-option[part~="active"] + ion-picker-column-option');
      if ((await nextOption.count()) === 0) {
        nextOption = hourColumn
          .locator('ion-picker-column-option[part~="active"]')
          .locator('xpath=preceding-sibling::ion-picker-column-option[1]');
      }
      const nextValue = await nextOption.evaluate((el) => (el as HTMLIonPickerColumnOptionElement).value);
      if (previousValue === undefined || nextValue === undefined) {
        throw new Error('Expected the time picker to contain a selected and an unselected hour');
      }

      await nextOption.click();
      await expect(activeOption).toHaveJSProperty('value', nextValue);

      const optionColors = await hourColumn.locator('ion-picker-column-option').evaluateAll((options) =>
        options.map((el) => ({
          value: (el as HTMLIonPickerColumnOptionElement).value,
          color: window.getComputedStyle(el.shadowRoot!.querySelector('.picker-column-option-button')!).color,
        }))
      );
      expect(optionColors.find((option) => option.value === nextValue)?.color).toBe('rgb(255, 0, 0)');
      expect(optionColors.find((option) => option.value === previousValue)?.color).not.toBe('rgb(255, 0, 0)');

      await page.keyboard.press('Escape');
      await ionPopoverDidDismiss.next();

      await datetime.locator('.time-body').click();
      await ionPopoverDidPresent.next();
      await expect(activeOption).toBeVisible();
      expect(await getOptionTextColor(activeOption)).toBe('rgb(255, 0, 0)');
    });

    test('should be able to customize wheel part when focused', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30420',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(wheel):focus {
              background-color: blue;
            }
          </style>
          <ion-datetime
            prefer-wheel="true"
            value="2020-03-14T14:23:00.000Z"
          ></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const pickerColumn = datetime.locator('ion-picker-column').first();

      await pickerColumn.click({ position: { x: 10, y: 10 } });

      const backgroundColor = await pickerColumn.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(0, 0, 255)');
    });

    test('should be able to customize datetime header parts', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30083',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(datetime-header) {
              background-color: orange;
            }

            ion-datetime::part(datetime-title) {
              background-color: pink;
            }

            ion-datetime::part(datetime-selected-date) {
              background-color: violet;
            }
          </style>
          <ion-datetime value="2020-03-14T14:23:00.000Z">
            <span slot="title">Select Date</span>
          </ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const header = datetime.locator('.datetime-header');
      const title = datetime.locator('.datetime-title');
      const selectedDate = datetime.locator('.datetime-selected-date');

      const headerBackgroundColor = await header.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      const titleBackgroundColor = await title.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      const selectedDateBackgroundColor = await selectedDate.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(headerBackgroundColor).toBe('rgb(255, 165, 0)');
      expect(titleBackgroundColor).toBe('rgb(255, 192, 203)');
      expect(selectedDateBackgroundColor).toBe('rgb(238, 130, 238)');
    });

    test('should be able to customize calendar header part', async ({ page }) => {
      await page.setContent(
        `
          <style>
            ion-datetime::part(calendar-header) {
              background-color: orange;
            }
          </style>
          <ion-datetime value="2020-03-14T14:23:00.000Z"></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const header = datetime.locator('.calendar-header');

      const backgroundColor = await header.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(255, 165, 0)');
    });

    test('should be able to customize month/year picker part', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/26596',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(month-year-button) {
              background-color: lightblue;
            }
          </style>
          <ion-datetime value="2020-03-14T14:23:00.000Z"></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const monthYearButton = datetime.locator('.calendar-month-year-toggle');

      const backgroundColor = await monthYearButton.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(173, 216, 230)');
    });

    test('should be able to customize navigation button parts', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30830',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(navigation-button) {
              background-color: firebrick;
            }

            ion-datetime::part(previous-button) {
              color: blue;
            }

            ion-datetime::part(next-button) {
              color: green;
            }
          </style>
          <ion-datetime value="2020-03-14T14:23:00.000Z"></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const prevButton = datetime.locator('.calendar-next-prev ion-button').first();
      const nextButton = datetime.locator('.calendar-next-prev ion-button').last();

      const prevBackgroundColor = await prevButton.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      const prevColor = await prevButton.evaluate((el) => {
        return window.getComputedStyle(el).color;
      });

      const nextBackgroundColor = await nextButton.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      const nextColor = await nextButton.evaluate((el) => {
        return window.getComputedStyle(el).color;
      });

      // Verify the navigation-button part applies the styles
      expect(prevBackgroundColor).toBe('rgb(178, 34, 34)');
      expect(nextBackgroundColor).toBe('rgb(178, 34, 34)');
      // Verify the previous-button part applies the styles
      expect(prevColor).toBe('rgb(0, 0, 255)');
      // Verify the next-button part applies the styles
      expect(nextColor).toBe('rgb(0, 128, 0)');
    });

    test('should be able to customize days of the week part', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30830',
      });

      await page.setContent(
        `
          <style>
            ion-datetime::part(calendar-days-of-week) {
              background-color: green;
            }
          </style>
          <ion-datetime value="2020-03-14T14:23:00.000Z"></ion-datetime>
        `,
        config
      );

      const datetime = page.locator('ion-datetime');
      const daysOfWeek = datetime.locator('.calendar-days-of-week');

      const backgroundColor = await daysOfWeek.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });

      expect(backgroundColor).toBe('rgb(0, 128, 0)');
    });
  });
});

/**
 * This behavior does not differ across
 * directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('datetime: custom focus'), () => {
    test('should focus the selected day and then the day after', async ({ page }) => {
      await page.goto(`/src/components/datetime/test/custom`, config);

      const datetime = page.locator('#custom-calendar-days');

      const day = datetime.locator(`.calendar-day[data-day='15'][data-month='6']`);

      await day.focus();
      await page.waitForChanges();

      await expect(day).toBeFocused();
      await expect(datetime).toHaveScreenshot(screenshot(`datetime-custom-focus-selected-calendar-day`));

      await page.keyboard.press('ArrowRight');
      await page.waitForChanges();

      const nextDay = datetime.locator(`.calendar-day[data-day='16'][data-month='6']`);

      await expect(nextDay).toBeFocused();
      await expect(datetime).toHaveScreenshot(screenshot(`datetime-custom-focus-calendar-day`));
    });
  });
});
