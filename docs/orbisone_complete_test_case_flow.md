# OrbisOne Complete Test Case Flow

## 1. Objective

Validate whether the currently observed Export Sea page route is reachable and whether its main UI structure and dynamic shipment registration/search grid flow behave as expected.

URL under test:

http://orbisone.in/Operations/ShipmentRegistration/RegistrationES

Page title expected:

Export Sea - OrbisOne.Web

## 2. Precondition

User is already authenticated through the OrbisOne login flow and the session is active. Current browser context shows the logged-in user as Shivam Singh with visible top-bar context.

## 3. Test environment

- Base page route: `/Operations/ShipmentRegistration/RegistrationES`
- Location context: `Noida`
- Functional context: `Export Sea`
- Fiscal year context: `FY 2026-27`

## 4. Test data / visible states

The current page presents the following visible search fields:

- Search By => Select / ETA / ETD
- From Date => `04/09/2026`
- To Date => `11/09/2026`
- Operation Type => Cancelled / Complete
- FCL/LCL => FCL / LCL
- EDI Job No
- Docket No
- BOE No

## 5. Smoke test flow

### TC-01: Verify page loads successfully

Step 1. Navigate to the URL.
Step 2. Confirm the page title is `Export Sea - OrbisOne.Web`.
Step 3. Confirm the main navigation is visible.
Step 4. Confirm left-side module navigation is visible.

Expected result:

The UI shell loads and the page route is valid.

### TC-02: Verify top navigation and user context

Step 1. Confirm Orbis One branding appears.
Step 2. Confirm search box is visible.
Step 3. Confirm the selected search category dropdown is visible and default value is `Docket`.
Step 4. Confirm location selector shows `Noida`.
Step 5. Confirm business context shows `Export Sea` and `FY 2026-27`.
Step 6. Confirm session timer is visible.
Step 7. Confirm logged-in user is Shivam Singh / `SS`.

Expected result:

Navigation context and user identity are visible and aligned with the logged-in session.

### TC-03: Verify left navigation and quick actions

Step 1. Confirm the left module navigation list is visible.
Step 2. Confirm modules such as Dashboard, Admin, Master, Operations, Accounting, EDI Master, EDI, and Reports are visible.
Step 3. Confirm the quick action area includes Dashboard, Bill of Lading, and Invoice.

Expected result:

The page has a usable top-level app structure.

### TC-04: Verify shipment registration tab structure

Step 1. Confirm the main workspace has the following tabs:

- Search
- Shipment
- Receiving Documents
- Container
- Status
- Mapping
- RailOut
- Shipment Plan
- Provisional Cost
- Document List
- Hazardous
- Audit Log

Step 2. Confirm the Search tab is selected.

Expected result:

The registered tab structure is visible.

## 6. Search form validation flow

### TC-05: Verify Search form fields

Step 1. Open the Search tab.
Step 2. Confirm that the fields exist:

- Search By dropdown
- From Date textbox
- To Date textbox
- Operation Type dropdown
- FCL/LCL dropdown
- EDI Job No textbox
- Docket No textbox
- BOE No textbox

Expected result:

All search fields are visible and in the expected section.

### TC-06: Verify field defaults and dropdown contents

Step 1. Confirm `Search By` dropdown displays `Select`, `ETA`, and `ETD`.
Step 2. Confirm `Operation Type` dropdown displays `Cancelled` and `Complete`.
Step 3. Confirm `FCL/LCL` dropdown displays `FCL` and `LCL`.

Expected result:

Expected values are present and form mapping is consistent with the visible UI.

### TC-07: Verify date range UI flow

Step 1. Confirm `From Date` is populated with `04/09/2026`.
Step 2. Confirm `To Date` is populated with `11/09/2026`.
Step 3. Attempt an invalid date range such as `To Date` before `From Date`.

Expected result:

The UI should either validate the date range or show a clear validation message rather than throwing a JavaScript error.

## 7. Dynamic grid / registration flow

### TC-08: Verify table grid initialization

Step 1. Load the page with all resources.
Step 2. Observe browser console and page errors.
Step 3. Verify whether the Docket grid container `#tableDocket` is present.

Expected result:

The table grid should be created in the DOM and the Docket grid should render without errors.

### Current runtime evidence

Observed browser errors:

- `Tabulator Creation Error - no element found matching selector: #tableDocket`
- `TypeError: Cannot read properties of null (reading 'subscribe')`

Observed warnings:

- `Invalid column definition option: isVisible`
- `Invalid column definition option: isDefault`

Expected result after fix:

A valid table grid container exists; no `Tabulator Creation Error` occurs; no null `.subscribe()` call occurs; no invalid column definition warnings occur.

## 8. Failure expectations and user-impact conclusion

The current page fails at the dynamic grid initialization layer, even though the page shell and search UI are visible. This means the page is not fully ready for a complete shipment registration search workflow.

The required form UI can be seen, but the grid search data table cannot be safely used.

## 9. Recommended automated regression test cases

### TC-09: Full page render without JS errors

Step 1. Load page.
Step 2. Capture browser console errors.
Step 3. Assert that there are no `Tabulator Creation Error`, `subscribe()` null errors, or invalid column definition warnings.

Expected result:

No page errors or warnings during render.

### TC-10: Search grid empty state

Step 1. Load page.
Step 2. Search with a valid date range and no matching results.
Step 3. Confirm that an empty table state or zero-row message is displayed.

Expected result:

The UI handles empty results gracefully.

### TC-11: Search grid selected result flow

Step 1. Load page.
Step 2. Search using a valid search combination.
Step 3. Confirm the grid rows render in the Docket table.

Expected result:

Rows are visible and correctly positioned in the dynamic table.

### TC-12: Invalid combination handling

Step 1. Provide invalid or incomplete search parameters.
Step 2. Attempt to submit the search.

Expected result:

Appropriate validation messages appear and the app does not throw JavaScript errors.

## 10. Bug summary / report

Affected page:

http://orbisone.in/Operations/ShipmentRegistration/RegistrationES

Observed runtime issues:

1. Missing DOM selector `#tableDocket`
2. Null object `.subscribe()` call
3. Invalid Tabulator options `isVisible` and `isDefault`

High-level verdict:

The UI shell is visible and consistent, but the data-search/grid layer is not ready and cannot be trusted for a complete test pass.

## 11. Suggested remediation

1. Ensure the `#tableDocket` grid element exists in the DOM before Tabulator initialization.
2. Add a null guard before `.subscribe()` usage.
3. Remove or replace unsupported `isVisible` and `isDefault` column flags with supported options in the installed Tabulator version.
4. Add event-safe table rendering state for empty or failed data responses.

## 12. Final assessment

The test flow should be considered failed for the dynamic grid/table section until the runtime errors are eliminated. The page should not be called fully complete until the Registration Search screen has a valid table container, valid data binding, and no browser-level JS errors.
