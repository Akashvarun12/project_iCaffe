# OrbisOne Complete Test & Assessment Document

## 1. Scope

This document captures the current browser-observed state of the live OrbisOne page:

http://orbisone.in/Operations/ShipmentRegistration/RegistrationES

It records what is visible, what is not visible, what runtime errors are present, what is likely broken, and what should be tested next.

## 2. Current page observed

- Title: `Export Sea - OrbisOne.Web`
- URL: `http://orbisone.in/Operations/ShipmentRegistration/RegistrationES`
- Authenticated user visible in the top navigation: `Shivam Singh`, initials `SS`
- Current financial year visible: `FY 2026-27`
- Current location visible: `Noida`
- Current page section: `Export Sea`

## 3. Layout and structural observations

The page is clearly the shipping/operations portal layout and contains the following major UI components:

### 3.1 Top bar

Visible top-bar UI includes:

- Orbis One branding
- Search box placeholder: `Search Invoices, Docket…`
- Search category dropdown: `Invoice` and `Docket`
- Branch/location selector: `Noida`
- Functional context selector: `Export Sea`
- Fiscal year selector: `FY 2026-27`
- Session timer: `59:03`
- AI Assistant, Notifications, Help, Personalise controls
- Logged-in user control: `SS / Shivam Singh / Ww`

### 3.2 Left-side modules

The visible left-side page navigation contains many menu groups such as:

- Dashboard
- Admin
- Master
- Operations
- Accounting
- EDI Master
- EDI
- Reports

### ### 3.3 Main page content

The main page is a shipment registration workspace with tabs:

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

The active tab is the Search tab.

### 3.4 Search tab fields

The visible Search form area has the following fields and options:

- Search By:
  - `Select`
  - `ETA`
  - `ETD`

- From Date:
  - `04/09/2026`

- To Date:
  - `11/09/2026`

- Operation Type:
  - `Cancelled`
  - `Complete`

- FCL/LCL:
  - `FCL`
  - `LCL`

- EDI Job No
- Docket No
- BOE No

## 4. Browser error evidence

During page load and script execution, the browser emitted the following errors and warnings.

### 4.1 Browser errors

1. `Tabulator Creation Error - no element found matching selector: #tableDocket`

2. `TypeError: Cannot read properties of null (reading 'subscribe')`
   at `http://orbisone.in/lib/tabulator/js/tabulator.min.js...`
   and triggered around the file:
   `http://orbisone.in/areas/operations/shipmentplaning/shipmentplaning.js`
   with line reference around `218`.

### 4.2 Browser warnings

The browser also reported invalid column definition options:

- `isVisible`
- `isDefault`

These warnings are consistent with a column definition object being passed to a table/grid component that does not accept that option in the currently loaded version of the library.

## 5. Meaning of the error chain

This is the likely error chain:

1. The page shell is loaded and the route is valid.
2. The page tries to run a Tabulator grid from the shipment planning area.
3. The expected table container, `#tableDocket`, is missing.
4. The page then continues into code that expects a non-null object and calls `.subscribe()` on null.
5. Column definition warnings indicate that the table configuration is stale, incompatible, or wrongly shaped.

The final net effect is that the UI shell is visible, but a data component/grid or search function is not usable.

## 6. Correctness assessment

### Good / working

- Application route loads and page title is correct.
- OrbisOne navigation and workspace layout are visible.
- Page has session/time context and username display.
- Search tab and Search form fields are visible.
- Existing route and selected filters align with the intended flow.

### Likely broken / not healthy

- Docket table container selector `#tableDocket` is not available in DOM when the data grid initialization starts.
- JS event subscription logic in `shipmentplaning.js` is looking at a null object instead of a valid table object or event stream.
- Tabulator column options `isVisible` and `isDefault` are invalid for the grid component version in use.

## 7. Likely root causes

The most probable causes are:

1. Missing DOM table placeholder or container.
   - `#tableDocket` may be expected by the JS but never rendered in HTML.

2. Incorrect script initialization order.
   - The page attempts to create or bind a Tabulator without the correct source HTML element.

3. Outdated or incompatible Tabulator options.
   - Using `isVisible` and `isDefault` in a column definition may break in the installed library version.

4. Null object handling bug.
   - Code calls `.subscribe()` on a missing object, likely because an input object or grid object is null.

5. Broken data loading or server partial page rendering.
   - The page can show the navigation shell but not the actual grid.

## 8. Risk / reliability conclusion

The overall page is not fully reliable. The shell loads, but the grid/table/research component still raises runtime issues. It is not a clean “all components ready” page.

The correct risk statement is:

> The layout and navigation are visible, but the dynamic grid/table flow behind the Export Sea Search page is partially broken due to missing DOM element, null subscription path, and invalid table column configuration.

## 9. Recommended test plan

### 9.1 Load smoke tests

- Verify the title: `Export Sea - OrbisOne.Web`
- Verify the URL route: `/Operations/ShipmentRegistration/RegistrationES`
- Verify the Search tab is active
- Verify the top navigation and left module navigation exist

### 9.2 Form/filter smoke tests

- Search By dropdown loads with Select, ETA, ETD
- From Date and To Date fields are populated and can be edited
- Operation Type dropdown displays Cancelled and Complete
- FCL/LCL dropdown displays FCL and LCL

### 9.3 Grid initialization tests

- `#tableDocket` element should be available before grid creation
- The page should not emit a "Tabulator Creation Error"
- The grid should render into a known container without throwing exceptions

### 9.4 Negative scenarios

- Invalid date range test
- Empty search result test
- Invalid `FCL/LCL` or `Operation Type` combination test

## 10. Recommended next action

The next best action is code-level investigation rather than plain UI observation:

- Inspect the file `shipmentplaning.js` that produced the runtime error.
- Determine if `#tableDocket` is generated by the HTML view or only by a JS call.
- Replace invalid Tabulator column definition options with current supported settings.
- Add a guard so JS does not assume a non-null table/grid object before calling `.subscribe()`.

## 11. Summary

The Exports Sea registration page is in a **partially loaded but broken dynamic-data state**.

The root shell is visible, but dynamic page code controlling search/grid rendering has failed. The most likely reasons are a missing table element, null event subscription flow, and incompatible column option metadata. A reliable page test cannot be marked as complete until those errors are eliminated.
