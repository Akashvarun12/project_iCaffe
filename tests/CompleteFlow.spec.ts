import { expect as playwrightExpect, test, type BrowserContext, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { faker } from '@faker-js/faker';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOnePartyPage } from '../pages/Master/orbisonePartyPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { Master } from '../pages/Master/MasterMenu';
import completeTestFlowData from '../test-data/completeTestFlowData.json';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { LedgerAccountPage } from '../pages/Accounting/LedgerAccountPage';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { ShipmentRegistrationPage } from '../pages/Operation/ShipmentRegistrationPage';
import { BillOfLading } from '../pages/Operation/BillOfLading';
import { InvoicePage } from '../pages/Operation/SalesInvoicePage';
import { LedgerReports } from '../pages/Reports/LedgerReports';
import { PurchaseInvoicePage } from '../pages/Accounting/PurchaseInvoice';
import { PaymentVoucherPage } from '../pages/Accounting/PaymentVoucherPage';
import { OutstandingReportPage } from '../pages/Reports/outstandingReport';
import { NonTradeInvoicePage } from '../pages/Accounting/NonTradeInvoice';
import NonTradeInvoiceTestData from '../test-data/NonTradeInvoiceTestData.json';


const expect = playwrightExpect.configure({ timeout: 15_000 });

