# OrbisOne Export Sea Page – Test & Assessment Report

## 1. Test target

Current page observed in browser:

- URL: http://orbisone.in/Operations/ShipmentRegistration/RegistrationES
- Page title: Export Sea - OrbisOne.Web
- Browser session: authenticated user Shivam Singh / Ww

## 2. Page structure observed

The page is the **Export Sea Shipment Registration** page under **Operations → Export Sea** with the **Search** tab selected by default.

Observed UI sections:

- Top navigation bar with project branding **Orbis One**.
- Global search box with search scope: **Invoice / Docket**.
- Location selector: **Noida**.
- Functional context selectors: **Export Sea** and **FY 2026-27**.
- Session timer: **59:03**.
- AI Assistant, Notifications, Help, Personalise controls.
- User profile label **SS / Shivam Singh / Ww**.
- Left-side vertical navigation with modules such as Dashboard, Admin, Master, Operations, Accounting, EDI Master, EDI, Reports.
- Quick menu with Dashboard / Bill of Lading / Invoice.
- Main shipment registration panel with tabs:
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

The Search tab contains visible form rows with fields such as:

- Search By: Select / ETA / ETD
- From Date: 04/09/2026
- To Date: 11/09/2026
- Operation Type: Cancelled / Complete
- FCL/LCL: Select / FCL / LCL
- EDI Job No
- Docket No
- BOE No

## 3. What is working correctly

The UI clearly appears to be an authenticated OrbisOne portal page with a consistent layout:

- navigation header is visible
- left-side module list is visible
- Export Sea context and FY context selectors are visible
- user avatar and session timer visible
- tabs and Search form are visible
- form controls are present with labels and data fields

This means the shell/page layout itself is largely present and usable for a standard orientation test.

## 4. What is failing or suspicious

The browser session produced concrete runtime evidence:

### Runtime error evidence

1. `Tabulator Creation Error - no element found matching selector: #tableDocket`
   - This means the page tried to initialize a tabulator grid/table but the expected DOM element `#tableDocket` is missing.

2. `TypeError: Cannot read properties of null (reading 'subscribe')`
   - In the browser page, this error is coming from the page logic file at `http://orbisone.in/areas/operations/shipmentplaning/shipmentplaning.js` around line 218.
   - The error is likely triggered because the code expects a non-null object and is trying to call `.subscribe()` on `null`.

3. `Invalid column definition option: isVisible`
4. `Invalid column definition option: isDefault`
   - These warnings point to column configuration definitions being passed to a grid/table component that no longer accepts or ignores those options.

### Meaning of the error chain

These browser errors indicate that the page is not fully initialized in a healthy state. The UI shell loads, but the data grid/table initialization for `Shipment Registration` Search is not ready. The error chain suggests:

- table selector cannot be found (`#tableDocket`)
- grid event subscription is attempted on a missing element
- table columns use obsolete or unsupported Tabulator options (`isVisible`, `isDefault`)

## 5. Page health verdict

### Status

- UI shell: visible and usable
- Functional page: partially broken
- Data grid/table runtime: failed
- JS warning cluster: present

### Verdict

The current Export Sea page is **not fully healthy**.

The root UI is visible, but JS initialization and resource wiring appear incomplete or inconsistent. This is enough to avoid confident completion of a full page test or end-to-end shipment registration flow.

## 6. Likely causes

The most likely causes are:

1. Missing DOM element `#tableDocket`
   - Grid/table placeholder not rendered by the server or not created by the script.

2. Incorrect grid initialization order
   - Page JS tries to bind a Tabulator table before the table container element is created.

3. Broken or mismatched Tabulator configuration
   - The columns are configured with options that are not valid in the installed Tabulator version.

4. Null object assumption in Shipment Planning JS
   - The code likely expects an event stream or observable, but it receives `null` and calls `.subscribe()`.

5. Back-end data binding / partial page rendering
   - The page can render the menu/layout shell but not the actual search grid or related component state.

## 7. Correctness / wrongness assessment

### Correct / acceptable

- The top navigation is aligned with an OrbisOne application workflow.
- The page title and route are consistent.
- The Search tab, filters, and basic widgets appear.

### Wrong / broken

- `#tableDocket` is referenced by JS but not present in DOM.
- `shipmentplaning.js` calls `.subscribe()` on a null object.
- The page emits warnings for invalid Tabulator column definitions (`isVisible`, `isDefault`).

### Likely hidden or untested possibilities

The following may be true, but cannot be confirmed from the visible evidence alone:

- backend data model is sending no shipment grid records
- server side route `/Operations/ShipmentRegistration/RegistrationES` is not returning a complete HTML or JSON data model
- browser can receive HTML but cannot initialize JS components due version mismatch
- the app may require additional server-side context such as tenant/branch/fiscal year being selected correctly
- the page may have a data permission or role issue that prevents the Docket grid from being generated

## 8. What should be tested next

A complete test should include the following:

1. Page load check:
   - verify page title and URL
   - verify presence of top navigation and left-side menu
   - verify Search tab active

2. Grid/table initialization check:
   - verify `#tableDocket` exists after JS init
   - verify no Tabulator page-level runtime error

3. Form validation tests:
   - choose `Search By` and verify date fields project correctly
   - verify `Operation Type` and `FCL/LCL` dropdown states

4. Negative-flow tests:
   - invalid date range
   - valid date range with no search results
   - invalid input in Docket/EDI/BOE fields

5. Data load and table data tests:
   - confirm rows load in the table after a valid search
   - confirm row count and fields appear

6. Component compatibility and script health:
   - run in the browser console to capture all errors/warnings
   - verify Tabulator column definition options accepted by the version being used

## 9. Recommended documentation note

The route page has a **healthy top-level layout** but a **failing dynamic component**. The right conclusion is not “the whole page is broken,” but rather: the shell is present, the main layout is visible, and the Shipment Registration Search grid/table functionality is not fully initialized due to missing DOM element and incompatible grid configuration.

## 10. Suggested next action

- Check the generated HTML for a table placeholder like `#tableDocket` or `#tableTemp` before JS runs.
- Review the JavaScript `shipmentplaning.js` around the line that calls `.subscribe()`.
- Review the Tabulator column configuration object for `isVisible` and `isDefault` and replace with supported options according to the actual Tabulator version.
- Verify that the Docket table container is rendered only after the correct data model is available.
- If the grid is optional, hide the grid or fail gracefully instead of throwing page-level runtime errors.
