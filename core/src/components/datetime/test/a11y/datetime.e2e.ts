import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions
 */
configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('datetime: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 36px;
          }
        </style>

        <div id="container" style="width: 450px;">
          <ion-datetime size="cover" show-default-title="true" show-default-buttons="true" presentation="date-time" value="2022-06-06T16:30"></ion-datetime>
        </div>
      `,
        config
      );

      const container = page.locator('#container');

      await page.locator('.datetime-ready').waitFor();

      await expect(container).toHaveScreenshot(screenshot(`datetime-scale`));
    });
  });
});

/**
 * This behavior does not differ across
 * modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('datetime: a11y'), () => {
    test('datetime should be keyboard navigable', async ({ page, browserName }) => {
      await page.setContent(
        `
        <ion-datetime value="2022-02-22T16:30:00"></ion-datetime>
    `,
        config
      );
      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

      const datetime = page.locator('ion-datetime');
      const monthYearButton = page.locator('.calendar-month-year-toggle');
      const prevButton = page.locator('.calendar-next-prev ion-button:nth-child(1)');
      const nextButton = page.locator('.calendar-next-prev ion-button:nth-child(2)');

      await page.keyboard.press(tabKey);
      await expect(monthYearButton).toBeFocused();

      await page.keyboard.press(tabKey);
      await expect(prevButton).toBeFocused();

      await page.keyboard.press(tabKey);
      await expect(nextButton).toBeFocused();

      // check value before & after selecting via keyboard
      const initialValue = await datetime.evaluate((el: HTMLIonDatetimeElement) => el.value);
      expect(initialValue).toBe('2022-02-22T16:30:00');

      await page.keyboard.press(tabKey);
      await page.waitForChanges();

      await page.keyboard.press('ArrowLeft');
      await page.waitForChanges();

      await page.keyboard.press('Enter');

      await page.waitForChanges();

      const newValue = await datetime.evaluate((el: HTMLIonDatetimeElement) => el.value);
      expect(newValue).not.toBe('2022-02-22T16:30:00');
    });

    test('buttons should be keyboard navigable', async ({ page }) => {
      await page.setContent(
        `

        <ion-datetime value="2022-02-22T16:30:00" show-default-buttons="true" show-clear-button="true"></ion-datetime>
    `,
        config
      );

      await page.locator('.datetime-ready').waitFor();

      const clearButton = page.locator('#clear-button button');
      const selectedDay = page.locator('.calendar-day-active');

      await expect(selectedDay).toHaveText('22');

      await clearButton.focus();
      await page.waitForChanges();

      await expect(clearButton).toBeFocused();
      await page.keyboard.press('Enter');

      await page.waitForChanges();

      await expect(selectedDay).toHaveCount(0);
    });

    test('should navigate through months via right arrow key', async ({ page }) => {
      await page.setContent(
        `

        <ion-datetime value="2022-02-28"></ion-datetime>
    `,
        config
      );

      await page.locator('.datetime-ready').waitFor();
      const calendarMonthYear = page.locator('ion-datetime .calendar-month-year');
      const calendarBody = page.locator('.calendar-body');
      await expect(calendarMonthYear).toHaveText('February 2022');

      await calendarBody.focus();
      await page.waitForChanges();

      await page.keyboard.press('ArrowRight');
      await page.waitForChanges();

      await expect(calendarMonthYear).toHaveText('March 2022');
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('datetime: accessibility tree'), () => {
    test('should expose the calendar with its title and buttons', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime
          presentation="date"
          value="2022-02-22"
          locale="en-US"
          show-default-title="true"
          show-default-buttons="true"
          show-clear-button="true"
        ></ion-datetime>
      `,
        config
      );

      await page.locator('.datetime-ready').waitFor();

      const datetime = page.locator('ion-datetime');

      // TODO(FW-8179): assert the selected state of February 22 once the day exposes it
      await expect(datetime).toMatchAriaSnapshot(`
        - /children: deep-equal
        - text: Select Date Tue, Feb 22
        - button "Show year picker": February 2022
        - button "Previous month"
        - button "Next month"
        - button "Tuesday, February 1": "1"
        - button "Wednesday, February 2": "2"
        - button "Thursday, February 3": "3"
        - button "Friday, February 4": "4"
        - button "Saturday, February 5": "5"
        - button "Sunday, February 6": "6"
        - button "Monday, February 7": "7"
        - button "Tuesday, February 8": "8"
        - button "Wednesday, February 9": "9"
        - button "Thursday, February 10": "10"
        - button "Friday, February 11": "11"
        - button "Saturday, February 12": "12"
        - button "Sunday, February 13": "13"
        - button "Monday, February 14": "14"
        - button "Tuesday, February 15": "15"
        - button "Wednesday, February 16": "16"
        - button "Thursday, February 17": "17"
        - button "Friday, February 18": "18"
        - button "Saturday, February 19": "19"
        - button "Sunday, February 20": "20"
        - button "Monday, February 21": "21"
        - button "Tuesday, February 22": "22"
        - button "Wednesday, February 23": "23"
        - button "Thursday, February 24": "24"
        - button "Friday, February 25": "25"
        - button "Saturday, February 26": "26"
        - button "Sunday, February 27": "27"
        - button "Monday, February 28": "28"
        - button "Cancel"
        - button "Clear"
        - button "Done"
      `);
    });

    test('should expose the month and year pickers', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime presentation="date" value="2022-02-22" locale="en-US" min="2020" max="2024"></ion-datetime>
      `,
        config
      );

      await page.locator('.datetime-ready').waitFor();

      const datetime = page.locator('ion-datetime');

      await datetime.locator('.calendar-month-year-toggle').click();
      await page.waitForChanges();

      await expect(datetime).toMatchAriaSnapshot(`
        - /children: deep-equal
        - button "Hide year picker": February 2022
        - slider "Select a month":
          - button "January"
          - button "February"
          - button "March"
          - button "April"
          - button "May"
          - button "June"
          - button "July"
          - button "August"
          - button "September"
          - button "October"
          - button "November"
          - button "December"
        - slider "Select a year":
          - button "2020"
          - button "2021"
          - button "2022"
          - button "2023"
          - button "2024"
      `);
    });

    test('should expose the time pickers with their values', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime presentation="time" value="2022-02-22T16:30" locale="en-US" minute-values="0,15,30,45"></ion-datetime>
      `,
        config
      );

      await page.locator('.datetime-ready').waitFor();

      const datetime = page.locator('ion-datetime');

      await expect(datetime).toMatchAriaSnapshot(`
        - /children: deep-equal
        - slider "Select an hour":
          - button "12"
          - button "1"
          - button "2"
          - button "3"
          - button "4"
          - button "5"
          - button "6"
          - button "7"
          - button "8"
          - button "9"
          - button "10"
          - button "11"
        - slider "Select a minute":
          - button "00"
          - button "15"
          - button "30"
          - button "45"
        - slider "Select a day period":
          - button "AM"
          - button "PM"
      `);

      /**
       * Aria snapshots do not include aria-valuetext, which is
       * what screen readers announce as the selected value.
       */
      await expect(datetime.getByRole('slider', { name: 'Select an hour' })).toHaveAttribute('aria-valuetext', '4');
      await expect(datetime.getByRole('slider', { name: 'Select a minute' })).toHaveAttribute('aria-valuetext', '30');
      await expect(datetime.getByRole('slider', { name: 'Select a day period' })).toHaveAttribute(
        'aria-valuetext',
        'PM'
      );
    });

    test('should expose the wheel pickers', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime presentation="date" prefer-wheel="true" value="2022-02-22" locale="en-US" min="2020" max="2024"></ion-datetime>
      `,
        config
      );

      await page.locator('.datetime-ready').waitFor();

      const datetime = page.locator('ion-datetime');

      await expect(datetime).toMatchAriaSnapshot(`
        - /children: deep-equal
        - slider "Select a month":
          - button "January"
          - button "February"
          - button "March"
          - button "April"
          - button "May"
          - button "June"
          - button "July"
          - button "August"
          - button "September"
          - button "October"
          - button "November"
          - button "December"
        - slider "Select a day":
          - button "1"
          - button "2"
          - button "3"
          - button "4"
          - button "5"
          - button "6"
          - button "7"
          - button "8"
          - button "9"
          - button "10"
          - button "11"
          - button "12"
          - button "13"
          - button "14"
          - button "15"
          - button "16"
          - button "17"
          - button "18"
          - button "19"
          - button "20"
          - button "21"
          - button "22"
          - button "23"
          - button "24"
          - button "25"
          - button "26"
          - button "27"
          - button "28"
        - slider "Select a year":
          - button "2020"
          - button "2021"
          - button "2022"
          - button "2023"
          - button "2024"
      `);
    });
  });
});
