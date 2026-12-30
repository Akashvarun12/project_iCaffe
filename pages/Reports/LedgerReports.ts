import { expect, type Locator, type Page, test } from '@playwright/test';
import { Reports } from './ReportMenu';

export class LedgerReports {
    private readonly page: Page;
    private readonly accountField: Locator;
    private readonly searchButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.accountField = page.getByText('Account', { exact: true }).locator('xpath=following::input[1]');
        this.searchButton = page.locator('button:visible').filter({ hasText: /Search/i }).first();
    }

    async open(): Promise<void> {
        await test.step('Open the Ledger Account report', async () => {
            const reports = new Reports(this.page);
            await reports.openLedgerReports();
            await expect(this.accountField).toBeVisible();
        });
    }

    async searchAccount(accountName: string): Promise<void> {
        await test.step(`Search ledger report for ${accountName}`, async () => {
            await this.accountField.fill(accountName);
            const escapedName = accountName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const suggestion = this.page.locator('.ui-autocomplete:visible li').filter({
                hasText: new RegExp(`^\\s*${escapedName}\\s*$`, 'i'),
            });
            await expect(suggestion.first()).toBeVisible();
            await suggestion.first().click();
            await expect(this.accountField).toHaveValue(new RegExp(`^${escapedName}$`, 'i'));
            await this.searchButton.click();
        });
    }
}