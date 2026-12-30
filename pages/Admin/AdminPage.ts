import { expect, type Locator, type Page, test } from '@playwright/test';

export class AdminPage {

    private readonly page: Page;
    private readonly adminMenu: Locator;
    private readonly ApprovalSystem: Locator;



    constructor(page: Page) {
        this.page = page;
        this.adminMenu = page.getByRole('button', { name: 'Admin' });
        this.ApprovalSystem = page.getByRole('link', { name: 'Approval System' });
    }


    async openApprovalSystem(): Promise<void> {
        await test.step('Open the Approval System page', async () => {
            await this.adminMenu.click();
            await this.ApprovalSystem.click();
            await expect(this.page).toHaveURL(/\/Access\/ApprovalSystem/i);
        })}

    }

