import { expect, type Locator, type Page, test } from '@playwright/test';

export class Reports {

    private readonly page: Page;
    private readonly ReportsMenu: Locator;
    private readonly LedgerReports: Locator;
    private readonly OutstandingReport: Locator;



    constructor(page: Page) {
        this.page = page;
        this.ReportsMenu = page.getByRole('button', { name: 'Reports' });
        this.LedgerReports = page.locator('a.mega-link[href="/Reports/ReportsAccount/Ledger"]');
        this.OutstandingReport = page.locator('a.mega-link[href="/Reports/ReportsAccount/Outstanding"]');
    }


    async openLedgerReports(): Promise<void> {
        await test.step('Open the Ledger Reports page', async () => {
            await this.ReportsMenu.click();
            await this.LedgerReports.click();
            await expect(this.page).toHaveURL(/\/Reports\/ReportsAccount\/Ledger(?:\?|$)/i);
        })
    }

    
    async openOutstandingReport(): Promise<void> {
        await test.step('Open the Outstanding Report page', async () => {
            await this.ReportsMenu.click();
            await this.OutstandingReport.click();
            await expect(this.page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding(?:\?|$)/i);
        })
    }







    }
