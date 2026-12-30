import { expect as playwrightExpect, test, type BrowserContext, type Dialog, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { faker } from '@faker-js/faker';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOnePartyPage } from '../pages/Master/orbisonePartyPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { Master } from '../pages/Master/MasterMenu';
import demoTestData from '../test-data/demotestdata.json';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { LedgerAccountPage } from '../pages/Accounting/LedgerAccountPage';
import { ReceiptVoucherPage } from '../pages/Accounting/ReceiptVoucherPage';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { ShipmentRegistrationPage } from '../pages/Operation/ShipmentRegistrationPage';
import { BillOfLading } from '../pages/Operation/BillOfLading';
import { InvoicePage } from '../pages/Operation/SalesInvoicePage';
import { LedgerReports } from '../pages/Reports/LedgerReports';
import { OutstandingReportPage } from '../pages/Reports/outstandingReport';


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
  let quotationPage: QuotationPage;
  let shipmentRegistrationPage: ShipmentRegistrationPage;
  let approvalSystemPage: ApprovalSystemPage;
  let operations: Operations;
  let invoicePage: InvoicePage;
  let salesInvoiceGrandTotal = '';
  let approvedReceiptVoucherNumber = '';
  let createdReceiptVoucherNumber = '';
  let approvedSalesInvoiceNumber = '';

  const generatedPartyName = faker.company.name()
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const shipperPartyName = `${generatedPartyName} ${demoTestData.party.nameSuffix}`;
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

  async function pauseForDemo(): Promise<void> {
    await scrollPageForDemo();
  }

  async function scrollPageForDemo(): Promise<void> {
    await page.waitForTimeout(demoPauseMs);
    const viewportHeight = await page.evaluate(() => window.innerHeight);
    const pageHeight = await page.evaluate(() =>
      Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
    );

    for (let offset = 0; offset < pageHeight; offset += viewportHeight) {
      await page.mouse.wheel(0, viewportHeight);
      await page.waitForTimeout(500);
    }

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }));
    await page.waitForTimeout(demoPauseMs);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(500);
  }

  async function openDashboardInsight(name: string, href: string, heading = name): Promise<void> {
    await page.getByRole('button', { name: /Dashboard/ }).click();
    const insightLink = page.locator(`a.mega-link[href="${href}"]:visible`);
    await expect(insightLink).toBeVisible();
    await insightLink.click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await pauseForDemo();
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
    await divisionSelectionPage.selectDivision(demoTestData.division);
    await divisionSelectionPage.expectSelectedDivision(demoTestData.division);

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

  test.beforeEach(async () => {
    await expect(page.locator('.user-name'), 'The application header must be visible before each test case.').toBeVisible();
  });

  test('TC-00 - Show Dashboard, Operational Insights, and EDI Insights Export', async () => {
    await expect(page.getByRole('button', { name: /Dashboard/ })).toBeVisible();
    await expect(page.locator('.user-name')).toBeVisible();
    await expect(page.getByText('My Active Shipments', { exact: true })).toBeVisible();
    await pauseForDemo();
    await openDashboardInsight('Operational Insights', '/AccessManagement/Dashboard/OperationalInsights');
    await openDashboardInsight('EDI Insights Export', 'EDI/EDISB/SBDashboard', 'SB Dashboard');
  });

  test('TC-01 - Create and approve a Shipper and create its Ledger Account', async () => {
    const master = new Master(page);
    await master.openPartyPage();
    partyPage = new OrbisOnePartyPage(page);
    await partyPage.expectLoaded();
    await partyPage.selectRole(demoTestData.party.role);
    await partyPage.expectNameRequiredValidation1();
    await page.getByRole('button', { name: 'Close' }).click();
    await partyPage.clickClear();
    await partyPage.selectRole(demoTestData.party.role);
    const partyNameField = page.locator('#Name');
    await partyNameField.fill(shipperPartyName);
    await partyNameField.press('Tab');
    await page.locator('#Add').click();
    await expect(page.getByText(/Party saved successfully/i)).toBeVisible();
    await partyPage.fillAddress(demoTestData.party.address);
    await partyPage.contactTabDetails(demoTestData.party.contact);

    adminPage = new AdminPage(page);
    await adminPage.openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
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

    await new AccountingPage(page).openLedgerAccountPage();
    const ledgerAccountPage = new LedgerAccountPage(page);
    await ledgerAccountPage.expectLoaded();
    await ledgerAccountPage.createLedgerAccount(
      shipperPartyName,
      demoTestData.ledgerAccountType
    );
  });

  test('TC-08 - Create a Quotation for the Shipper and Approve It', async () => {
    operations = new Operations(page);
    await operations.openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await quotationPage.createQuotation(demoTestData.quotation, shipperPartyName);
    quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();
    await new AdminPage(page).openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openQuotationMaster();
    const quotationRow = await approvalSystemPage.searchQuotation(quotationNumber);
    await approvalSystemPage.openReview(quotationRow);
    approvedQuotationNumber = await approvalSystemPage.approveQuotation(quotationRow);
    await approvalSystemPage.verifyApprovedQuotation(approvedQuotationNumber);
  });


  test('TC-09 - Create Shipment Registration For Approved Quotation From Create Job From Quote Button & Create Bill of Lading For Same Docket Number', async () => {
    if (!approvedQuotationNumber) {
      throw new Error('The approved quotation number was not captured in TC-08.');
    }
    operations = new Operations(page);
    await operations.openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await quotationPage.searchAndSelectQuotation(approvedQuotationNumber);
    await quotationPage.expectAcceptedQuotation();
    await quotationPage.createJobFromAcceptedQuotation();
    shipmentRegistrationPage = new ShipmentRegistrationPage(page);
    await shipmentRegistrationPage.expectLoaded();
    docketNumber = await shipmentRegistrationPage.ShipmentRegistrationFromQuotation(
      {
        ...demoTestData.shipmentRegistration,
      },
      demoTestData.quotation.grossWeight
    );
    await shipmentRegistrationPage.searchAndSelectDocket(docketNumber);

    await operations.openBillOfLadingPage();
    const billOfLading = new BillOfLading(page);
    await billOfLading.expectLoaded();
    await billOfLading.createBillOfLading({
      ...demoTestData.billOfLading,
      docketNo: docketNumber,
      masterBLNo: `${demoTestData.billOfLading.masterBLNo}-${Date.now()}`,
    });
  });



  test('TC-10 - Create Service Invoice for the Same Docket Number and Approve it & After Approval, Reopen It in Sales Invoice Page', async () => {
    if (!docketNumber) {
      throw new Error('The shipment docket number was not captured in TC-09.');
    }

    operations = new Operations(page);
    await operations.openSalesInvoicePage();
    invoicePage = new InvoicePage(page);
    await invoicePage.expectLoaded();
    const invoiceNumber = await invoicePage.createInvoiceFromDocket(
      docketNumber,
      demoTestData.quotation.partyType
    );
    await adminPage.openApprovalSystem();
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openSalesInvoiceMaster();
    const invoiceRow = await approvalSystemPage.searchSalesInvoice(invoiceNumber);
    await approvalSystemPage.openReview(invoiceRow);
    approvedSalesInvoiceNumber = await approvalSystemPage.approveSalesInvoice(invoiceRow);
    await approvalSystemPage.verifyApprovedSalesInvoice(approvedSalesInvoiceNumber);

    await operations.openSalesInvoicePage();
    await invoicePage.expectLoaded();
    await invoicePage.searchAndSelectInvoice(
      approvedSalesInvoiceNumber,
      docketNumber
    );
    salesInvoiceGrandTotal = await readSalesInvoiceGrandTotal(page);
    const printButton = page.getByRole('button', { name: /Print/i }).last();
    await expect(printButton).toBeVisible();
    const printPreviewPromise = context.waitForEvent('page', { timeout: 15_000 });
    await printButton.click();
    const printPreview = await printPreviewPromise;
    await printPreview.waitForLoadState('domcontentloaded');
    await printPreview.bringToFront();
    const previewWidth = await printPreview.evaluate(() => window.innerWidth);
    const zoomInX = Math.round(previewWidth / 2 - 40);
    for (let click = 0; click < 3; click += 1) {
      await printPreview.mouse.click(zoomInX, 28);
    }
    const zoomedPreviewUrl = new URL(printPreview.url());
    zoomedPreviewUrl.hash = 'zoom=150';
    await printPreview.goto(zoomedPreviewUrl.toString(), { waitUntil: 'domcontentloaded' });
    await printPreview.waitForTimeout(5_000);
    const invoicePreviewScreenshot = await printPreview.screenshot();
    await printPreview.close();
    await page.evaluate((imageSource) => {
      const overlay = document.createElement('div');
      overlay.id = 'invoice-print-preview-recording';
      Object.assign(overlay.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '2147483647',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.92)',
      });

      const invoiceImage = document.createElement('img');
      invoiceImage.src = imageSource;
      invoiceImage.alt = 'Sales invoice print preview';
      Object.assign(invoiceImage.style, {
        maxWidth: '96vw',
        maxHeight: '96vh',
        objectFit: 'contain',
      });
      overlay.append(invoiceImage);
      document.body.append(overlay);
    }, `data:image/png;base64,${invoicePreviewScreenshot.toString('base64')}`);
    await expect(page.locator('#invoice-print-preview-recording img')).toBeVisible();
    await page.waitForTimeout(5_000);
    await page.locator('#invoice-print-preview-recording').evaluate(overlay => overlay.remove());
    await expect.poll(() => context.pages().filter(openPage => openPage !== page).length)
      .toBe(0);
  });

  test('TC-10A - Open the Ledger Report for the Shipper', async () => {
    expect(context.pages()).toHaveLength(1);
    const ledgerReports = new LedgerReports(page);
    await ledgerReports.open();
    await ledgerReports.searchAccount(shipperPartyName);
    await pauseForDemo();
  });

  test('TC-11 - Create and Approve a Receipt Voucher for the Shipper', async () => {
    const amount = salesInvoiceGrandTotal;
    const accountName = shipperPartyName;
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      throw new Error('A positive sales invoice Grand Total must be captured in TC-10 before creating the receipt voucher.');
    }
    const receiptVoucherPage = new ReceiptVoucherPage(page);
    await new AccountingPage(page).openReceiptVoucherPage();
    await receiptVoucherPage.expectLoaded();

    await page.locator('button[data-bs-target="#pvFormTab"]').click();
    const receiptData = demoTestData.receiptVoucher;
    await page.locator('#CostCenter').selectOption({ label: receiptData.costCenter });
    await selectReceiptAutocomplete(page, '#BankBook', receiptData.bankBook);
    await page.locator('#Amount').fill(amount);
    await page.locator('#PaymentMode').selectOption({ label: receiptData.paymentBy });
    await page.locator('#PaymentModeNo').fill(String(receiptData.transactionNumber));
    await selectReceiptAutocomplete(page, '#AccountName', accountName);
    await page.locator('#TDSOnAmount').fill(String(receiptData.tdsOnAmount));
    const paymentPurpose = page.locator('#PaymentPurpose');
    await expect(paymentPurpose).toBeEnabled();
    await expect(paymentPurpose.locator('option', { hasText: receiptData.paymentPurpose }))
      .toBeAttached();
    await paymentPurpose.selectOption({ label: receiptData.paymentPurpose });

    const accountRows = page.locator('#tblAccountsInfo .tabulator-row');
    const rowCountBeforeAdd = await accountRows.count();
    await page.locator('#btnAddRow').click();
    await expect(accountRows).toHaveCount(rowCountBeforeAdd + 1, { timeout: 10_000 });
    await page.locator('#Narration').fill(receiptData.narration);

    const saveButton = page.locator('#Add');
    let saveDialogMessage: string | undefined;
    const onSaveDialog = async (dialog: Dialog) => {
      saveDialogMessage = dialog.message();
      await dialog.accept();
    };
    page.on('dialog', onSaveDialog);
    try {
      await saveButton.click();
      await expect(saveButton).toBeDisabled();
      await expect(page.locator('#Modify')).toBeEnabled();
    } finally {
      page.off('dialog', onSaveDialog);
    }
    if (saveDialogMessage && !/saved|success|voucher/i.test(saveDialogMessage)) {
      throw new Error(`Receipt voucher save was rejected: "${saveDialogMessage}".`);
    }
    const voucherNumberField = page.locator('#ReceiptId');
    await expect(voucherNumberField).not.toHaveValue('');
    createdReceiptVoucherNumber = (await voucherNumberField.inputValue()).trim();
    if (!createdReceiptVoucherNumber) {
      throw new Error('Receipt voucher save completed without generating a voucher number.');
    }

    await new AdminPage(page).openApprovalSystem();
    await receiptVoucherPage.expectApprovalDashboardLoaded();
    await receiptVoucherPage.openBankReceiptApprovals();
    approvedReceiptVoucherNumber =
      await receiptVoucherPage.approveVoucher(createdReceiptVoucherNumber);
    expect(approvedReceiptVoucherNumber).not.toBe('');
  });




  test('TC-12 - Search the Approved Receipt Voucher', async () => {
    if (!approvedReceiptVoucherNumber) {
      throw new Error('The approved receipt voucher number was not captured in TC-11.');
    }
    await page.getByRole('button', { name: 'Accounting' }).click();
    await page.locator('a.mega-link[href="/Account/Receipt/receipt"]').click();
    await expect(page).toHaveURL(/\/Account\/Receipt/i);
    await page.locator('button[data-bs-target="#pvSearchTab"]').click();
    const voucherSearch = page.locator('#SearchVoucherNumber');
    await selectReceiptAutocomplete(page, '#SearchVoucherNumber', approvedReceiptVoucherNumber);
    await page.locator('#SearchStatus').selectOption('approve');
    await page.locator('button[onclick="LoadReceiptInvoiceList()"]').click();
    const voucherRow = page.locator('#tableInvoice .tabulator-row').filter({
      hasText: new RegExp(approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    });
    await expect(voucherRow).toHaveCount(1);
    await expect(voucherRow).toBeVisible();
    await expect(voucherSearch).toHaveValue(
      new RegExp(`^${approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    );
  });

  test('TC-12A - Open the Shipper Receivable Outstanding Report', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await outstandingReport.search('Receivable', shipperPartyName);
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
    const onAccountRow = page.getByRole('row').filter({ hasText: /OnAccount\s*\(Cr\.\)/i });
    await expect(onAccountRow).toBeVisible();
    await onAccountRow.getByRole('button', { name: '+' }).click();
    await pauseForDemo();
  });

  test('TC-13 - Settle the Receipt Voucher Against the Sales Invoice', async () => {
    if (!approvedReceiptVoucherNumber || !approvedSalesInvoiceNumber || !salesInvoiceGrandTotal) {
      throw new Error('The approved receipt voucher and sales invoice details must be captured before settlement.');
    }

    const receiptVoucherPage = new ReceiptVoucherPage(page);
    await page.getByRole('button', { name: 'Accounting' }).click();
    await page.locator('a.mega-link[href="/Account/Receipt/receipt"]').click();
    await expect(page).toHaveURL(/\/Account\/Receipt/i);
    await receiptVoucherPage.expectLoaded();
    await receiptVoucherPage.searchAndSelectVoucher(approvedReceiptVoucherNumber);
    await receiptVoucherPage.allocateAgainstReference({
      paymentPurpose: demoTestData.receiptVoucher.settlementPaymentPurpose,
      amount: salesInvoiceGrandTotal,
      invoiceNumber: approvedSalesInvoiceNumber,
    });
   
  });

  test('TC-14 - Reapprove the Settled Receipt Voucher', async () => {
    if (!approvedReceiptVoucherNumber) {
      throw new Error('The receipt voucher number must be captured before reapproval.');
    }

    const receiptVoucherPage = new ReceiptVoucherPage(page);
    await new AdminPage(page).openApprovalSystem();
    await receiptVoucherPage.expectApprovalDashboardLoaded();
    await receiptVoucherPage.openBankReceiptApprovals();
    approvedReceiptVoucherNumber =
      await receiptVoucherPage.approveVoucher(approvedReceiptVoucherNumber);
  });

  test('TC-15 - Search and Open the Reapproved Receipt Voucher', async () => {
    if (!approvedReceiptVoucherNumber) {
      throw new Error('The reapproved receipt voucher number was not captured in TC-14.');
    }

    await page.getByRole('button', { name: 'Accounting' }).click();
    await page.locator('a.mega-link[href="/Account/Receipt/receipt"]').click();
    await expect(page).toHaveURL(/\/Account\/Receipt/i);

    await page.locator('button[data-bs-target="#pvSearchTab"]').click();
    await selectReceiptAutocomplete(page, '#SearchVoucherNumber', approvedReceiptVoucherNumber);
    await page.locator('#SearchStatus').selectOption('approve');
    await page.locator('button[onclick="LoadReceiptInvoiceList()"]').click();
    const voucherRow = page.locator('#tableInvoice .tabulator-row').filter({
      hasText: new RegExp(approvedReceiptVoucherNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    });
    await expect(voucherRow).toHaveCount(1);
    await voucherRow.locator('[title="Select Voucher"]').click();
    await expect(page.locator('#ReceiptId')).toHaveValue(approvedReceiptVoucherNumber);
    await pauseForDemo();
  });

  test('TC-16 - Open the Shipper Receivable Outstanding Report', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await outstandingReport.search('Receivable', shipperPartyName);
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
    await pauseForDemo();
  });



  test('TC-17 - Email the Shipper Receivable Outstanding Report', async () => {
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
    const downloadDropdown = page.locator('a:visible').filter({
      hasText: /^\s*Download\s*$/,
    });
    await expect(downloadDropdown).toBeVisible();
    await downloadDropdown.click();

    const emailField = page.locator('#ReportEmailTo');
    await emailField.fill(demoTestData.outstandingReport.email);
    await expect(emailField).toHaveValue(demoTestData.outstandingReport.email);
    const sendEmailButton = page.locator('#btnReportEmail');
    await expect(sendEmailButton).toBeEnabled();
    await sendEmailButton.click();
    await pauseForDemo();
  });


  test('TC-18 - Search Monthly Ledger Summary for the Shipper', async () => {
    await page.getByRole('button', { name: 'Reports' }).click();
    const monthlySummaryLink = page.locator('a.mega-link').filter({
      hasText: /^\s*Monthly Ledger Summary\s*$/i,
    });
    await expect(monthlySummaryLink).toBeVisible();
    await monthlySummaryLink.click();
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/LedgerMonthlySummary/i);

    const accountField = page.getByText('Account', { exact: true })
      .locator('xpath=following::input[1]');
    await accountField.fill(shipperPartyName);
    const escapedPartyName = shipperPartyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const partySuggestion = page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(`^\\s*${escapedPartyName}\\s*$`, 'i'),
    });
    await expect(partySuggestion.first()).toBeVisible();
    await partySuggestion.first().click();
    await expect(accountField).toHaveValue(new RegExp(`^${escapedPartyName}$`, 'i'));

    await accountField.press('Tab');
    await expect(page.locator('#global-loader.active')).toHaveCount(0);
    const searchButton = page.locator('button:visible').filter({ hasText: /Search/i }).first();
    await expect(searchButton).toBeVisible();
    await expect(searchButton).toBeEnabled();
    await searchButton.click();
    await pauseForDemo();
  });

  test('TC-19 - Open Profit & Loss and Expand All', async () => {
    await page.getByRole('button', { name: 'Reports' }).click();
    const profitLossLink = page.locator('a.mega-link').filter({
      hasText: /^\s*Profit\s*&\s*Loss\s*$/i,
    });
    await expect(profitLossLink).toBeVisible();
    const reportHref = await profitLossLink.getAttribute('href');
    if (!reportHref) {
      throw new Error('The Profit & Loss report link does not have a target URL.');
    }

    const reportPath = new URL(reportHref, page.url()).pathname;
    await profitLossLink.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(reportPath);

    const expandAllButton = page.getByRole('button', { name: /Expand All/i });
    await expect(expandAllButton).toBeVisible();
    await expandAllButton.click();
    await pauseForDemo();
  });

  test('TC-20 - Open Balance Sheet and Expand All', async () => {
    await page.getByRole('button', { name: 'Reports' }).click();
    const balanceSheetLink = page.locator('a.mega-link').filter({
      hasText: /^\s*Balance Sheet\s*$/i,
    });
    await expect(balanceSheetLink).toBeVisible();
    const reportHref = await balanceSheetLink.getAttribute('href');
    if (!reportHref) {
      throw new Error('The Balance Sheet report link does not have a target URL.');
    }

    const reportPath = new URL(reportHref, page.url()).pathname;
    await balanceSheetLink.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(reportPath);

    const expandAllButton = page.getByRole('button', { name: /Expand All/i });
    await expect(expandAllButton).toBeVisible();
    await expandAllButton.click();
    await pauseForDemo();
  });

  test('TC-21 - Load GST-3B and Open the First Right-Side Section', async () => {
    await page.getByRole('button', { name: 'Reports' }).click();
    const gst3bLink = page.locator('a.mega-link').filter({
      hasText: /^\s*GST-3B\s*$/i,
    });
    await expect(gst3bLink).toBeVisible();
    const reportHref = await gst3bLink.getAttribute('href');
    if (!reportHref) {
      throw new Error('The GST-3B report link does not have a target URL.');
    }

    const reportPath = new URL(reportHref, page.url()).pathname;
    await gst3bLink.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(reportPath);
    const loadButton = page.locator('button:visible').filter({ hasText: /^\s*Load\s*$/i }).first();
    await expect(loadButton).toBeVisible();
    await loadButton.click();
    const reportSections = page.locator('#rail .rail-item');
    await expect(reportSections.first()).toBeVisible();
    await pauseForDemo();

    const outwardSalesHeading = page.locator('#rail h2').filter({
      hasText: /^\s*Outward supplies \(sales\)\s*$/i,
    });
    const firstOutwardSection = outwardSalesHeading.locator(
      'xpath=following-sibling::button[contains(@class, "rail-item")][1]'
    );
    await expect(firstOutwardSection).toBeVisible();
    await firstOutwardSection.click();
    await expect(firstOutwardSection).toHaveAttribute('aria-current', 'true');
    const innerValues = page.locator('.tablewrap');
    await expect(innerValues).toBeVisible();
    await innerValues.evaluate(element => {
      element.scrollTop = 0;
    });
    await innerValues.hover();
    const innerScrollDistance = await innerValues.evaluate(
      element => element.scrollHeight - element.clientHeight
    );
    for (let distance = 0; distance < innerScrollDistance; distance += 300) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(500);
    }
    await expect.poll(
      () => innerValues.evaluate(element => element.scrollTop),
    ).toBeGreaterThanOrEqual(Math.max(0, innerScrollDistance - 10));
    await page.waitForTimeout(demoPauseMs);
  });

  test('TC-22 - Return to Dashboard, Hover Header Controls, and Open AI Assistant', async () => {
    const dashboardUrl = new URL('/AccessManagement/Dashboard', OrbisOneLoginConfig.baseURL);
    await page.goto(dashboardUrl.toString(), { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(url => new URL(url).pathname === dashboardUrl.pathname);

    const personalisation = page.locator('[title="Personalise"]');
    const help = page.locator('[title="Help (opens the user manual for this page)"]');
    const notifications = page.locator('[title="Notifications"]');
    const chat = page.locator('[title="Chat"]');
    const aiAssistant = page.locator('[title="AI Assistant"]');
    const voiceCommand = page.locator('#voice-nav-btn');

    for (const control of [personalisation, help, notifications, chat, aiAssistant, voiceCommand]) {
      await expect(control).toBeVisible();
      await control.hover();
      await page.waitForTimeout(demoPauseMs);
    }

    await aiAssistant.click();
    await page.waitForTimeout(demoPauseMs);
    await expect(page.locator('.ai-sub')).toContainText('Reports assistant');
  });



});