import { expect, Locator, Page, test } from '@playwright/test';

export class Master {
    private readonly page: Page;
    private readonly masterMenu: Locator;
    private readonly partyPage: Locator;

    constructor(page: Page) {
        this.page = page;
        this.masterMenu = page.getByRole('button', { name: /^[^A-Za-z]*Master$/ });
        this.partyPage = page.locator('a.mega-link[href="/Master/PartyMaster/PartyMaster"]');
    }


    async openPartyPage(): Promise<void> {
      await expect(this.masterMenu).toBeVisible();
      await this.masterMenu.click();
    await test.step('Open Party page under Master Menu', async () => {
      await expect(this.partyPage).toBeVisible();
      await this.partyPage.click();
    });
  }

}