# GrantTrack by XL Eagle — Demonstration Build

**Prepared for LifePath Systems (Collin County MHMR, McKinney, TX) — RFP ADMIN-2027-RFP-002, "Research, Evaluation, Data Management, and Grant Performance Monitoring Services."**

GrantTrack is a grant data-management, performance-monitoring and compliance platform. This build is the working demonstration requested in the RFP's evaluation of "Data management platform functionality and technical capability": every requirement in Appendix A (Technical Compliance Matrix) maps to a feature you can use in the browser.

> **All data is fictional.** Grants, award numbers, staff names, client IDs and values are invented sample data. Every screen shows a "Sample fictional demonstration data" badge. No LifePath data or logos are used.

## How to run

The demo is a static site with no build step and no backend. All libraries are stored in `vendor/` and nothing loads from a CDN at runtime.

```bash
cd granttrack-demo
python -m http.server 8000
# open http://localhost:8000/
```

- **GitHub Pages:** publish the folder as-is. It works at any sub-path because it uses relative URLs and hash routing (`#/dashboard`).
- **Sign in:** the sign-in card shows **Evaluator access password: 123**. Type `123` and select **Enter demo**. If nobody types anything, a visible countdown ("Entering demo automatically in 10s") opens the demo as the **Executive** role. Select **Stay on this page** to pause the countdown. There is no MFA step for evaluators. MFA and SSO are shown as production settings under Administration → Security.
- **Switch roles:** use the **Viewing as** selector in the top bar (Program Staff, Grant Manager, Executive, Center Approver, System Administrator) to see navigation, data scope and actions change.
- **Saved changes:** state is stored in browser `localStorage`. **Reset demo data** (bottom of the sidebar) restores the original dataset.
- **Demo date:** the storyline is fixed at **December 5, 2026**, so due dates and overdue items stay the same whenever you present it.

## Demo walkthrough (about 10 minutes)

1. **Open the demo.** Type the evaluator password `123` (or wait 10 seconds). The demo opens as Executive. Show the portfolio KPIs and trends. Click any (i) icon to see how that number is calculated.
2. **Switch to Grant Manager.** Go to Grant portfolio → CCBHC-EXP. Show the Performance measures (month or quarter view), Variances and Corrective actions tabs.
3. **Data entry → CCBHC encounter.** Click "Load example with errors" → "Validate & save" to show the error summary. Show Data quality → Exceptions → Correct, where a reason is required.
4. **Import data.** Click "Load sample file" → Validate to show the validation report, including the duplicate.
5. **Form builder.** Edit a field, add conditional logic, test it in the live preview, then publish with a change note.
6. **Compliance calendar.** Open the SF-425 item. Switch to **Center Approver** → "Authorize official submission" → attest and e-sign.
7. **Reports.** Generate the quarterly report and export to Excel, CSV or PDF (print). Then show the ad hoc builder.
8. **Audit trail.** Show that every action above was recorded with old and new values.
9. **Switch to System Administrator.** Show the roles matrix, security configuration, and Export & transition → ZIP bundle.

## Appendix A feature mapping

| Appendix A requirement | Where it is in GrantTrack |
|---|---|
| Configurable grant data collection | **Form builder**: standard and user-defined fields, field types, required flags, ranges, picklists, format rules, conditional logic, duplicate keys, versioned publish. **Data entry** screens are generated from each form. |
| Grant-specific reporting templates | **Reports**: monthly status, quarterly grant performance, annual summary and data quality reports, built per grant from live data, with a template version on each deliverable. |
| Performance measures and target tracking | **Grant detail → Performance measures**: actual vs. target by month or quarter, status, missing-month flags, target edits (audited). Also objectives, milestones and the grant-period history tab. |
| Dashboards and visual reporting | **Dashboard** with views for each role (Executive, Grant Manager, Program Staff, Center Approver, Administrator), KPIs, trends, division breakdowns and variance highlights. Every chart has a data-table alternative. |
| Automated validation rules | Required, range, type, picklist, format, no-future-date and cross-field rules (date order, conditional required, max-days), duplicate detection and timeliness checks. These run at entry, at import, in the builder preview, and continuously in Data quality. |
| Audit trails and change history | **Audit trail**: user, role, timestamp, action, entity, field, old and new values. Filterable and exportable. Record-level correction history with mandatory reasons. |
| User permissions and access controls | **Administration → Roles & permissions** matrix, enforced live. Program Staff see only their assigned grants. Only the Center Approver can authorize submissions, and that role cannot be given to vendor staff. |
| Standard-format data exports | CSV and Excel (.xlsx via SheetJS) on reports, data quality, audit, data dictionary and ad hoc results; PDF through print-styled reports. |
| Approved-system integration | **Administration → Integrations**: CSV import, SFTP, REST API and state-template exports, plus a field mapping table. Labeled as configuration, with Center security review required. |
| Role-specific training and documentation | **Help & training**: a quick-start guide for each role, training curriculum, searchable help center and support levels. |
| Encryption and security controls | **Administration → Security**: MFA enforcement, SSO, a working session timeout, encryption, 42 CFR Part 2 handling and audit retention. Labeled as proposed production configuration. |
| Backup and disaster recovery | **Administration → Security**: nightly backups, 35-day retention, RPO 24h / RTO 8h, restore testing. Proposed design. |
| Grant compliance calendar and alerts | **Compliance calendar**: award conditions mapped to deliverables, data and deadlines; calendar and list views; overdue and upcoming alerts (bell icon, nav badge, dashboard); workflow Draft → Internal review → Center approval → Submitted with e-signed Center authorization. |
| Data quality reporting | **Data quality**: overall and per-grant scores (completeness, accuracy, timeliness, consistency), exceptions list, correction log, documented exceptions, sampling and source reconciliation, printable report and Excel export. |
| Transition and data portability | **Export & transition**: one-click ZIP containing the full JSON dataset, one CSV per entity, the data dictionary, configuration files and a README manifest. No proprietary formats or extraction fees. |

