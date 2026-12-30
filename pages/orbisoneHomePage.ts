import { expect, Locator, Page, test } from '@playwright/test';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';

export class OrbisOneHomePage {
  private readonly page: Page;
  private readonly userProfile: Locator;
  private readonly logoutMenuItem: Locator;

  constructor(page: Page) {
    this.page = page;

    this.userProfile = page.locator('.user-name');
    this.logoutMenuItem = page.locator('#user-drop').getByText('Sign Out', { exact: true });
  }

  

  async expectDashboardContentLoaded(): Promise<void> {
    await test.step('Verify dashboard navigation and user profile', async () => {
      await expect(this.page.getByRole('button', { name: /Dashboard/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /Admin/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /Master/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /Operations/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /Accounting/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /EDI Master/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /EDI$/ })).toBeVisible();
      await expect(this.page.getByRole('button', { name: /Reports/ })).toBeVisible();
      await expect(this.userProfile).toBeVisible();
    });


    await test.step('Verify dashboard key figures', async () => {
      await expect(this.page.getByRole('heading', { name: /Key Figures/ })).toBeVisible();
      await expect(this.page.getByText('Active Shipments', { exact: true })).toBeVisible();
      await expect(this.page.getByText('Revenue (Month)', { exact: true })).toBeVisible();
      await expect(this.page.getByText('Pending BOE / SB', { exact: true })).toBeVisible();
      await expect(this.page.getByText('Outstanding Dues', { exact: true })).toBeVisible();
    });


    await test.step('Verify dashboard quick access', async () => {
      const quickAccess = this.page.getByRole('region', { name: /Quick access/i });
      await expect(quickAccess.getByRole('heading', { name: /Quick Access/ })).toBeVisible();
      await expect(quickAccess.getByText(/EDI$/)).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Bill of Entry/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Shipping Bill/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /ICEGATE Submit – BE/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /ICEGATE Submit – SB/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Digi Signer/ })).toBeVisible();

      await expect(quickAccess.getByText(/Shipment Registration$/)).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Export Air/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Export Sea/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Import Air/ })).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Import Sea/ })).toBeVisible();

      await expect(quickAccess.getByText(/Administration$/)).toBeVisible();
      await expect(quickAccess.getByRole('link', { name: /Role Master/ })).toBeVisible();
    });
  }


  async openQuickAccessLink(name: string | RegExp): Promise<void> {
    const link = this.page.getByRole('link', { name });
    await test.step(`Open quick access link: ${String(name)}`, async () => {
      await expect(link).toBeVisible();
      await link.click();
    });
  }

  async expectQuickAccessPageOpened(): Promise<void> {
    const dashboardURL = new URL('/AccessManagement/Dashboard', OrbisOneLoginConfig.baseURL);
    await expect(this.page).toHaveURL(url => {
      return url.origin === dashboardURL.origin
        && url.pathname !== dashboardURL.pathname
        && !url.pathname.startsWith('/Access/Auth/Login');
    });
    await expect(this.page.locator('body')).toBeVisible();
    await expect(this.page.locator('body')).not.toBeEmpty();
  }

  async logout(): Promise<void> {
    await test.step('Log out of OrbisOne', async () => {
      await expect(this.userProfile).toBeVisible();
      await this.userProfile.click();
      await expect(this.logoutMenuItem).toBeVisible();
      await this.logoutMenuItem.click();
      await expect(this.page).toHaveURL(/\/Access\/Auth\/Login(?:\?|$)/);
    });
  }
}