test.describe('Complete Testing Business Flow', () => {
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  const completeFlowVideoDirectory = resolve('test-videos');
  const completeFlowVideoPath = resolve(completeFlowVideoDirectory, 'complete-test-flow.webm');

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let partyPage: OrbisOnePartyPage;
  let adminPage: AdminPage;
  let quotationNumber: string;
  let approvedQuotationNumber = '';
  let docketNumber = '';
  let tradeInvoiceVoucherNumber = '';
  let tradeInvoiceGrandTotal = '';
  let quotationPage: QuotationPage;
  let shipmentRegistrationPage: ShipmentRegistrationPage;
  let approvalSystemPage: ApprovalSystemPage;
  let operations: Operations;
  let invoicePage: InvoicePage;
  let salesInvoiceGrandTotal = '';
  let approvedReceiptVoucherNumber = '';
  let approvedSalesInvoiceNumber = '';
  let createdVoucherNumber = '';
  let approvedVoucherNumber = '';
  let paymentVoucherPage: PaymentVoucherPage;
  let nonTradeInvoiceVoucherNumber = '';
  let approvedNonTradeInvoiceVoucherNumber = '';
  let nonTradeVendorInvoiceNumber = '';
  let nonTradeInvoiceGrandTotal = '';
  let createdNonTradePaymentVoucherNumber = '';
  let approvedNonTradePaymentVoucherNumber = '';

  const shipperPartyName = `${faker.company.name()} Logistics Pvt. Ltd.`;
  const consigneePartyName = `${faker.company.name()} Trading Pvt. Ltd.`;
  const overseasAgentPartyName = `${faker.company.name()} Overseas Agency Pvt. Ltd.`;
  const demoPauseMs = 2_000;


  async function selectReceiptAutocomplete(page: Page, selector: string, value: string): Promise<void> {
    const field = page.locator(selector);
    await field.fill(value);
    const suggestion = page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(`^\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'),
    });
    await expect(suggestion.first()).toBeVisible();
    await suggestion.first().click();
    await expect(field).toHaveValue(new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
  }

  async function readSalesInvoiceGrandTotal(page: Page): Promise<string> {
    const totalLabel = page.getByText('Grand Total', { exact: true }).filter({ visible: true });
    await expect(totalLabel).toHaveCount(1);
    const displayedAmount = await totalLabel.evaluate(label => {
      let container = label.parentElement;
      while (container) {
        const labelIndex = container.innerText.toLowerCase().indexOf('grand total');
        const followingText = labelIndex >= 0
          ? container.innerText.slice(labelIndex + 'grand total'.length)
          : '';
        const amount = followingText.match(/\d[\d,]*(?:\.\d{1,2})?/);
        if (amount) {
          return amount[0];
        }
        container = container.parentElement;
      }
      return '';
    });
    const amount = Number(displayedAmount.replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error(`The sales invoice has an invalid Grand Total: "${displayedAmount}".`);
    }
    return amount.toFixed(2);
  }

  async function createPartyRecord(
    role: string,
    partyName: string,
    address: typeof completeTestFlowData.party.address1C,
    contact: typeof completeTestFlowData.party.contact1C
  ): Promise<void> {
    const master = new Master(page);
    await master.openPartyPage();
    partyPage = new OrbisOnePartyPage(page);
    await partyPage.expectLoaded();
    await partyPage.selectRole(role);
    await partyPage.expectNameRequiredValidation1();
    await partyPage.createParty(partyName);
    await partyPage.fillAddress({
      ...address,
      addressLine1: `Plot ${faker.number.int({ min: 1, max: 999 })}, Sector ${faker.number.int({ min: 1, max: 150 })}`,
      city: 'Noida',
      pinCode: '201301',
    });
    await partyPage.contactTabDetails({
      ...contact,
      contactPerson: faker.person.fullName(),
      phone: `9${faker.string.numeric(9)}`,
      mobile: `8${faker.string.numeric(9)}`,
      marketingEmail: faker.internet.email({ provider: 'example.com' }),
      marketingPhone: `7${faker.string.numeric(9)}`,
    });
  }

  async function pauseForDemo(): Promise<void> {
    await page.waitForTimeout(demoPauseMs);
  }

  test.beforeAll(async ({ browser }) => {
    await mkdir(completeFlowVideoDirectory, { recursive: true });
    context = await browser.newContext({
      viewport: null,
      recordVideo: {
        dir: completeFlowVideoDirectory,
        size: { width: 1920, height: 1080 },
      },
    });
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL, { waitUntil: 'domcontentloaded' });

    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    const divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision(completeTestFlowData.division);
    await divisionSelectionPage.expectSelectedDivision(completeTestFlowData.division);

  });

  test.afterAll(async () => {
    if (page && !page.isClosed() && await page.locator('.user-name').isVisible()) {
      await loginPage.logout();
    }
    const video = page.video();
    await context.close();
    if (!video) {
      throw new Error('The complete-flow video was not recorded.');
    }
    await video.saveAs(completeFlowVideoPath);
    console.log(`Complete flow video saved to ${completeFlowVideoPath}`);
  });

  test.afterEach(async () => {
    await page.waitForTimeout(5_000);
  });

  test.beforeEach(async () => {
    await expect(page.locator('.user-name'), 'The application header must be visible before each test case.').toBeVisible();
  });


  test('TC-01 - Create a Shipper Party Record', async () => {
    const master = new Master(page);
    await master.openPartyPage();
    partyPage = new OrbisOnePartyPage(page);
    await partyPage.expectLoaded();
    await partyPage.selectRole(completeTestFlowData.party.role);
    await partyPage.expectNameRequiredValidation1();
    await partyPage.createParty(shipperPartyName);
    await partyPage.fillAddress(completeTestFlowData.party.address);
    await partyPage.contactTabDetails(completeTestFlowData.party.contact);
    await pauseForDemo();
  });

  test('TC-02 - Approve the Created Shipper Party Record', async () => {
    adminPage = new AdminPage(page);
    adminPage.openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    const approvalSearch = page.getByPlaceholder('Number or party');
    const statusFilter = page.locator('select').filter({
      has: page.locator('option', { hasText: /^All$/ }),
    });
    const partyNamePattern = new RegExp(
      shipperPartyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    await statusFilter.selectOption({ label: 'Pending' });
    await approvalSearch.fill(shipperPartyName);
    await approvalSearch.press('Enter');
    const pendingPartyRows = page.getByRole('row').filter({ hasText: partyNamePattern });
    const partyRow = pendingPartyRows.first();
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await statusFilter.selectOption({ label: 'Approved' });
    await approvalSearch.fill(shipperPartyName);
    await approvalSearch.press('Enter');
    const approvedPartyRows = page.getByRole('row').filter({ hasText: partyNamePattern });
    await expect(approvedPartyRows.first()).toContainText(/Approved/i);
    await pauseForDemo();
  });

  test('TC-03 - Create the Consignee from complete-flow test data', async () => {
    await createPartyRecord(
      completeTestFlowData.party.role1,
      consigneePartyName,
      completeTestFlowData.party.address1C,
      completeTestFlowData.party.contact1C
    );
    await pauseForDemo();
  });

  test('TC-04 - Approve the Consignee', async () => {
    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    const partyRow = await approvalSystemPage.searchParty(consigneePartyName);
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await approvalSystemPage.verifyApprovedParty(consigneePartyName);
    await pauseForDemo();
  });

  test('TC-05 - Create the Overseas Agent from complete-flow test data', async () => {
    await createPartyRecord(
      completeTestFlowData.party.role2,
      overseasAgentPartyName,
      completeTestFlowData.party.address2C,
      completeTestFlowData.party.contact2C
    );
    await pauseForDemo();
  });

  test('TC-06 - Approve the Overseas Agent', async () => {
    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    const partyRow = await approvalSystemPage.searchParty(overseasAgentPartyName);
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await approvalSystemPage.verifyApprovedParty(overseasAgentPartyName);
    await pauseForDemo();
  });

  test('TC-07 - Create ledger accounts for the Shipper, Consignee, and Overseas Agent', async () => {
    const accountingPage = new AccountingPage(page);
    await accountingPage.openLedgerAccountPage();
    const ledgerAccountPage = new LedgerAccountPage(page);
    await ledgerAccountPage.expectLoaded();
    await ledgerAccountPage.createLedgerAccount(
      shipperPartyName,
      completeTestFlowData.ledgerAccountType
    );
    await pauseForDemo();
    await ledgerAccountPage.createLedgerAccount(consigneePartyName, 'Current Liabilities');
    await pauseForDemo();
    await ledgerAccountPage.createLedgerAccount(overseasAgentPartyName, 'Sundry Creditors');
    await pauseForDemo();
  });


  test('TC-08 - Create a Quotation for the Shipper and Approve It', async () => {
    operations = new Operations(page);
    await operations.openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await pauseForDemo();
    await quotationPage.createQuotation(completeTestFlowData.quotation, shipperPartyName);
    quotationNumber = await quotationPage.getQuotationNumber();
    await pauseForDemo();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();
    await pauseForDemo();
    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openQuotationMaster();
    const quotationRow = await approvalSystemPage.searchQuotation(quotationNumber);
    await approvalSystemPage.openReview(quotationRow);
    approvedQuotationNumber = await approvalSystemPage.approveQuotation(quotationRow);
    await approvalSystemPage.verifyApprovedQuotation(approvedQuotationNumber);
    await pauseForDemo();
  });


  test('TC-09 - Create Shipment Registration For Approved Quotation From Create Job From Quote Button & Create Bill of Lading For Same Docket Number', async () => {
    if (!approvedQuotationNumber) {
      throw new Error('The approved quotation number was not captured in TC-08.');
    }
    operations = new Operations(page);
    await operations.openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await pauseForDemo();
    await quotationPage.searchAndSelectQuotation(approvedQuotationNumber);
    await quotationPage.expectAcceptedQuotation();
    await pauseForDemo();
    await quotationPage.createJobFromAcceptedQuotation();
    await pauseForDemo();
    shipmentRegistrationPage = new ShipmentRegistrationPage(page);
    await shipmentRegistrationPage.expectLoaded();
    docketNumber = await shipmentRegistrationPage.ShipmentRegistrationFromQuotation(
      {
        ...completeTestFlowData.shipmentRegistration,
        consignee: consigneePartyName,
        overseasAgent1: overseasAgentPartyName,
      },
      completeTestFlowData.quotation.grossWeight
    );
    await pauseForDemo();
    await shipmentRegistrationPage.searchAndSelectDocket(docketNumber);
    await pauseForDemo();

    await operations.openBillOfLadingPage();
    const billOfLading = new BillOfLading(page);
    await billOfLading.expectLoaded();
    await pauseForDemo();
    await billOfLading.createBillOfLading({
      ...completeTestFlowData.billOfLading,
      docketNo: docketNumber,
      masterBLNo: `${completeTestFlowData.billOfLading.masterBLNo}-${Date.now()}`,
    });
    await pauseForDemo();
  });



  test('TC-10 - Create Service Invoice for the Same Docket Number and Approve it & After Approval, Reopen It in Sales Invoice Page', async () => {
    if (!docketNumber) {
      throw new Error('The shipment docket number was not captured in TC-09.');
    }

    operations = new Operations(page);
    await operations.openSalesInvoicePage();
    invoicePage = new InvoicePage(page);
    await invoicePage.expectLoaded();
    await pauseForDemo();
    const invoiceNumber = await invoicePage.createInvoiceFromDocket(
      docketNumber,
      completeTestFlowData.quotation.partyType
    );
    await pauseForDemo();
    await adminPage.openApprovalSystem();
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openSalesInvoiceMaster();
    const invoiceRow = await approvalSystemPage.searchSalesInvoice(invoiceNumber);
    await approvalSystemPage.openReview(invoiceRow);
    approvedSalesInvoiceNumber = await approvalSystemPage.approveSalesInvoice(invoiceRow);
    await approvalSystemPage.verifyApprovedSalesInvoice(approvedSalesInvoiceNumber);
    await pauseForDemo();

    await operations.openSalesInvoicePage();
    await invoicePage.expectLoaded();
    await pauseForDemo();
    await invoicePage.searchAndSelectInvoice(
      approvedSalesInvoiceNumber,
      docketNumber
    );
    salesInvoiceGrandTotal = await readSalesInvoiceGrandTotal(page);
    await pauseForDemo();
  });



  test('TC-11 - Create a Receipt Voucher Record for Same Party and Approve It', async () => {
    const amount = salesInvoiceGrandTotal;
    const accountName = shipperPartyName;
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      throw new Error('A positive sales invoice Grand Total must be captured in TC-10 before creating the receipt voucher.');
    }
    if (!accountName) {
      throw new Error('Set receiptVoucher.accountName in test-data/completeTestFlowData.json before creating the receipt voucher.');
    }
    await page.getByRole('button', { name: 'Accounting' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('a.mega-link[href="/Account/Receipt/receipt"]')).toBeVisible({ timeout: 5_000 });
    const receiptMenuLink = page.locator('a.mega-link[href="/Account/Receipt/receipt"]');
    await expect(receiptMenuLink).toBeVisible({ timeout: 5_000 });
    await receiptMenuLink.click();
    await expect(page).toHaveURL(/\/Account\/Receipt/i);
    await page.waitForTimeout(1_000);
    await page.locator('button[data-bs-target="#pvFormTab"]').click();
    await page.waitForTimeout(1_000);
    const transactionNumber = completeTestFlowData.receiptVoucher.transactionNumber.trim();
    const costCenterOption = page.locator('#CostCenter option').filter({
      hasText: new RegExp(`^\\s*${completeTestFlowData.receiptVoucher.costCenter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'),
    });
    await expect(costCenterOption).toHaveCount(1);
    const costCenterValue = await costCenterOption.getAttribute('value');
    if (!costCenterValue) {
      throw new Error(`Could not resolve cost center "${completeTestFlowData.receiptVoucher.costCenter}".`);
    }
    await page.locator('#CostCenter').selectOption(costCenterValue);
    await selectReceiptAutocomplete(page, '#BankBook', completeTestFlowData.receiptVoucher.bankBook);
    const receiptAmount = page.locator('#Amount');
    await receiptAmount.fill(amount);
    await expect(receiptAmount).toHaveValue(amount);
    await page.locator('#PaymentMode').selectOption({ label: completeTestFlowData.receiptVoucher.paymentBy });
    await page.locator('#PaymentModeNo').fill(transactionNumber);
    await selectReceiptAutocomplete(page, '#AccountName', accountName);
    await expect(page.locator('#AccountName')).toHaveValue(
      new RegExp(`^${accountName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    );
    await page.locator('#TDSOnAmount').fill(completeTestFlowData.receiptVoucher.tdsOnAmount);
    let addRowDialogMessage: string | undefined;
    page.once('dialog', async dialog => {
      addRowDialogMessage = dialog.message();
      await dialog.accept();
    });
    await page.waitForTimeout(3_000);
    await page.locator('#btnAddRow').click();
    if (addRowDialogMessage !== undefined) {
      throw new Error(`Could not add the receipt account row: "${addRowDialogMessage}"`);
    }

    await expect(
      page.locator('#tblAccountsInfo .tabulator-row').first(),
      'The selected account must appear in the receipt grid before saving.'
    ).toBeVisible({ timeout: 15_000 });
    await page.locator('#Narration').fill(completeTestFlowData.receiptVoucher.narration);

    let saveMessage: string | undefined;
    page.once('dialog', async dialog => {
      saveMessage = dialog.message();
      await dialog.accept();
    });
    await page.locator('#Add').click();
    const voucherNumberField = page.locator('#ReceiptId');
    await expect(voucherNumberField).not.toHaveValue('');
    const voucherNumber = (await voucherNumberField.inputValue()).trim();
    expect(voucherNumber).not.toBe('');
    await expect(page.locator('#Modify')).toBeEnabled();
    await expect(page.locator('#Add')).toBeDisabled();
    if (saveMessage !== undefined) {
      expect(saveMessage).toMatch(/saved|success|voucher/i);
    }
    await pauseForDemo();

    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await pauseForDemo();
    const bankReceiptLink = page.getByRole('link', { name: /Bank Receipt\s+\d+/i });
    await bankReceiptLink.click();

    const statusFilter = page.locator('select').filter({
      has: page.locator('option', { hasText: /^All$/ }),
    });
    const approvalSearch = page.getByPlaceholder('Number or party');
    await statusFilter.selectOption({ label: 'All' });
    await approvalSearch.fill(voucherNumber);
    await approvalSearch.press('Enter');
    const voucherRow = page.getByRole('row').filter({ hasText: voucherNumber });
    await approvalSystemPage.openReview(voucherRow);

    const approveButton = page.locator('button:visible').filter({ hasText: /Approve/ }).last();
    await approveButton.click();
    const approvalDialog = page.locator('#apModal');
    await approvalDialog.getByRole('button', { name: /^Approve$/i }).click();

    const successToast = page.locator('#toast-container .toast-success');
    const approvalMessage = (await successToast.innerText()).trim();
    approvedReceiptVoucherNumber = approvalMessage.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim() ?? '';
    if (!approvedReceiptVoucherNumber) {
      throw new Error(`Could not read the approved receipt voucher number from: "${approvalMessage}"`);
    }

    await statusFilter.selectOption({ label: 'Approved' });
    await approvalSearch.fill(approvedReceiptVoucherNumber);
    await approvalSearch.press('Enter');
    const approvedRow = page.getByRole('row').filter({ hasText: approvedReceiptVoucherNumber });
    await expect(approvedRow).toBeVisible();
    await expect(approvedRow).toContainText(/Approved/i);
    await pauseForDemo();
  });




  test('TC-12 - Open Approved Receipt Voucher and Settle It Against Approved Sales Invoice', async () => {
    if (!approvedReceiptVoucherNumber) {
      throw new Error('The approved receipt voucher number was not captured in TC-11.');
    }
    if (!approvedSalesInvoiceNumber) {
      throw new Error('The approved sales invoice number was not captured in TC-10.');
    }

    if (!/^\d+(\.\d{1,2})?$/.test(salesInvoiceGrandTotal) || Number(salesInvoiceGrandTotal) <= 0) {
      throw new Error('A positive sales invoice Grand Total must be captured in TC-10 before settling the receipt voucher.');
    }

    await page.getByRole('button', { name: 'Accounting' }).click();
    await page.waitForTimeout(1_000);
    const receiptMenuLink = page.locator('a.mega-link[href="/Account/Receipt/receipt"]');
    await expect(receiptMenuLink).toBeVisible();
    await receiptMenuLink.click();
    await page.waitForTimeout(1_000);
    await expect(page).toHaveURL(/\/Account\/Receipt/i);
    await page.locator('button[data-bs-target="#pvSearchTab"]').click();
    await pauseForDemo();
    await page.waitForTimeout(1_000);
    const voucherSearch = page.locator('#SearchVoucherNumber');
    await voucherSearch.fill(approvedReceiptVoucherNumber);
    const voucherSuggestion = page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    });
    await expect(voucherSuggestion.first()).toBeVisible();
    await voucherSuggestion.first().click();
    await pauseForDemo();
    await page.waitForTimeout(1_000);
    await page.locator('#SearchStatus').selectOption('approve');
    await page.locator('button[onclick="LoadReceiptInvoiceList()"]').click();
    await page.waitForTimeout(1_000);

    const voucherRow = page.locator('#tableInvoice .tabulator-row').filter({
      hasText: approvedReceiptVoucherNumber,
    });
    await expect(voucherRow).toBeVisible();
    const selectVoucherButton = voucherRow.locator('[title="Select Voucher"]');
    await expect(selectVoucherButton).toBeVisible();
    await selectVoucherButton.click();
    await expect(page.locator('#ReceiptId')).toHaveValue(approvedReceiptVoucherNumber);
    await pauseForDemo();
    await page.locator('button[data-bs-target="#pvFormTab"]').click();
    await expect(page.locator('#ReceiptId')).toHaveValue(approvedReceiptVoucherNumber);
    await selectReceiptAutocomplete(page, '#AccountName', shipperPartyName);

    const paymentPurpose = page.locator('#PaymentPurpose');
    await paymentPurpose.selectOption({ label: 'None' });
    await expect(paymentPurpose).toHaveValue('2');
    await paymentPurpose.selectOption({ label: completeTestFlowData.receiptVoucher.paymentPurpose });
    await expect(paymentPurpose).toHaveValue('43');
    await page.waitForTimeout(1_000);
    const fetchDueBillsButton = page.locator('button[onclick="FetchDueBills()"]');
    await expect(fetchDueBillsButton).toBeEnabled();
    await fetchDueBillsButton.click();
    await fetchDueBillsButton.click();

    const visibleBillGrid = page.locator('.tabulator-row:visible, table:visible tbody tr').filter({
      has: page.locator('input[type="checkbox"]'),
    });
    const billRows = page.locator('.tabulator-row:visible, table:visible tbody tr').filter({
      hasText: new RegExp(approvedSalesInvoiceNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    });
    await expect(visibleBillGrid.first(), 'Wait for the fetched due-bill grid to load.').toBeVisible();
    await expect(billRows, `Expected a due-bill row for approved invoice ${approvedSalesInvoiceNumber}.`).toHaveCount(1);
    const billRow = billRows.first();
    await expect(billRow).toBeVisible();
    const selectBill = billRow.getByRole('checkbox').first();
    await expect(selectBill).toBeVisible();
    await selectBill.check();

    const isTabulatorRow = await billRow.evaluate(row => row.classList.contains('tabulator-row'));
    const gridContainer = isTabulatorRow
      ? billRow.locator('xpath=ancestor::div[contains(@class, "tabulator")][1]')
      : billRow.locator('xpath=ancestor::table[1]');
    const headers = isTabulatorRow
      ? gridContainer.locator('.tabulator-header .tabulator-col')
      : gridContainer.locator('thead th');
    const headerCount = await headers.count();
    let dueAmountColumn = -1;
    let paidAmountColumn = -1;
    for (let index = 0; index < headerCount; index += 1) {
      const header = headers.nth(index);
      const headerText = (await (
        isTabulatorRow
          ? header.locator('.tabulator-col-title')
          : header
      ).innerText()).trim();
      if (dueAmountColumn === -1 && /due/i.test(headerText)) {
        dueAmountColumn = index;
      }
      if (paidAmountColumn === -1 && /paid|receipt amount/i.test(headerText)) {
        paidAmountColumn = index;
      }
    }
    if (dueAmountColumn === -1 || paidAmountColumn === -1) {
      throw new Error('The fetched due-bill grid must expose Due Amount and Paid Amount columns.');
    }

    const cells = isTabulatorRow
      ? billRow.locator('.tabulator-cell')
      : billRow.locator('td');
    const dueAmountCell = cells.nth(dueAmountColumn);
    const paidAmountCell = cells.nth(paidAmountColumn);
    const dueAmountInput = dueAmountCell.locator('input:not([type="checkbox"])');
    const dueAmountText = (await dueAmountInput.count())
      ? await dueAmountInput.inputValue()
      : await dueAmountCell.innerText();
    const dueAmount = Number(dueAmountText.replace(/[^\d.-]/g, ''));
    if (!Number.isFinite(dueAmount) || dueAmount <= 0) {
      throw new Error(`Could not read the due amount for invoice ${approvedSalesInvoiceNumber}: "${dueAmountText}".`);
    }

    const paidAmountCents = Math.min(
      Math.round(Number(salesInvoiceGrandTotal) * 100),
      Math.round(dueAmount * 100)
    );
    const paidAmountText = (paidAmountCents / 100).toFixed(2);
    const paidAmount = paidAmountCents / 100;
    const paidAmountInput = paidAmountCell.locator('input:not([type="checkbox"])');
    await expect(paidAmountInput, 'The matching bill must expose an editable Paid Amount field.').toHaveCount(1);
    await paidAmountInput.fill(paidAmountText);
    await paidAmountInput.press('Tab');
    await expect(paidAmountInput).toHaveValue(paidAmountText);

    const modifyButton = page.locator('#Modify');
    expect(paidAmount).toBeLessThanOrEqual(dueAmount);
    await expect(paidAmountInput).toHaveValue(paidAmountText);
    await expect(modifyButton).toBeEnabled();

    let modifyDialogMessage: string | undefined;
    page.once('dialog', async dialog => {
      modifyDialogMessage = dialog.message();
      await dialog.accept();
    });
    await modifyButton.click();
    if (modifyDialogMessage !== undefined) {
      expect(modifyDialogMessage).toMatch(/modified|updated|success|voucher/i);
    } else {
      await expect(page.getByText(/Receipt voucher updated successfully/i)).toBeVisible();
    }
    await pauseForDemo();
  });



  test('TC-13 - Re-approve the Settled receipt voucher and reopen it in the Receipt Voucher Page', async () => {
    if (!approvedReceiptVoucherNumber) {
      throw new Error('The approved receipt voucher number was not captured in TC-11.');
    }

    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await pauseForDemo();
    await page.getByRole('link', { name: /Bank Receipt\s+\d+/i }).click();

    const statusFilter = page.locator('select').filter({
      has: page.locator('option', { hasText: /^All$/ }),
    });
    const approvalSearch = page.getByPlaceholder('Number or party');
    await statusFilter.selectOption({ label: 'All' });
    await approvalSearch.fill(approvedReceiptVoucherNumber);
    await approvalSearch.press('Enter');

    const receiptApprovalRow = page.getByRole('row').filter({
      hasText: approvedReceiptVoucherNumber,
    });
    await expect(receiptApprovalRow).toBeVisible();
    await receiptApprovalRow.getByRole('button', { name: 'Review' }).click();

    const approveButton = page.locator('button:visible').filter({ hasText: /Approve/ }).last();
    await approveButton.click();
    const approvalDialog = page.locator('#apModal');
    await expect(approvalDialog).toBeVisible();
    await approvalDialog.getByRole('button', { name: /^Approve$/i }).click();
    await expect(approvalDialog).toBeHidden();
    await pauseForDemo();

    const approvalToast = page.locator('#toast-container .toast-success');
    await expect(approvalToast).toContainText(
      new RegExp(`${approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} approved`, 'i')
    );
    const approvalMessage = (await approvalToast.innerText()).trim();
    const reapprovedVoucherNumber =
      approvalMessage.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim()
      ?? approvalMessage.match(/(?:^|\s)([A-Z0-9][A-Z0-9/.-]*)\s+approved\.?$/i)?.[1]?.trim();
    if (!reapprovedVoucherNumber) {
      throw new Error(`Could not read the re-approved receipt voucher number from: "${approvalMessage}"`);
    }
    approvedReceiptVoucherNumber = reapprovedVoucherNumber;

    await statusFilter.selectOption({ label: 'Approved' });
    await approvalSearch.fill(approvedReceiptVoucherNumber);
    await approvalSearch.press('Enter');
    const approvedReceiptRow = page.getByRole('row').filter({
      hasText: approvedReceiptVoucherNumber,
    });
    await expect(approvedReceiptRow).toBeVisible();
    await expect(approvedReceiptRow).toContainText(/Approved/i);
    await pauseForDemo();

    await page.getByRole('button', { name: 'Accounting' }).click();
    const receiptMenuLink = page.locator('a.mega-link[href="/Account/Receipt/receipt"]');
    await expect(receiptMenuLink).toBeVisible();
    await receiptMenuLink.click();
    await expect(page).toHaveURL(/\/Account\/Receipt/i);
    await page.locator('button[data-bs-target="#pvSearchTab"]').click();
    await pauseForDemo();

    const voucherSearch = page.locator('#SearchVoucherNumber');
    await voucherSearch.fill(approvedReceiptVoucherNumber);
    const voucherSuggestion = page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    });
    await expect(voucherSuggestion.first()).toBeVisible();
    await voucherSuggestion.first().click();
    await pauseForDemo();
    await page.locator('#SearchStatus').selectOption('approve');
    await page.locator('button[onclick="LoadReceiptInvoiceList()"]').click();
    await pauseForDemo();

    const voucherRow = page.locator('#tableInvoice .tabulator-row').filter({
      hasText: approvedReceiptVoucherNumber,
    });
    await expect(voucherRow).toBeVisible();
    const selectVoucherButton = voucherRow.locator('[title="Select Voucher"]');
    await expect(selectVoucherButton).toBeVisible();
    await selectVoucherButton.click();
    await page.locator('button[data-bs-target="#pvFormTab"]').click();
    await expect(page.locator('#ReceiptId')).toHaveValue(approvedReceiptVoucherNumber);
    await pauseForDemo();
  });



  test('TC-14 - Create a Trade Invoice For the same Shipper', async () => {
    if (!docketNumber) {
      throw new Error('The shipment docket number was not captured in TC-09.');
    }

    page.removeAllListeners('dialog');
    await new AccountingPage(page).openTradeInvoicePage();
    const invoicePage = new PurchaseInvoicePage(page);
    await invoicePage.expectLoaded();
    await pauseForDemo();

    const result = await invoicePage.createTradeInvoice({
      ...completeTestFlowData.tradeInvoice,
      vendor: shipperPartyName,
      docketNumber,
    });
    tradeInvoiceVoucherNumber = result.voucherNumber;
    tradeInvoiceGrandTotal = result.totalAmount;
    expect(tradeInvoiceVoucherNumber, 'voucher no generated').not.toBe('');
    console.log(`TC14 voucher=${tradeInvoiceVoucherNumber} total=${result.totalAmount}`);
    await pauseForDemo();
  });



  test('TC-15 - Approve the Trade Invoice and reopen it in the Trade Invoice Page', async () => {
    expect(tradeInvoiceVoucherNumber, 'TC-14 must have generated a voucher number').not.toBe('');

    // Admin > Approval System > Purchase Booking > approve -> new voucher no
    await new AdminPage(page).openApprovalSystem();
    const approvalPage = new ApprovalSystemPage(page);
    await approvalPage.expectLoaded();
    await pauseForDemo();
    await approvalPage.openPurchaseBookingMaster();
    const purchaseBookingRow = await approvalPage.searchPurchaseBooking(tradeInvoiceVoucherNumber);
    await approvalPage.openReview(purchaseBookingRow);
    const approvedVoucherNumber = await approvalPage.approvePurchaseBooking(purchaseBookingRow);
    expect(approvedVoucherNumber).not.toBe(tradeInvoiceVoucherNumber);
    console.log(`TC15 approved voucher=${approvedVoucherNumber}`);
    await pauseForDemo();

    // Reopen Trade Invoice > Search tab > voucher no > Search > Select
    await new AccountingPage(page).openTradeInvoicePage();
    const invoicePage = new PurchaseInvoicePage(page);
    await invoicePage.expectLoaded();
    await pauseForDemo();
    await invoicePage.searchAndSelectInvoice(
      approvedVoucherNumber,
      completeTestFlowData.tradeInvoice.vendorInvoiceNumber
    );
    await pauseForDemo();
  });



  test('TC-16 - Create a payment voucher', async () => {
    if (!/^\d+(\.\d{1,2})?$/.test(tradeInvoiceGrandTotal) || Number(tradeInvoiceGrandTotal) <= 0) {
      throw new Error('A positive Trade Invoice total must be captured in TC-14 before creating the payment voucher.');
    }

    await new AccountingPage(page).openPaymentVoucherPage();
    paymentVoucherPage = new PaymentVoucherPage(page);
    await paymentVoucherPage.expectLoaded();
    await pauseForDemo();
    createdVoucherNumber = await paymentVoucherPage.createPaymentVoucher({
      ...completeTestFlowData.paymentVoucher,
      accountName: shipperPartyName,
      amount: tradeInvoiceGrandTotal,
    });
    expect(createdVoucherNumber).not.toBe('');
    await pauseForDemo();
  });

  test('TC-17 - Approve the payment voucher and reopen it', async () => {
    if (!createdVoucherNumber) {
      throw new Error('The payment voucher number was not captured in TC-16.');
    }

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await pauseForDemo();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedVoucherNumber = await paymentVoucherPage.approveVoucher(createdVoucherNumber);
    await pauseForDemo();

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await pauseForDemo();
    await paymentVoucherPage.searchAndSelectVoucher(approvedVoucherNumber);
    await expect(page.locator('#PaymentId, #ReceiptId').filter({ visible: true }))
      .toHaveValue(approvedVoucherNumber);
    await pauseForDemo();
  });

  test('TC-18 - Settle the approved payment voucher against the top due invoice', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved payment voucher number was not captured in TC-17.');
    }

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await paymentVoucherPage.searchAndSelectVoucher(approvedVoucherNumber);
    await pauseForDemo();
    await paymentVoucherPage.allocateAgainstReference({
      paymentPurpose: completeTestFlowData.paymentVoucher.paymentPurpose,
      amount: tradeInvoiceGrandTotal,
    });
    await pauseForDemo();
  });

  test('TC-19 - Re-approve the settled payment voucher', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved payment voucher number was not captured in TC-18.');
    }

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await pauseForDemo();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedVoucherNumber = await paymentVoucherPage.approveVoucher(approvedVoucherNumber);
    expect(approvedVoucherNumber).not.toBe('');
    await pauseForDemo();
  });



  test('TC-20 - Create a Non-Trade Invoice', async () => {
    if (!docketNumber) {
      throw new Error('The shipment docket number was not captured in TC-09.');
    }

    await new AccountingPage(page).openNonTradeInvoicePage();
    const invoicePage = new NonTradeInvoicePage(page);
    await invoicePage.expectLoaded();
    await pauseForDemo();

    nonTradeVendorInvoiceNumber =
      `${completeTestFlowData.tradeInvoice.vendorInvoiceNumber}-${Date.now()}`;
    const result = await invoicePage.createNonTradeInvoice({
      ...NonTradeInvoiceTestData,
      vendor: shipperPartyName,
      vendorInvoiceNumber: nonTradeVendorInvoiceNumber,
      narration: `${NonTradeInvoiceTestData.narration} - ${docketNumber}`,
    });
    nonTradeInvoiceVoucherNumber = result.voucherNumber;
    nonTradeInvoiceGrandTotal = result.totalAmount;
    expect(nonTradeInvoiceVoucherNumber, 'Non-Trade Invoice voucher number must be generated').not.toBe('');
    await pauseForDemo();
  });

  test('TC-21 - Approve the Non-Trade Invoice', async () => {
    expect(nonTradeInvoiceVoucherNumber, 'TC-20 must have generated a voucher number').not.toBe('');

    await new AdminPage(page).openApprovalSystem();
    const approvalPage = new ApprovalSystemPage(page);
    await approvalPage.expectLoaded();
    await pauseForDemo();
    await approvalPage.openPurchaseBookingMaster();
    const purchaseBookingRow = await approvalPage.searchPurchaseBooking(nonTradeInvoiceVoucherNumber);
    await approvalPage.openReview(purchaseBookingRow);
    approvedNonTradeInvoiceVoucherNumber =
      await approvalPage.approvePurchaseBooking(purchaseBookingRow);
    expect(approvedNonTradeInvoiceVoucherNumber).not.toBe(nonTradeInvoiceVoucherNumber);
    await pauseForDemo();
  });

  test('TC-22 - Reopen the approved Non-Trade Invoice', async () => {
    expect(
      approvedNonTradeInvoiceVoucherNumber,
      'TC-21 must have generated an approved voucher number'
    ).not.toBe('');
    expect(nonTradeVendorInvoiceNumber, 'TC-20 must have generated a vendor invoice number').not.toBe('');

    await new AccountingPage(page).openNonTradeInvoicePage();
    const invoicePage = new NonTradeInvoicePage(page);
    await invoicePage.expectLoaded();
    await pauseForDemo();
    await invoicePage.searchAndSelectInvoice(
      approvedNonTradeInvoiceVoucherNumber,
      nonTradeVendorInvoiceNumber
    );
    await pauseForDemo();
  });

  test('TC-23 - Create a payment voucher for the Non-Trade Invoice', async () => {
    if (!/^\d+(\.\d{1,2})?$/.test(nonTradeInvoiceGrandTotal) ||
        Number(nonTradeInvoiceGrandTotal) <= 0) {
      throw new Error('A positive Non-Trade Invoice total must be captured in TC-20.');
    }

    await new AccountingPage(page).openPaymentVoucherPage();
    paymentVoucherPage = new PaymentVoucherPage(page);
    await paymentVoucherPage.expectLoaded();
    await pauseForDemo();
    createdNonTradePaymentVoucherNumber = await paymentVoucherPage.createPaymentVoucher({
      ...completeTestFlowData.paymentVoucher,
      accountName: shipperPartyName,
      amount: nonTradeInvoiceGrandTotal,
    });
    expect(createdNonTradePaymentVoucherNumber).not.toBe('');
    await pauseForDemo();
  });

  test('TC-24 - Approve the Non-Trade payment voucher and reopen it', async () => {
    expect(
      createdNonTradePaymentVoucherNumber,
      'TC-23 must have generated a payment voucher number'
    ).not.toBe('');

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await pauseForDemo();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedNonTradePaymentVoucherNumber =
      await paymentVoucherPage.approveVoucher(createdNonTradePaymentVoucherNumber);
    await pauseForDemo();

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await pauseForDemo();
    await paymentVoucherPage.searchAndSelectVoucher(approvedNonTradePaymentVoucherNumber);
    await expect(page.locator('#PaymentId, #ReceiptId').filter({ visible: true }))
      .toHaveValue(approvedNonTradePaymentVoucherNumber);
    await pauseForDemo();
  });

  test('TC-25 - Settle the approved payment voucher against the Non-Trade Invoice', async () => {
    expect(
      approvedNonTradePaymentVoucherNumber,
      'TC-24 must have approved the payment voucher'
    ).not.toBe('');
    expect(
      approvedNonTradeInvoiceVoucherNumber,
      'TC-21 must have approved the Non-Trade Invoice'
    ).not.toBe('');

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await paymentVoucherPage.searchAndSelectVoucher(approvedNonTradePaymentVoucherNumber);
    await pauseForDemo();
    await paymentVoucherPage.allocateAgainstReference({
      paymentPurpose: completeTestFlowData.paymentVoucher.paymentPurpose,
      amount: nonTradeInvoiceGrandTotal,
      invoiceNumber: nonTradeVendorInvoiceNumber,
    });
    await pauseForDemo();
  });

  test('TC-26 - Reapprove the settled Non-Trade payment voucher', async () => {
    expect(
      approvedNonTradePaymentVoucherNumber,
      'TC-24 must have approved the payment voucher'
    ).not.toBe('');

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await pauseForDemo();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedNonTradePaymentVoucherNumber =
      await paymentVoucherPage.approveVoucher(approvedNonTradePaymentVoucherNumber);
    expect(approvedNonTradePaymentVoucherNumber).not.toBe('');
    await pauseForDemo();
  });


  
  test('TC-27 - Search ledger Reports opening by the shipper party name', async () => {
    const partyName = shipperPartyName;
    const ledgerReports = new LedgerReports(page);
    await ledgerReports.open();
    await pauseForDemo();
    await ledgerReports.searchAccount(partyName);
    await pauseForDemo();
  });



  test('TC-28 - Search payable outstanding all bills', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await pauseForDemo();
    await outstandingReport.search('Payable', shipperPartyName);
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
    await pauseForDemo();
  });

  test('TC-29 - Search receivable outstanding all bills', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await pauseForDemo();
    await outstandingReport.search('Receivable', shipperPartyName);
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
    await pauseForDemo();
  });
  


  

});