The demo also covers these RFP requirements:

- **Evaluation module:** logic models and evaluation plans for three grants (CCBHC, MHJII, ECI), with human-subjects determinations.
- **Variance explanations:** required for any monthly variance beyond the configurable threshold.
- **Corrective actions:** each has an owner, due date, follow-up date and status.
- **Locked reporting periods:** closed periods are locked, and unlocking is audited.
- **Reproducible reports:** each report carries a data checksum and a definitions appendix.
- **Scheduled reports:** schedule settings are included (delivery is simulated in the demo).

## Sample data

There are seven fictional grants across four divisions:

| Code | Grant | Division |
|---|---|---|
| CCBHC-EXP | SAMHSA CCBHC Expansion | Behavioral Health |
| 988-MCOT | 988 crisis line and mobile crisis | Behavioral Health |
| MHGJII | HHSC Mental Health Grant for Justice-Involved Individuals | Behavioral Health |
| TTOR | Texas Targeted Opioid Response subaward | Behavioral Health |
| ECI-PARTC | IDEA Part C early childhood services | ECI |
| IDD-CRISIS | IDD crisis intervention and respite | IDD |
| BHWF-DM | Workforce retention and data modernization | Administrative |

The dataset includes:

- 23 measures with 23 months of monthly data (Jan 2025–Nov 2026)
- 20 award requirements, 18 milestones and 7 corrective actions
- About 340 record-level entries across 4 forms

Data quality problems were seeded on purpose so the quality features have something to show: duplicates, out-of-range values, format errors, conditional-required misses, date-logic errors, a future date, late entries and missing monthly values. Some measures are below target and some deliverables were submitted late. The dataset is generated from a fixed seed, so a reset always restores the same data.

## Proposed production architecture

*This section describes the **proposed** production design. These are not certifications held. Final controls will be set with LifePath IT security during implementation.*

- **Hosting:** HIPAA-eligible U.S. cloud region (Microsoft Azure or AWS) under a signed Business Associate Agreement; 42 CFR Part 2 data segmented and flagged.
- **Application:** containerized web application and API behind a web application firewall; separate staging environment for tested monthly releases.
- **Database:** managed PostgreSQL with **AES-256 encryption at rest** (database, file storage and backups); keys held in a cloud key management service.
- **Transport:** **TLS 1.2+** everywhere, with HSTS.
- **Identity:** **SSO via Microsoft Entra ID or Okta** (SAML 2.0 / OIDC); **MFA enforced** for every role; SCIM provisioning; role-based least-privilege access; idle session timeout.
- **Audit and monitoring:** append-only audit log, centralized security logging with alerting, monthly vulnerability scanning, annual third-party penetration test.
- **Backup and disaster recovery:** **nightly backups with 35-day retention** plus point-in-time recovery; **RPO 24 hours / RTO 8 hours**; documented restore tests.
- **Integration:** CSV/Excel import with validation, SFTP pickup from Center-controlled hosts, read-only REST API (OAuth 2.0). Every interface goes live only after Center authorization and a parallel-run reconciliation.
- **Records and transition:** retention per award terms and the Texas records schedule; full export at any time; secure return or certified destruction at contract end.
- **Accessibility:** WCAG 2.1 AA / Section 508. A VPAT/ACR will be provided for the production release.

## What this demo includes vs. production

| Area | In this demo | In production |
|---|---|---|
| Hosting | Static browser app; state in `localStorage` | Hosted multi-user service with server-side storage and access control |
| Sign-in, MFA / SSO | Shared evaluator password (`123`) with 10-second automatic entry; MFA/SSO shown as configuration | Center SSO (Entra ID or Okta) with enforced MFA for every role |
| Integrations, security settings, scheduled delivery | Shown as configuration | Live after Center security review |
| Encryption, backups, monitoring | Not implemented in a static demo; described as the proposed production design | Implemented and tested in the hosted service |

## Folder layout

```
index.html            app shell
css/app.css           design system (Inter, 8px spacing, neutral palette), responsive and print styles
js/util.js            helpers (dates, CSV, downloads, seeded random numbers)
js/seed.js            fictional sample data generator
js/store.js           state, permissions, audit, calculation and validation engine
js/ui.js              layout shell, components, accessible charts, dialogs
js/views-*.js         screens
vendor/               Chart.js 4.4.6, SheetJS 0.20.3, JSZip 3.10.1, Inter 4.1 font (SIL OFL), all stored locally
screenshots/          1600px-wide captures (tablet: 820px @2x); screenshots/hero/ has 3200px @2x hero shots
```
