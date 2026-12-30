import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { Shipper, Consignee, overSeasAgent } from '../utils/orbisonePartyTestConfig';
import { DivisionSelectionPage } from '../pages/DivisionSelection';

test.describe('Party approval management', () => {
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let adminPage: AdminPage;
  let approvalSystemPage: ApprovalSystemPage;
  let divisionSelectionPage: DivisionSelectionPage;


  test.beforeEach(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision('Export Sea');
    await divisionSelectionPage.expectSelectedDivision('Export Sea');

    adminPage = new AdminPage(page);
    await adminPage.openApprovalSystem();
    approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
  });


  test.afterEach(async () => {
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.logout();
    await context.close();
  });



  test('TC-01 -Approve a Shipper', async () => {
    const partyRow = page.getByRole('row').filter({ hasText: Shipper });
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    await approvalSystemPage.searchParty(Shipper);
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await approvalSystemPage.verifyApprovedParty(Shipper);
  });


  test('TC-02 -Approve a Consignee', async () => {
    const partyRow = page.getByRole('row').filter({ hasText: Consignee });
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    await approvalSystemPage.searchParty(Consignee);
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await approvalSystemPage.verifyApprovedParty(Consignee);
  });

  test('TC-03 -Approve a OverSeas Agent', async () => {
    const partyRow = page.getByRole('row').filter({ hasText: overSeasAgent });
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openPartyMaster();
    await approvalSystemPage.searchParty(overSeasAgent);
    await approvalSystemPage.openReview(partyRow);
    await approvalSystemPage.approveParty(partyRow);
    await approvalSystemPage.verifyApprovedParty(overSeasAgent);
  });

  test('TC-04 - Create and approve a quotation number', async () => {
    const quotationNumber =
      process.env.QUOTATION_APPROVAL_NUMBER?.trim() || '69-TMP-Q-2627';

    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openQuotationMaster();
    const quotationRow = await approvalSystemPage.searchQuotation(quotationNumber);
    await approvalSystemPage.openReview(quotationRow);
    const approvedQuotationNumber = await approvalSystemPage.approveQuotation(quotationRow);
    await approvalSystemPage.verifyApprovedQuotation(approvedQuotationNumber);
  });

});
