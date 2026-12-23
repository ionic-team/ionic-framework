import { test, withAnimations } from './utils/test-base';
import { ionPageHidden, ionPageVisible } from './utils/test-utils';

test.describe('Navigating while a page transitions in and the next page renders late', () => {
  test('should hide the page that was transitioning in', async ({ page }) => {
    await page.goto(withAnimations('/late-render/a?ionic:mode=ios'));
    await ionPageVisible(page, 'late-render-a');

    // Push /delayed and then /c while the /a -> /b transition is still running.
    await page.evaluate(async () => {
      const router = (window as any).debugRouter;
      const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      router.push('/late-render/b');
      await wait(150);
      router.push('/late-render/delayed');
      await wait(30);
      router.push('/late-render/c');
    });

    await ionPageVisible(page, 'late-render-c');
    await ionPageHidden(page, 'late-render-a');
    await ionPageHidden(page, 'late-render-b');
    // /delayed renders about 1.5s later, so check it renders hidden and /c stays shown.
    await ionPageHidden(page, 'late-render-delayed');
    await ionPageVisible(page, 'late-render-c');
  });

  test('should hide the page that was transitioning in when going back', async ({ page }) => {
    await page.goto(withAnimations('/late-render/a?ionic:mode=ios'));
    await ionPageVisible(page, 'late-render-a');
    await page.evaluate(() => (window as any).debugRouter.push('/late-render/b'));
    await ionPageVisible(page, 'late-render-b');

    // Push /delayed and then /c while the /b -> /a transition is still running.
    await page.evaluate(async () => {
      const router = (window as any).debugRouter;
      const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      router.back();
      await wait(150);
      router.push('/late-render/delayed');
      await wait(30);
      router.push('/late-render/c');
    });

    await ionPageVisible(page, 'late-render-c');
    await ionPageHidden(page, 'late-render-a');
    // /delayed renders about 1.5s later, so check it renders hidden and /c stays shown.
    await ionPageHidden(page, 'late-render-delayed');
    await ionPageVisible(page, 'late-render-c');
  });
});
