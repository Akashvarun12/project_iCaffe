import { expect, type Locator, type Page, test } from '@playwright/test';

export class LedgerAccountPage {
  private readonly page: Page;
  private readonly partyTextbox: Locator;
  private readonly underGroupTextbox: Locator;
  private readonly addButton: Locator;
  private readonly accountSearchTextbox: Locator;
  private readonly accountRows: Locator;
  private readonly accountCreatedField: Locator;
  private readonly accountNameTextbox: Locator;

  constructor(page: Page) {
    this.page = page;
    this.partyTextbox = page.locator('#txtPartyname');
    this.underGroupTextbox = page.locator('#Group');
    this.addButton = page.locator('#Add');
    this.accountSearchTextbox = page.locator('#AccountSearch');
    this.accountRows = page.locator('#tableAccount [role="row"]');
    this.accountCreatedField = page.locator('#AccountCreatedStatus');
    this.accountNameTextbox = page.locator('#AccountName');
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Ledger Account page is open', async () => {
      await expect(this.page).toHaveURL(/\/Account\/LedgerAccount/i);
      await expect(this.partyTextbox).toBeVisible();
      await expect(this.underGroupTextbox).toBeVisible();
      await expect(this.accountSearchTextbox).toBeVisible();
      await expect(this.addButton).toBeVisible();
    });
  }

  async createLedgerAccount(partyName: string, underGroup: string): Promise<void> {
    await test.step(`Create ledger account for ${partyName}`, async () => {
      await this.selectAutocompleteValue(this.partyTextbox, partyName);
      await this.selectAutocompleteValue(this.underGroupTextbox, underGroup);
      await expect(this.partyTextbox).toHaveAttribute('alt', /^\d+$/);
      await expect(this.underGroupTextbox).toHaveAttribute('alt', /^\d+$/);
      await expect(this.accountNameTextbox).toHaveValue(
        new RegExp(`^${partyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      );

      await expect(this.accountCreatedField).toHaveText(/^(Yes|No)$/i);
      if ((await this.accountCreatedField.innerText()).trim().toLowerCase() === 'no') {
        const debuggerSession = await this.page.context().newCDPSession(this.page);
        try {
          await debuggerSession.send('Debugger.enable');
          await debuggerSession.send('Debugger.setSkipAllPauses', { skip: true });
          await this.addButton.click();
          await this.addButton.click();
          await expect(this.page.getByText(/Account saved successfully/i)).toBeVisible();
        } finally {
          await debuggerSession.detach();
        }
      }

      const accountRow = await this.searchAndSelectAccount(partyName);
      await expect(this.underGroupTextbox).toHaveValue(
        new RegExp(`^${underGroup.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      );
      await expect(this.accountCreatedField).toHaveText(/^Yes$/i);
    });
  }

  private async selectAutocompleteValue(field: Locator, value: string): Promise<void> {
    await field.fill(value);
    const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const suggestion = this.page
      .getByText(new RegExp(`^\\s*${escapedValue}\\s*$`, 'i'))
      .last();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(field).toHaveValue(new RegExp(`^${escapedValue}$`, 'i'));
  }

  private async searchAndSelectAccount(accountName: string): Promise<Locator> {
    await this.accountSearchTextbox.fill(accountName);

    const escapedName = accountName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const accountNameCell = this.page.locator('#tableAccount [role="gridcell"]').filter({
      hasText: new RegExp(`^\\s*${escapedName}\\s*$`, 'i'),
    });
    const accountRow = this.accountRows.filter({ has: accountNameCell });

    await accountNameCell.click();
    return accountRow;
  }
}
