import { expect, type Locator, type Page, test } from '@playwright/test';
import { Reports } from './ReportMenu';

export class OutstandingReportPage {
  private readonly page: Page;
  private readonly typeDropdown: Locator;
  private readonly outstandingDropdown: Locator;
  private readonly accountField: Locator;
  private readonly searchButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.typeDropdown = page.locator('select').filter({
      has: page.locator('option', { hasText: /^\s*Payable\s*$/i }),
    });
    this.outstandingDropdown = page.locator('select').filter({
      has: page.locator('option', { hasText: /^\s*All Bills\s*$/i }),
    });
    this.accountField = page.getByText('Account', { exact: true }).locator('xpath=following::input[1]');
    this.searchButton = page.locator('button:visible').filter({ hasText: /Search/i }).first();
  }

  async open(): Promise<void> {
    await test.step('Open the Outstanding Report page', async () => {
      await new Reports(this.page).openOutstandingReport();
      await expect(this.typeDropdown).toBeVisible();
      await expect(this.outstandingDropdown).toBeVisible();
      await expect(this.accountField).toBeVisible();
      await expect(this.searchButton).toBeVisible();
    });
  }

  async search(type: 'Payable' | 'Receivable', accountName: string): Promise<void> {
    await test.step(`Search Outstanding Report for ${type} bills for ${accountName}`, async () => {
      await this.typeDropdown.selectOption({ label: type });
      await this.outstandingDropdown.selectOption({ label: 'All Bills' });
      await expect(this.typeDropdown).toHaveValue(await this.optionValue(this.typeDropdown, type));
      await expect(this.outstandingDropdown)
        .toHaveValue(await this.optionValue(this.outstandingDropdown, 'All Bills'));
      await this.selectAccount(accountName);
      await this.searchButton.click();
    });
  }

  private async selectAccount(accountName: string): Promise<void> {
    const escapedName = this.escapeRegExp(accountName);
    await this.accountField.fill(accountName);
    const suggestion = this.page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(`^\\s*${escapedName}\\s*$`, 'i'),
    });
    await expect(suggestion.first()).toBeVisible();
    await suggestion.first().click();
    await expect(this.accountField).toHaveValue(new RegExp(`^${escapedName}$`, 'i'));
  }

  private async optionValue(select: Locator, label: string): Promise<string> {
    const option = select.locator('option', {
      hasText: new RegExp(`^\\s*${this.escapeRegExp(label)}\\s*$`, 'i'),
    });
    await expect(option).toHaveCount(1);
    const value = await option.getAttribute('value');
    if (value === null) {
      throw new Error(`The "${label}" option does not have a value.`);
    }
    return value;
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}