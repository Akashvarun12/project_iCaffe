import { expect, type Locator, type Page, test } from '@playwright/test';

export class AccountingPage {

    private readonly page: Page;
    private readonly AccountingMenu: Locator;
    private readonly LedgerAccountPage: Locator;
    private readonly ReceiptVoucher: Locator;
    private readonly TradeInvoice: Locator ;
    private readonly paymentVoucher: Locator;
    private readonly nonTradeInvoice: Locator;




    constructor(page: Page) {
        this.page = page;
        this.AccountingMenu = page.getByRole('button', { name: 'Accounting' });
        this.LedgerAccountPage = page.getByRole('link', { name: 'Ledger Account' });
        this.ReceiptVoucher = page.getByRole('link', { name: 'Receipt' });
        this.TradeInvoice = page.locator('a.mega-link[href="/Account/Purchase/purchase"]');
        this.paymentVoucher = page.locator('a.mega-link[href="/Account/Payment/payment"]');
        this.nonTradeInvoice = page.getByRole('link', { name: /Non Trade Invoice/i });

    }


    async openLedgerAccountPage(): Promise<void> {
        await test.step('Open Ledger Account page under the Accounting menu', async () => {
            await this.AccountingMenu.click();
            await this.LedgerAccountPage.click();
            await expect(this.page).toHaveURL(/\/Account\/LedgerAccount/i);
        })
    }


    async openReceiptVoucherPage(): Promise<void> {
        await test.step('Open Receipt Voucher page under the Accounting menu', async () => {
            await this.AccountingMenu.click();
            await this.page.waitForTimeout(1_000);
            await this.ReceiptVoucher.click();
            await expect(this.page).toHaveURL(/\/Account\/Receipt/i);
        })
    }


    async openTradeInvoicePage(): Promise<void> {
        await test.step('Open Trade Invoice page under the Accounting menu', async () => {
            await this.AccountingMenu.click();
            await this.TradeInvoice.click();
            await expect(this.page).toHaveURL(/\/Account\/Purchase\/purchase/i);
        })
    }

    async openNonTradeInvoicePage(): Promise<void> {
        await test.step('Open Non-Trade Invoice page under the Accounting menu', async () => {
            await this.AccountingMenu.click();
            await this.nonTradeInvoice.click();
            await expect(this.page).toHaveURL(/\/Account\/NonTrade\/NonTrade/i);
        })
    }


    
    async openPaymentVoucherPage(): Promise<void> {
        await test.step('Open Payment Voucher page under the Accounting menu', async () => {
            await this.AccountingMenu.click();
            await this.page.waitForTimeout(1_000);
            await this.paymentVoucher.click();
            await expect(this.page).toHaveURL(/\/Account\/Payment/i);
        })
    }





}
    