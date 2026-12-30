import { expect, type Locator, type Page, test } from '@playwright/test';


export class ApprovalSystemPage {
  private readonly page: Page;
  private readonly partyMasterLink: Locator;
  private readonly statusFilter: Locator;
  private readonly partySearchTextbox: Locator;
  private readonly approveButton: Locator;
  private readonly quotationMasterLink: Locator;
  private readonly salesInvoiceMasterLink: Locator;
  private readonly purchaseBookingMasterLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.partyMasterLink = page.getByRole('link', { name: /Party Master\s+\d+/ });
    this.quotationMasterLink = page.getByRole('link', { name: /Quotation\s+\d+/ });
    this.salesInvoiceMasterLink = page.getByRole('link', { name: /Sale Invoice\s+\d+/ });
    this.purchaseBookingMasterLink = page.getByRole('link', { name: /Purchase Booking\s+\d+/i });
    this.statusFilter = page.locator('select').filter({
      has: page.locator('option', { hasText: /^All$/ }),
    });
    this.partySearchTextbox = page.getByPlaceholder('Number or party');
    this.approveButton = page.locator('button:visible').filter({ hasText: /Approve/ }).last();
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify the Approval System page is open', async () => {
      await expect(this.page).toHaveURL(/\/Access\/ApprovalSystem\/Approval/i);
      await expect(this.page.getByRole('heading', { name: 'Approval Dashboard' })).toBeVisible();
      await expect(this.partyMasterLink).toBeVisible();
    });
  }

  async openPartyMaster(): Promise<void> {
    await test.step('Open Party Master from the approval list', async () => {
      await this.partyMasterLink.click();
      await expect(this.partySearchTextbox).toBeVisible();
    });
  }

  async openQuotationMaster(): Promise<void> {
    await test.step('Open Quotation from the approval list', async () => {
      await this.quotationMasterLink.click();
      await expect(this.partySearchTextbox).toBeVisible();
    });
  }

  async openSalesInvoiceMaster(): Promise<void> {
    await test.step('Open Sales Invoice from the approval list', async () => {
      await this.salesInvoiceMasterLink.click();
      await expect(this.partySearchTextbox).toBeVisible();
    });
  }

  async openPurchaseBookingMaster(): Promise<void> {
    await test.step('Open Purchase Booking from the approval list', async () => {
      await this.purchaseBookingMasterLink.click();
      await expect(this.partySearchTextbox).toBeVisible();
    });
  }


  async searchParty(partyName: string): Promise<Locator> {
    return test.step(`Search Party For Approval: ${partyName}`, async () => {
      return this.searchApprovalRequest(partyName, 'All');
    });
  }

  async searchQuotation(quotationNumber: string): Promise<Locator> {
    return test.step(`Search Quotation For Approval: ${quotationNumber}`, async () => {
      return this.searchApprovalRequest(quotationNumber, 'All');
    });
  }

  async searchSalesInvoice(invoiceNumber: string): Promise<Locator> {
    return test.step(`Search Sales Invoice For Approval: ${invoiceNumber}`, async () => {
      return this.searchApprovalRequest(invoiceNumber, 'All');
    });
  }

  async searchPurchaseBooking(invoiceNumber: string): Promise<Locator> {
    return test.step(`Search Purchase Booking For Approval: ${invoiceNumber}`, async () => {
      return this.searchApprovalRequest(invoiceNumber, 'All');
    });
  }


  async openReview(partyRow: Locator): Promise<void> {
    await test.step('Review the matching approval request', async () => {
      await partyRow.getByRole('button', { name: 'Review' }).click();
    });
  }

  async approveParty(partyRow: Locator): Promise<void> {
    await test.step('Approve the Party', async () => {
      await this.approveRequest(partyRow);
    });
  }

  async approveQuotation(quotationRow: Locator): Promise<string> {
    return test.step('Approve the Quotation', async () => {
      const approvalMessage = await this.approveRequest(quotationRow);
      const approvedNumber = approvalMessage.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim();
      if (!approvedNumber) {
        throw new Error(`Could not read the approved quotation number from: "${approvalMessage}"`);
      }
      return approvedNumber;
    });
  }

  async approveSalesInvoice(invoiceRow: Locator): Promise<string> {
    return test.step('Approve the Sales Invoice', async () => {
      const approvalMessage = await this.approveRequest(invoiceRow);
      const approvedNumber = approvalMessage.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim();
      if (!approvedNumber) {
        throw new Error(`Could not read the approved sales invoice number from: "${approvalMessage}"`);
      }
      return approvedNumber;
    });
  }

  async approvePurchaseBooking(invoiceRow: Locator): Promise<string> {
    return test.step('Approve the Purchase Booking', async () => {
      const approvalMessage = await this.approveRequest(invoiceRow);
      const approvedNumber = approvalMessage.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim();
      if (!approvedNumber) {
        throw new Error(`Could not read the approved Purchase Booking number from: "${approvalMessage}"`);
      }
      return approvedNumber;
    });
  }



  async verifyApprovedParty(partyName: string): Promise<void> {
    await test.step(`Verify approved status for ${partyName}`, async () => {
      await this.verifyApprovedRequest(partyName);
    });
  }

  async verifyApprovedQuotation(quotationNumber: string): Promise<void> {
    await test.step(`Verify approved status for quotation ${quotationNumber}`, async () => {
      await this.verifyApprovedRequest(quotationNumber);
    });
  }

  async verifyApprovedSalesInvoice(invoiceNumber: string): Promise<void> {
    await test.step(`Verify approved status for sales invoice ${invoiceNumber}`, async () => {
      await this.verifyApprovedRequest(invoiceNumber);
    });
  }

  async verifyApprovedPurchaseBooking(invoiceNumber: string): Promise<void> {
    await test.step(`Verify approved status for Purchase Booking ${invoiceNumber}`, async () => {
      await this.verifyApprovedRequest(invoiceNumber);
    });
  }

  private async searchApprovalRequest(
    searchText: string,
    status: 'All' | 'Approved'
  ): Promise<Locator> {
    await this.statusFilter.selectOption({ label: status });
    await this.partySearchTextbox.fill(searchText);
    await this.partySearchTextbox.press('Enter');

    const requestRow = this.page.getByRole('row').filter({ hasText: searchText });
    await expect(requestRow).toBeVisible();
    return requestRow;
  }

  private async approveRequest(requestRow: Locator): Promise<string> {
    const transactionNumber = (await requestRow.locator('[role="gridcell"]').nth(1).innerText()).trim();
    await this.approveButton.click();
    const approvalDialog = this.page.locator('#apModal');
    await expect(approvalDialog).toBeVisible();
    const confirmApprovalButton = approvalDialog.locator('button:visible').filter({ hasText: /^Approve$/ });
    await expect(confirmApprovalButton).toBeEnabled();
    await confirmApprovalButton.click();
    await expect(approvalDialog).toBeHidden();
    const escapedTransactionNumber = transactionNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const successToast = this.page.locator('#toast-container .toast-success').filter({
      hasText: new RegExp(`${escapedTransactionNumber}\\s+approved`, 'i'),
    });
    await expect(successToast)
      .toContainText(new RegExp(`${transactionNumber} approved`, 'i'));
    const approvalMessage = (await successToast.innerText()).trim();
    await expect(requestRow).toBeHidden();
    return approvalMessage;
  }

  private async verifyApprovedRequest(searchText: string): Promise<void> {
    const approvedRow = await this.searchApprovalRequest(searchText, 'Approved');
    await expect(approvedRow).toContainText(/Approved/i);
  }
}
