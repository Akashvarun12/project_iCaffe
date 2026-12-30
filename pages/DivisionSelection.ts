import { expect, type Locator, type Page, test } from '@playwright/test';

export class DivisionSelectionPage {
  private readonly divisionTrigger: Locator;
  private readonly divisionDropdown: Locator;
  private readonly divisionLabel: Locator;
  private readonly branchTrigger: Locator;
  private readonly branchDropdown: Locator;
  private readonly branchLabel: Locator;

  constructor(page: Page) {
    this.divisionTrigger = page.locator('#div-wrap .ctx-pill');
    this.divisionDropdown = page.locator('#div-drop');
    this.divisionLabel = page.locator('#div-label');
    this.branchTrigger = page.locator('#branch-wrap .ctx-pill');
    this.branchDropdown = page.locator('#branch-drop');
    this.branchLabel = page.locator('#branch-label');
  }

  async expectSelectionControlsVisible(): Promise<void> {
    await test.step('Verify division and branch selectors are available', async () => {
      await expect(this.divisionTrigger).toBeVisible();
      await expect(this.branchTrigger).toBeVisible();
    });
  }

  async expectSelectedDivision(division: string): Promise<void> {
    await expect(this.divisionLabel).toHaveText(division);
  }

  async selectDivision(division: string): Promise<void> {
    await test.step(`Select division: ${division}`, async () => {
      await this.divisionTrigger.click();

     // await expect(this.divisionDropdown).toBeVisible();

      const option = this.divisionDropdown.locator('.ctx-drop-item').filter({
        hasText: new RegExp(`^${this.escapeRegExp(division)}`),
      });
      await expect(option).toHaveCount(1);
      await option.click();
      await this.expectSelectedDivision(division);
    });
  }

  async selectBranch(branch: string): Promise<void> {
    await test.step(`Select branch: ${branch}`, async () => {
      await this.branchTrigger.click();
      await expect(this.branchDropdown).toBeVisible();

      const option = this.branchDropdown.locator('.ctx-drop-item').filter({
        hasText: new RegExp(`^${this.escapeRegExp(branch)}`),
      });
      await expect(option).toHaveCount(1);
      await option.click();
      await expect(this.branchLabel).toHaveText(branch);
    });
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
