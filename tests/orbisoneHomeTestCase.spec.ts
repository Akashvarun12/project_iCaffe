
import { OrbisOneHomePage } from '../pages/orbisoneHomePage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OrbisOnePartyPage } from '../pages/Master/orbisonePartyPage';


const quickAccessLinks: Array<{ title: string; name: RegExp }> = [
  { title: 'Bill of Entry', name: /Bill of Entry/ },
  { title: 'Shipping Bill', name: /Shipping Bill/ },
  { title: 'ICEGATE Submit - BE', name: /ICEGATE Submit\s*[–-]\s*BE/ },
  { title: 'ICEGATE Submit - SB', name: /ICEGATE Submit\s*[–-]\s*SB/ },
  { title: 'Digi Signer', name: /Digi Signer/ },
  { title: 'Export Air', name: /Export Air/ },
  { title: 'Export Sea', name: /Export Sea/ },
  { title: 'Import Air', name: /Import Air/ },
  { title: 'Import Sea', name: /Import Sea/ },
  { title: 'Role Master', name: /Role Master/ },
];

test.describe('OrbisOne home page full coverage', () => {
  let context: BrowserContext;
  let page: Page;
  let homePage: OrbisOneHomePage;
  let loginPage: OrbisOneLoginPage;



  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );
    homePage = new OrbisOneHomePage(page);
  });


  test.afterAll(async () => {
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.logout();
  });

  test('TC- 01 - Dashboard Home Page Details', async () => {
    await homePage.expectDashboardContentLoaded();
  });


  test('TC-02 - Open and validate all Quick Access links', async () => {
    const dashboardUrl = new URL('/AccessManagement/Dashboard', OrbisOneLoginConfig.baseURL).toString();

    for (const { title, name } of quickAccessLinks) {
      await test.step(`Open and validate Quick Access: ${title}`, async () => {
        const link = page.getByRole('link', { name });
        const href = await link.getAttribute('href');
        expect(href, `${title} should have a destination URL`).toBeTruthy();

        if (!href) {
          throw new Error(`${title} Quick Access link has no destination URL`);
        }

        await homePage.openQuickAccessLink(name);
        await expect(page).toHaveURL(new URL(href, OrbisOneLoginConfig.baseURL).toString());
        await homePage.expectQuickAccessPageOpened();

        await page.goto(dashboardUrl, { waitUntil: 'domcontentloaded' });
        await homePage.expectDashboardContentLoaded();
      });
    }
  });


});
