/* GrantTrack demo - FICTIONAL sample data generator.
   Every name, client ID, award number and value below is invented for demonstration.
   Generation is deterministic (seeded PRNG) so "Reset demo data" always yields the same dataset. */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util;

  const DATA_FROM = '2025-01';
  const DATA_TO = '2026-11';

  GT.DIVISIONS = [
    { id: 'BH', name: 'Behavioral Health', color: '#0d9488' },
    { id: 'IDD', name: 'Intellectual & Developmental Disabilities', short: 'IDD', color: '#6d28d9' },
    { id: 'ECI', name: 'Early Childhood Intervention', short: 'ECI', color: '#c2410c' },
    { id: 'ADM', name: 'Administrative', color: '#1d4ed8' }
  ];

  GT.ROLES = [
    { id: 'PS', name: 'Program Staff', desc: 'Enters and corrects service data for assigned grants; prepares draft deliverables.' },
    { id: 'GM', name: 'Grant Manager', desc: 'Manages measures, forms, variances and corrective actions; performs internal review.' },
    { id: 'EX', name: 'Executive', desc: 'Read-only portfolio dashboards, reports and audit visibility.' },
    { id: 'CA', name: 'Center Approver', desc: 'LifePath-designated official. The only role that can authorize official submissions.' },
    { id: 'SA', name: 'System Administrator', desc: 'Manages users, roles, configuration, integrations and security settings.' }
  ];

  function users() {
    return [
      { id: 'u1', name: 'Maria Alvarez', email: 'm.alvarez@center.example', role: 'PS', org: 'Center', unit: 'Behavioral Health', grants: ['G1', 'G2', 'G4'], active: true, mfa: true, lastLogin: '2026-12-04T16:12:00' },
      { id: 'u2', name: 'Daniel Okafor', email: 'd.okafor@center.example', role: 'GM', org: 'Center', unit: 'Grants Office', grants: 'all', active: true, mfa: true, lastLogin: '2026-12-05T08:03:00' },
      { id: 'u3', name: 'Elaine Porter', email: 'e.porter@center.example', role: 'EX', org: 'Center', unit: 'Executive Team', grants: 'all', active: true, mfa: true, lastLogin: '2026-12-03T07:41:00' },
      { id: 'u4', name: 'Renee Castillo', email: 'r.castillo@center.example', role: 'CA', org: 'Center', unit: 'Authorized Official - Contracts & Compliance', grants: 'all', active: true, mfa: true, lastLogin: '2026-12-02T13:25:00' },
      { id: 'u5', name: 'Sam Whitaker', email: 's.whitaker@xleagle.example', role: 'SA', org: 'XL Eagle', unit: 'Platform Administration', grants: 'all', active: true, mfa: true, lastLogin: '2026-12-05T07:15:00' },
      { id: 'u6', name: 'Lauren Kim', email: 'l.kim@xleagle.example', role: 'GM', org: 'XL Eagle', unit: 'Evaluation & Data Analytics', grants: 'all', active: true, mfa: true, lastLogin: '2026-12-04T11:50:00' },
      { id: 'u7', name: 'Kevin Tran', email: 'k.tran@center.example', role: 'PS', org: 'Center', unit: 'Early Childhood Intervention', grants: ['G5'], active: true, mfa: true, lastLogin: '2026-12-04T09:30:00' },
      { id: 'u8', name: 'Aisha Monroe', email: 'a.monroe@center.example', role: 'PS', org: 'Center', unit: 'IDD Services', grants: ['G6'], active: true, mfa: true, lastLogin: '2026-12-01T15:02:00' },
      { id: 'u9', name: 'Marcus Hill', email: 'm.hill@center.example', role: 'PS', org: 'Center', unit: 'Justice & Forensic Services', grants: ['G3'], active: true, mfa: true, lastLogin: '2026-11-26T10:18:00' },
      { id: 'u10', name: 'Grace Nwosu', email: 'g.nwosu@center.example', role: 'CA', org: 'Center', unit: 'Chief Financial Officer (alternate approver)', grants: 'all', active: true, mfa: true, lastLogin: '2026-11-20T14:44:00' },
      { id: 'u11', name: 'Tom Becker', email: 't.becker@center.example', role: 'PS', org: 'Center', unit: 'Human Resources', grants: ['G7'], active: false, mfa: true, lastLogin: '2026-08-14T12:00:00' }
    ];
  }

  // measure spec: [id, objective, name, unit, agg, dir, target, start, end, noise, decimals, definition, numerator, denominator, source]
  function grantsSpec() {
    return [
      {
        id: 'G1', code: 'CCBHC-EXP', name: 'CCBHC Expansion - Comprehensive Community Services',
        funder: 'SAMHSA (federal)', awardNo: 'SM-DEMO-24-0412', aln: '93.696', division: 'BH',
        start: '2024-09-30', end: '2028-09-29', amount: 4000000, manager: 'u2', staff: ['u1'],
        type: 'Federal direct', status: 'Active',
        objectives: [
          ['O1', 'Expand access to the nine required CCBHC services for adults, children and families in the service area.'],
          ['O2', 'Improve quality and continuity of care for people at elevated suicide risk.'],
          ['O3', 'Reduce wait time from first contact to first clinical appointment.']
        ],
        measures: [
          ['M1', 'O1', 'Unique clients served', 'count', 'sum', 'up', 180, 141, 196, 11, 0, 'Distinct client IDs with at least one billable CCBHC encounter in the month.', 'Distinct client_id on valid encounters', '—', 'CCBHC Client Service Encounter form'],
          ['M2', 'O2', 'Adult suicide risk screening rate', '%', 'avg', 'up', 90, 82, 93, 2.2, 1, 'Share of adult encounters where a standardized suicide risk screen (C-SSRS) was completed.', 'Encounters with suicide_screen_done = Yes', 'All adult encounters', 'CCBHC Client Service Encounter form'],
          ['M3', 'O2', 'Follow-up within 7 days of psychiatric discharge', '%', 'avg', 'up', 75, 60, 70, 3.5, 1, 'Share of psychiatric inpatient discharges with an outpatient follow-up visit within 7 days (HEDIS FUH-7 analog).', 'Discharges with follow-up <= 7 days', 'Psychiatric discharges', 'Hospital discharge feed + encounters'],
          ['M4', 'O3', 'Median days to first appointment', 'days', 'avg', 'down', 10, 16, 9, 1.2, 1, 'Median calendar days from first contact to first clinical appointment for new clients.', 'Median(first_appt - first_contact)', '—', 'Scheduling extract']
        ]
      },
      {
        id: 'G2', code: '988-MCOT', name: '988 Crisis Line & Mobile Crisis Outreach Capacity',
        funder: 'HHSC (federal pass-through, 988 capacity)', awardNo: 'HHSC-988-DEMO-0233', aln: '93.243', division: 'BH',
        start: '2025-01-01', end: '2027-08-31', amount: 1850000, manager: 'u6', staff: ['u1'],
        type: 'Federal pass-through', status: 'Active',
        objectives: [
          ['O1', 'Answer 988 contacts routed to the regional center within national performance standards.'],
          ['O2', 'Deliver timely community-based mobile crisis response that diverts from emergency departments and jails.']
        ],
        measures: [
          ['M5', 'O1', '988 contacts answered in-state', '%', 'avg', 'up', 90, 86, 92.5, 1.3, 1, 'Share of 988 contacts routed to the center that were answered in-state (not rolled over to national backup).', 'Contacts answered in-state', 'Contacts routed', 'Telephony vendor monthly KPI file'],
          ['M8', 'O1', '988 contacts received', 'count', 'sum', 'up', 650, 540, 705, 30, 0, 'Total calls, texts and chats routed to the center.', 'Routed contacts', '—', 'Telephony vendor monthly KPI file'],
          ['M6', 'O2', 'Median mobile crisis response time', 'min', 'avg', 'down', 60, 74, 57, 4, 0, 'Median minutes from dispatch to arrival on scene for mobile crisis episodes.', 'Median(arrival - dispatch)', '—', 'Mobile Crisis Outreach Episode form'],
          ['M7', 'O2', 'Crisis episodes resolved without ED or inpatient', '%', 'avg', 'up', 70, 63, 66, 2.6, 1, 'Share of mobile crisis episodes with a community disposition (no ED transport, inpatient admission or arrest).', 'Episodes with community disposition', 'All closed episodes', 'Mobile Crisis Outreach Episode form']
        ]
      },
      {
        id: 'G3', code: 'MHGJII', name: 'Mental Health Grant for Justice-Involved Individuals',
        funder: 'HHSC (state)', awardNo: 'HHSC-MHJII-DEMO-0057', aln: 'State', division: 'BH',
        start: '2024-09-01', end: '2027-08-31', amount: 2100000, manager: 'u2', staff: ['u9'],
        type: 'State grant', status: 'Active',
        objectives: [
          ['O1', 'Enroll adults with serious mental illness released from county jail into community treatment.'],
          ['O2', 'Reduce recidivism among enrolled participants.']
        ],
        measures: [
          ['M9', 'O1', 'New participants enrolled', 'count', 'sum', 'up', 25, 18, 27, 2.5, 0, 'Participants with a completed enrollment record in the month.', 'Enrollment records', '—', 'Justice-Involved Participant Enrollment form'],
          ['M10', 'O1', 'Engaged in treatment within 30 days of release', '%', 'avg', 'up', 80, 70, 82, 3, 1, 'Share of participants released in the month with a treatment encounter within 30 days of release.', 'Participants with encounter <= 30 days', 'Participants released', 'Enrollment form + encounters'],
          ['M11', 'O2', 'Re-arrest within 6 months of enrollment', '%', 'avg', 'down', 15, 22, 17, 1.6, 1, 'Share of the 6-month-prior enrollment cohort with a new booking (rolling cohort).', 'Cohort members re-booked', 'Cohort enrolled 6 months prior', 'County jail booking match (data use agreement)']
        ]
      },
      {
        id: 'G4', code: 'TTOR', name: 'Texas Targeted Opioid Response - Prevention & Recovery Subaward',
        funder: 'HHSC (federal pass-through, SOR)', awardNo: 'HHSC-TTOR-DEMO-26-118', aln: '93.788', division: 'BH',
        start: '2024-09-30', end: '2027-09-29', amount: 960000, manager: 'u6', staff: ['u1'],
        type: 'Federal pass-through', status: 'Active',
        objectives: [
          ['O1', 'Reduce opioid overdose deaths through naloxone distribution and education.'],
          ['O2', 'Increase access to medications for opioid use disorder (MOUD) and recovery supports.']
        ],
        measures: [
          ['M12', 'O1', 'Naloxone kits distributed', 'count', 'sum', 'up', 300, 215, 342, 22, 0, 'Two-dose naloxone kits distributed to individuals or community partners.', 'Kits distributed', '—', 'Distribution log'],
          ['M13', 'O2', 'Individuals initiated on MOUD', 'count', 'sum', 'up', 20, 12, 17, 2, 0, 'Individuals with first MOUD prescription or dose in the month.', 'MOUD initiations', '—', 'Prescriber referral log'],
          ['M14', 'O2', 'Peer recovery support contacts', 'count', 'sum', 'up', 150, 128, 166, 9, 0, 'Documented peer recovery coach contacts (in person or telehealth).', 'Peer contacts', '—', 'Peer contact log']
        ]
      },
      {
        id: 'G5', code: 'ECI-PARTC', name: 'Early Childhood Intervention - IDEA Part C Services',
        funder: 'HHSC ECI (federal IDEA Part C pass-through)', awardNo: 'HHSC-ECI-DEMO-H181A', aln: '84.181', division: 'ECI',
        start: '2024-09-01', end: '2027-08-31', amount: 3300000, manager: 'u2', staff: ['u7'],
        type: 'Federal pass-through', status: 'Active',
        objectives: [
          ['O1', 'Serve eligible infants and toddlers (birth to 3) with developmental delays in natural environments.'],
          ['O2', 'Meet federal Part C timeliness compliance indicators (100% targets).']
        ],
        measures: [
          ['M15', 'O1', 'Children with an active IFSP', 'count', 'avg', 'up', 420, 396, 436, 6, 0, 'Point-in-time count of children with an active Individualized Family Service Plan at month end.', 'Active IFSPs at month end', '—', 'ECI Referral & IFSP Timeline form'],
          ['M16', 'O2', 'Initial IFSP within 45 days of referral', '%', 'avg', 'up', 100, 95.5, 99.2, 0.9, 1, 'Federal Indicator 7: share of initial IFSPs held within 45 days of referral (documented family delays excluded).', 'Timely initial IFSPs', 'Initial IFSPs held', 'ECI Referral & IFSP Timeline form'],
          ['M17', 'O2', 'Services began within 28 days of IFSP', '%', 'avg', 'up', 100, 97, 99.8, 0.8, 1, 'Federal Indicator 1: share of new services that started within 28 days of family consent.', 'Timely service starts', 'New services', 'ECI Referral & IFSP Timeline form'],
          ['M18', 'O2', 'Timely transition conference', '%', 'avg', 'up', 100, 93, 98, 1.4, 1, 'Federal Indicator 8C: transition conference held at least 90 days before the third birthday.', 'Timely conferences', 'Children exiting at age 3', 'ECI case management extract']
        ]
      },
      {
        id: 'G6', code: 'IDD-CRISIS', name: 'IDD Crisis Intervention & Crisis Respite',
        funder: 'HHSC (state)', awardNo: 'HHSC-IDDCR-DEMO-0091', aln: 'State', division: 'IDD',
        start: '2024-09-01', end: '2027-08-31', amount: 1240000, manager: 'u6', staff: ['u8'],
        type: 'State grant', status: 'Active',
        objectives: [
          ['O1', 'Stabilize individuals with IDD in crisis in the least restrictive setting.'],
          ['O2', 'Ensure timely follow-up after every crisis episode.']
        ],
        measures: [
          ['M19', 'O1', 'Crisis respite days provided', 'count', 'sum', 'up', 90, 70, 97, 6, 0, 'Bed-days of out-of-home crisis respite delivered.', 'Respite bed-days', '—', 'Respite census'],
          ['M21', 'O1', 'Individuals served', 'count', 'sum', 'up', 40, 33, 43, 2.5, 0, 'Distinct individuals receiving crisis intervention or respite.', 'Distinct individuals', '—', 'Crisis episode log'],
          ['M20', 'O2', 'Crisis follow-up within 72 hours', '%', 'avg', 'up', 95, 89, 96, 1.6, 1, 'Share of closed crisis episodes with a documented follow-up contact within 72 hours.', 'Episodes with follow-up <= 72h', 'Closed episodes', 'Crisis episode log']
        ]
      },
      {
        id: 'G7', code: 'BHWF-DM', name: 'Behavioral Health Workforce Retention & Data Modernization',
        funder: 'HHSC (state, ARPA-funded)', awardNo: 'HHSC-BHWF-DEMO-0310', aln: '21.027', division: 'ADM',
        start: '2025-01-01', end: '2026-12-31', amount: 1500000, manager: 'u2', staff: ['u11'],
        type: 'Federal pass-through', status: 'Closeout pending',
        objectives: [
          ['O1', 'Reduce direct-care vacancies through retention incentives and career ladders.'],
          ['O2', 'Modernize data infrastructure and staff competency in data-informed practice.']
        ],
        measures: [
          ['M22', 'O1', 'Direct-care vacancy rate', '%', 'avg', 'down', 12, 18.5, 11.2, 0.6, 1, 'Vacant budgeted direct-care positions divided by total budgeted direct-care positions, month end.', 'Vacant positions', 'Budgeted positions', 'HRIS position control'],
          ['M23', 'O2', 'Required training completion', '%', 'avg', 'up', 95, 89, 97.8, 1.0, 1, 'Share of staff current on required data-privacy and documentation training.', 'Staff current', 'Active staff', 'Learning management system']
        ]
      }
    ];
  }

  // Months intentionally left blank to exercise completeness checks.
  const MISSING = { M13: ['2026-11'], M7: ['2026-11'], M23: ['2026-10', '2026-11'], M18: ['2026-11'] };

  function buildMeasures(spec, rand) {
    const months = U.monthRange(DATA_FROM, DATA_TO);
    const measures = [];
    spec.forEach((g) => {
      g.measures.forEach((m, mi) => {
        const [id, obj, name, unit, agg, dir, target, start, end, noise, dec, def, num, den, source] = m;
        const data = {};
        const gStart = g.start.slice(0, 7);
        months.forEach((ym, i) => {
          if (ym < gStart && g.start > '2024-12-31') return; // grant not yet started
          const t = i / (months.length - 1);
          // gentle ramp + seasonal ripple + noise
          let v = start + (end - start) * (1 - Math.pow(1 - t, 1.6));
          v += Math.sin((i + mi) * 0.9) * noise * 0.5 + (rand() - 0.5) * noise * 1.4;
          if (unit === '%') v = Math.min(100, Math.max(0, v));
          v = U.round(Math.max(0, v), dec);
          data[ym] = (MISSING[id] || []).indexOf(ym) >= 0 ? null : v;
        });
        // Targets: annual step-ups for some count measures (target set per budget period)
        const targets = {};
        Object.keys(data).forEach((ym) => {
          let tv = target;
          if (unit === 'count' && U.fyOf(ym) === 2025) tv = U.round(target * 0.9, 0);
          targets[ym] = tv;
        });
        measures.push({
          id, grantId: g.id, objectiveId: obj, name, unit, agg, direction: dir, target, decimals: dec,
          definition: def, numerator: num, denominator: den, source, frequency: 'Monthly', data, targets
        });
      });
    });
    return measures;
  }

  function milestones() {
    return [
      { id: 'MS1', grantId: 'G1', name: 'Designated Collaborating Organization agreement executed (MAT services)', due: '2025-03-31', done: '2025-03-18', status: 'Complete' },
      { id: 'MS2', grantId: 'G1', name: 'CCBHC certification self-attestation submitted', due: '2025-09-30', done: '2025-10-07', status: 'Complete (late)' },
      { id: 'MS3', grantId: 'G1', name: 'Same-day access model live at all three clinics', due: '2026-12-31', done: null, status: 'At risk' },
      { id: 'MS4', grantId: 'G1', name: 'Annual needs assessment update published', due: '2027-06-30', done: null, status: 'On track' },
      { id: 'MS5', grantId: 'G2', name: 'Second mobile crisis team fully staffed', due: '2025-06-30', done: '2025-06-12', status: 'Complete' },
      { id: 'MS6', grantId: 'G2', name: 'Text/chat 988 coverage expanded to 24/7', due: '2026-03-31', done: '2026-04-20', status: 'Complete (late)' },
      { id: 'MS7', grantId: 'G2', name: 'Law enforcement co-response MOU with two cities', due: '2027-01-31', done: null, status: 'On track' },
      { id: 'MS8', grantId: 'G3', name: 'Jail in-reach liaison embedded at county jail', due: '2025-01-31', done: '2025-01-20', status: 'Complete' },
      { id: 'MS9', grantId: 'G3', name: 'Booking-match data use agreement renewed', due: '2026-11-30', done: null, status: 'Late' },
      { id: 'MS10', grantId: 'G4', name: 'Naloxone vending machines placed (4 sites)', due: '2026-05-31', done: '2026-05-28', status: 'Complete' },
      { id: 'MS11', grantId: 'G4', name: 'Bridge-clinic MOUD referral pathway with two EDs', due: '2027-02-28', done: null, status: 'At risk' },
      { id: 'MS12', grantId: 'G5', name: 'Annual Part C determination - "Meets Requirements"', due: '2026-07-31', done: '2026-07-15', status: 'Complete' },
      { id: 'MS13', grantId: 'G5', name: 'Bilingual evaluator hired', due: '2027-01-15', done: null, status: 'On track' },
      { id: 'MS14', grantId: 'G6', name: 'Crisis respite home licensed (4 beds)', due: '2025-04-30', done: '2025-04-10', status: 'Complete' },
      { id: 'MS15', grantId: 'G6', name: 'Crisis intervention specialist cross-training', due: '2026-12-15', done: null, status: 'On track' },
      { id: 'MS16', grantId: 'G7', name: 'Retention incentive round 2 paid', due: '2026-06-30', done: '2026-06-26', status: 'Complete' },
      { id: 'MS17', grantId: 'G7', name: 'EHR-to-data-warehouse interface in production', due: '2026-10-31', done: null, status: 'Late' },
      { id: 'MS18', grantId: 'G7', name: 'Final closeout report and equipment inventory', due: '2027-03-31', done: null, status: 'On track' }
    ];
  }

  // Award conditions mapped to deliverables, data and deadlines.
  function requirements() {
    const R = [];
    const add = (o) => R.push(Object.assign({ history: [], version: 1, notes: '' }, o));
    // G1 CCBHC
    add({ id: 'R1', grantId: 'G1', condition: 'Programmatic progress report due 30 days after each reporting quarter.', citation: 'NoA Program-Specific Term 4; 2 CFR 200.329', deliverable: 'Quarterly Programmatic Progress Report (Q4 FFY26)', type: 'Performance report', dataSources: 'M1-M4, milestones, narrative', due: '2026-10-30', freq: 'Quarterly', owner: 'u2', status: 'Submitted', submitted: '2026-11-06', submittedBy: 'u4' });
    add({ id: 'R2', grantId: 'G1', condition: 'Federal Financial Report (SF-425) due 90 days after budget period end.', citation: 'NoA Standard Term 12; 2 CFR 200.344', deliverable: 'Annual Federal Financial Report SF-425 (BP2)', type: 'Financial report', dataSources: 'Center general ledger (Center finance prepares; vendor supplies performance data only)', due: '2026-12-29', freq: 'Annual', owner: 'u2', status: 'Center approval' });
    add({ id: 'R3', grantId: 'G1', condition: 'Client-level NOMs interview data entered within 30 days of each interview.', citation: 'NoA Program-Specific Term 7 (GPRA)', deliverable: 'NOMs data upload - November interviews', type: 'Data submission', dataSources: 'CCBHC encounter form, NOMs instrument', due: '2026-12-30', freq: 'Monthly', owner: 'u1', status: 'Draft' });
    add({ id: 'R4', grantId: 'G1', condition: 'Programmatic progress report due 30 days after each reporting quarter.', citation: 'NoA Program-Specific Term 4', deliverable: 'Quarterly Programmatic Progress Report (Q1 FFY27)', type: 'Performance report', dataSources: 'M1-M4, milestones, narrative', due: '2027-01-30', freq: 'Quarterly', owner: 'u2', status: 'Draft' });
    add({ id: 'R5', grantId: 'G1', condition: 'Annual CCBHC quality measures reported per certification criteria.', citation: 'CCBHC Certification Criteria 5.b', deliverable: 'CCBHC Quality Measures Annual Submission', type: 'Data submission', dataSources: 'M2, M3, EHR quality extract', due: '2027-03-15', freq: 'Annual', owner: 'u6', status: 'Draft' });
    // G2 988
    add({ id: 'R6', grantId: 'G2', condition: 'Monthly 988 performance metrics submitted by the 10th of the following month.', citation: 'HHSC Contract Attachment A, Sec. 3.2', deliverable: '988 Monthly Performance Report - November', type: 'Performance report', dataSources: 'M5-M8, telephony KPI file', due: '2026-12-10', freq: 'Monthly', owner: 'u6', status: 'Internal review' });
    add({ id: 'R7', grantId: 'G2', condition: 'Monthly 988 performance metrics submitted by the 10th of the following month.', citation: 'HHSC Contract Attachment A, Sec. 3.2', deliverable: '988 Monthly Performance Report - October', type: 'Performance report', dataSources: 'M5-M8', due: '2026-11-10', freq: 'Monthly', owner: 'u6', status: 'Submitted', submitted: '2026-11-07', submittedBy: 'u4' });
    add({ id: 'R8', grantId: 'G2', condition: 'Semi-annual narrative on mobile crisis diversion outcomes.', citation: 'HHSC Contract Attachment A, Sec. 3.5', deliverable: 'Mobile Crisis Semi-Annual Narrative (Jul-Dec)', type: 'Performance report', dataSources: 'M6, M7, episode form', due: '2027-01-31', freq: 'Semi-annual', owner: 'u6', status: 'Draft' });
    // G3 MHJII
    add({ id: 'R9', grantId: 'G3', condition: 'Quarterly outcome report including recidivism cohort analysis.', citation: 'HHSC MHGJII Contract Sec. 5.1; Tex. Gov. Code 531.0993', deliverable: 'MHJII Quarterly Outcome Report (FY27 Q1)', type: 'Performance report', dataSources: 'M9-M11, booking match', due: '2026-12-31', freq: 'Quarterly', owner: 'u2', status: 'Draft' });
    add({ id: 'R10', grantId: 'G3', condition: 'Matching funds documentation submitted with each quarterly report.', citation: 'HHSC MHGJII Contract Sec. 7 (local match)', deliverable: 'Local Match Certification (FY27 Q1)', type: 'Financial report', dataSources: 'Center finance (Center certifies; not prepared by vendor)', due: '2026-12-31', freq: 'Quarterly', owner: 'u4', status: 'Draft' });
    // G4 TTOR
    add({ id: 'R11', grantId: 'G4', condition: 'Monthly service data report due the 1st business day of the following month.', citation: 'HHSC TTOR Subaward Exhibit B', deliverable: 'TTOR Monthly Data Report - November', type: 'Data submission', dataSources: 'M12-M14', due: '2026-12-01', freq: 'Monthly', owner: 'u1', status: 'Draft' });
    add({ id: 'R12', grantId: 'G4', condition: 'Monthly service data report due the 1st business day of the following month.', citation: 'HHSC TTOR Subaward Exhibit B', deliverable: 'TTOR Monthly Data Report - October', type: 'Data submission', dataSources: 'M12-M14', due: '2026-11-02', freq: 'Monthly', owner: 'u1', status: 'Submitted', submitted: '2026-11-05', submittedBy: 'u4' });
    add({ id: 'R13', grantId: 'G4', condition: 'GPRA intake interviews completed for at least 80% of MOUD participants.', citation: 'SOR NoA Term (passed through), Exhibit C', deliverable: 'GPRA Intake Completion Attestation (Q1)', type: 'Compliance attestation', dataSources: 'GPRA tracker', due: '2027-01-15', freq: 'Quarterly', owner: 'u6', status: 'Draft' });
    // G5 ECI
    add({ id: 'R14', grantId: 'G5', condition: 'Monthly child-level data certified in the state ECI data system by the 3rd business day.', citation: 'HHSC ECI Contract Sec. 4.3; 34 CFR 303.720', deliverable: 'ECI Monthly Data Certification - November', type: 'Data submission', dataSources: 'IFSP timeline form, M15-M18', due: '2026-12-03', freq: 'Monthly', owner: 'u7', status: 'Internal review' });
    add({ id: 'R15', grantId: 'G5', condition: 'Correction of any noncompliance within one year of identification (Part C).', citation: '34 CFR 303.700; OSEP Memo 09-02', deliverable: 'Indicator 7 Noncompliance Correction Evidence', type: 'Compliance attestation', dataSources: 'IFSP timeline form, CA-3', due: '2027-02-28', freq: 'One-time', owner: 'u2', status: 'Draft' });
    add({ id: 'R16', grantId: 'G5', condition: 'Monthly child-level data certified in the state ECI data system by the 3rd business day.', citation: 'HHSC ECI Contract Sec. 4.3', deliverable: 'ECI Monthly Data Certification - October', type: 'Data submission', dataSources: 'IFSP timeline form', due: '2026-11-04', freq: 'Monthly', owner: 'u7', status: 'Submitted', submitted: '2026-11-04', submittedBy: 'u10' });
    // G6 IDD
    add({ id: 'R17', grantId: 'G6', condition: 'Quarterly crisis services report including respite utilization.', citation: 'HHSC IDD Crisis Contract Sec. 6', deliverable: 'IDD Crisis Quarterly Report (FY27 Q1)', type: 'Performance report', dataSources: 'M19-M21', due: '2026-12-20', freq: 'Quarterly', owner: 'u6', status: 'Draft' });
    // G7 Workforce
    add({ id: 'R18', grantId: 'G7', condition: 'Final performance and expenditure reports due within 120 days of period end.', citation: '2 CFR 200.344(b); HHSC Contract Sec. 9', deliverable: 'Final Performance Report & Closeout Package', type: 'Closeout', dataSources: 'M22, M23, milestones, inventory', due: '2027-04-30', freq: 'One-time', owner: 'u2', status: 'Draft' });
    add({ id: 'R19', grantId: 'G7', condition: 'Quarterly ARPA expenditure and performance report.', citation: 'HHSC Contract Sec. 8; 31 CFR 35.4', deliverable: 'ARPA Quarterly Performance Report (Jul-Sep)', type: 'Performance report', dataSources: 'M22, M23', due: '2026-10-31', freq: 'Quarterly', owner: 'u2', status: 'Submitted', submitted: '2026-10-29', submittedBy: 'u4' });
    add({ id: 'R20', grantId: 'G1', condition: 'Single audit and subrecipient monitoring records retained 3 years from final FFR.', citation: '2 CFR 200.334; Tex. Gov. Code 441', deliverable: 'Records retention schedule confirmation', type: 'Records', dataSources: 'Document repository', due: '2027-01-08', freq: 'Annual', owner: 'u4', status: 'Draft' });

    // Seed workflow history so the trail looks real.
    const hist = {
      R1: [['Draft', 'u6', '2026-10-15T10:02:00'], ['Internal review', 'u6', '2026-10-27T15:40:00'], ['Center approval', 'u2', '2026-11-03T09:12:00'], ['Submitted', 'u4', '2026-11-06T11:30:00']],
      R2: [['Draft', 'u2', '2026-11-18T09:00:00'], ['Internal review', 'u2', '2026-11-25T14:20:00'], ['Center approval', 'u2', '2026-12-02T16:05:00']],
      R6: [['Draft', 'u6', '2026-12-02T08:45:00'], ['Internal review', 'u6', '2026-12-04T13:10:00']],
      R7: [['Draft', 'u6', '2026-11-02T09:00:00'], ['Internal review', 'u6', '2026-11-04T10:00:00'], ['Center approval', 'u2', '2026-11-05T15:00:00'], ['Submitted', 'u4', '2026-11-07T10:22:00']],
      R12: [['Draft', 'u1', '2026-11-01T09:00:00'], ['Internal review', 'u1', '2026-11-03T12:00:00'], ['Center approval', 'u6', '2026-11-04T16:00:00'], ['Submitted', 'u4', '2026-11-05T09:30:00']],
      R14: [['Draft', 'u7', '2026-12-01T09:20:00'], ['Internal review', 'u7', '2026-12-02T17:05:00']],
      R16: [['Draft', 'u7', '2026-11-01T09:00:00'], ['Internal review', 'u7', '2026-11-02T11:00:00'], ['Center approval', 'u2', '2026-11-03T15:00:00'], ['Submitted', 'u10', '2026-11-04T10:00:00']],
      R19: [['Draft', 'u2', '2026-10-12T09:00:00'], ['Internal review', 'u2', '2026-10-20T09:00:00'], ['Center approval', 'u2', '2026-10-27T09:00:00'], ['Submitted', 'u4', '2026-10-29T14:00:00']]
    };
    R.forEach((r) => {
      const h = hist[r.id] || [['Draft', r.owner, '2026-11-20T09:00:00']];
      r.history = h.map(([status, by, ts]) => ({ status, by, ts, note: status === 'Submitted' ? 'Official submission authorized in writing by Center Approver.' : '' }));
    });
    return R;
  }

  function correctiveActions() {
    return [
      { id: 'CA-1', grantId: 'G1', measureId: 'M3', issue: '7-day post-discharge follow-up below 75% target for 6+ consecutive months.', action: 'Embed a hospital liaison at the two highest-volume inpatient units; daily discharge list reconciliation; reserve two same-week follow-up slots per clinic.', owner: 'u2', opened: '2026-06-10', due: '2026-12-31', status: 'In progress', followUp: '2026-12-15' },
      { id: 'CA-2', grantId: 'G2', measureId: 'M7', issue: 'Community resolution rate below 70% target; ED transports concentrated overnight.', action: 'Add overnight clinician tele-consult for law enforcement; revise transport decision protocol.', owner: 'u6', opened: '2026-08-04', due: '2027-01-31', status: 'In progress', followUp: '2026-12-20' },
      { id: 'CA-3', grantId: 'G5', measureId: 'M16', issue: 'Indicator 7 (45-day timeline) below 100%; 6 late IFSPs without documented family delay in FY26.', action: 'Weekly timeline report to supervisors; delay-reason field made mandatory when >45 days; retraining for service coordinators.', owner: 'u2', opened: '2026-03-15', due: '2026-12-15', status: 'Pending verification', followUp: '2026-12-10' },
      { id: 'CA-4', grantId: 'G4', measureId: 'M13', issue: 'MOUD initiations trailing target by ~20%.', action: 'Launch ED bridge-clinic referral pathway; add peer warm hand-off from naloxone outreach.', owner: 'u6', opened: '2026-09-01', due: '2027-02-28', status: 'Open', followUp: '2026-12-31' },
      { id: 'CA-5', grantId: 'G1', measureId: null, issue: 'Duplicate encounter records detected in monthly data quality review (Oct).', action: 'Enable duplicate-key validation (client + date + service type) at entry; monthly duplicate sweep.', owner: 'u5', opened: '2026-11-03', due: '2026-11-30', status: 'Closed', closed: '2026-11-21', followUp: null },
      { id: 'CA-6', grantId: 'G3', measureId: 'M11', issue: 'Re-arrest rate above 15% ceiling.', action: 'Add 72-hour post-release outreach and housing navigation for high-risk participants.', owner: 'u2', opened: '2025-11-12', due: '2026-05-31', status: 'Closed', closed: '2026-06-02', followUp: null },
      { id: 'CA-7', grantId: 'G7', measureId: null, issue: 'EHR interface milestone late (vendor dependency).', action: 'Escalate to EHR vendor; interim nightly CSV extract approved by Center IT security.', owner: 'u5', opened: '2026-11-05', due: '2026-12-20', status: 'Open', followUp: '2026-12-12' }
    ];
  }

  // Variance explanations seeded for older months; recent ones left blank ("explanation required").
  function varianceExplanations(measures) {
    const ex = {};
    const canned = [
      'Staff vacancy (1.5 FTE) during the month; recruitment completed and new staff onboarded.',
      'Seasonal dip - holiday clinic closures reduced available appointment slots.',
      'Data lag from partner hospital discharge feed; figures will be restated next cycle.',
      'Telephony vendor outage on two days; rollover to national backup increased.',
      'Change in eligibility screening protocol temporarily reduced enrollments.'
    ];
    let k = 0;
    measures.forEach((m) => {
      Object.keys(m.data).forEach((ym) => {
        if (ym >= '2026-09') return;
        const a = m.data[ym], t = m.targets[ym];
        if (a === null) return;
        const fav = m.direction === 'up' ? (a - t) / t : (t - a) / t;
        if (fav < -0.1) {
          ex[m.id + '|' + ym] = { text: canned[k++ % canned.length], by: 'u2', ts: ym + '-20T10:00:00' };
        }
      });
    });
    return ex;
  }

  function forms() {
    return [
      {
        id: 'F1', grantId: 'G1', name: 'CCBHC Client Service Encounter', version: 4, status: 'Published', updated: '2026-11-21',
        description: 'One record per billable CCBHC encounter. Feeds measures M1-M2.',
        duplicateKey: ['client_id', 'service_date', 'service_type'],
        timelinessDays: 5,
        fields: [
          { key: 'client_id', label: 'Client ID', type: 'text', required: true, pattern: '^C-\\d{5}$', help: 'Synthetic format C-12345' },
          { key: 'service_date', label: 'Service date', type: 'date', required: true, notFuture: true },
          { key: 'service_type', label: 'Service type', type: 'select', required: true, options: ['Intake assessment', 'Psychiatric evaluation', 'Individual therapy', 'Crisis intervention', 'Care coordination', 'Peer support'] },
          { key: 'age_group', label: 'Age group', type: 'select', required: true, options: ['Child (0-17)', 'Adult (18-64)', 'Older adult (65+)'] },
          { key: 'duration_min', label: 'Duration (minutes)', type: 'number', required: true, min: 5, max: 480 },
          { key: 'suicide_screen_done', label: 'Suicide risk screen completed (C-SSRS)', type: 'select', required: true, options: ['Yes', 'No'] },
          { key: 'cssrs_risk', label: 'C-SSRS risk level', type: 'select', required: true, options: ['Low', 'Moderate', 'High'], showIf: { field: 'suicide_screen_done', equals: 'Yes' } },
          { key: 'phq9', label: 'PHQ-9 score', type: 'number', required: false, min: 0, max: 27 },
          { key: 'discharge_date', label: 'Inpatient discharge date (if follow-up visit)', type: 'date', required: false },
          { key: 'payer', label: 'Payer', type: 'select', required: true, options: ['Medicaid', 'Medicare', 'Commercial', 'Uninsured', 'Other'] }
        ],
        rules: [
          { id: 'X1', type: 'dateBefore', a: 'discharge_date', b: 'service_date', msg: 'Discharge date must be on or before the follow-up service date.' },
          { id: 'X2', type: 'requireIf', field: 'phq9', when: 'service_type', equals: 'Intake assessment', msg: 'PHQ-9 is required for intake assessments.' }
        ]
      },
      {
        id: 'F2', grantId: 'G2', name: 'Mobile Crisis Outreach Episode', version: 2, status: 'Published', updated: '2026-07-08',
        description: 'One record per mobile crisis dispatch. Feeds measures M6-M7.',
        duplicateKey: ['episode_id'],
        timelinessDays: 3,
        fields: [
          { key: 'episode_id', label: 'Episode ID', type: 'text', required: true, pattern: '^MC-\\d{6}$', help: 'Format MC-123456' },
          { key: 'client_id', label: 'Client ID', type: 'text', required: false, pattern: '^C-\\d{5}$' },
          { key: 'service_date', label: 'Dispatch date', type: 'date', required: true, notFuture: true },
          { key: 'referral_source', label: 'Referral source', type: 'select', required: true, options: ['988 Lifeline', 'Law enforcement', 'Family/self', 'School', 'Hospital/ED', 'Other'] },
          { key: 'response_min', label: 'Response time (minutes)', type: 'number', required: true, min: 1, max: 360 },
          { key: 'disposition', label: 'Disposition', type: 'select', required: true, options: ['Resolved in community', 'Referred to outpatient', 'ED transport', 'Inpatient admission', 'Law enforcement custody'] },
          { key: 'le_present', label: 'Law enforcement on scene', type: 'checkbox', required: false }
        ],
        rules: []
      },
      {
        id: 'F3', grantId: 'G5', name: 'ECI Referral & IFSP Timeline', version: 3, status: 'Published', updated: '2026-03-20',
        description: 'Tracks the federal 45-day referral-to-IFSP timeline. Feeds measures M15-M16.',
        duplicateKey: ['child_id', 'referral_date'],
        timelinessDays: 5, timelinessField: 'ifsp_date',
        fields: [
          { key: 'child_id', label: 'Child ID', type: 'text', required: true, pattern: '^E-\\d{5}$', help: 'Format E-12345' },
          { key: 'service_date', label: 'Referral date (intake log)', type: 'date', required: true, notFuture: true },
          { key: 'referral_date', label: 'Referral date (state system)', type: 'date', required: true, notFuture: true },
          { key: 'eval_date', label: 'Evaluation date', type: 'date', required: true },
          { key: 'ifsp_date', label: 'Initial IFSP date', type: 'date', required: true },
          { key: 'family_delay', label: 'Documented family-requested delay', type: 'select', required: true, options: ['No', 'Yes'] },
          { key: 'delay_reason', label: 'Delay reason', type: 'textarea', required: false }
        ],
        rules: [
          { id: 'X3', type: 'dateOrder', a: 'referral_date', b: 'eval_date', msg: 'Evaluation date cannot precede referral date.' },
          { id: 'X4', type: 'dateOrder', a: 'eval_date', b: 'ifsp_date', msg: 'IFSP date cannot precede evaluation date.' },
          { id: 'X5', type: 'maxDaysRequire', a: 'referral_date', b: 'ifsp_date', days: 45, require: 'delay_reason', msg: 'IFSP held more than 45 days after referral - delay reason is required.' },
          { id: 'X6', type: 'equalFields', a: 'service_date', b: 'referral_date', msg: 'Referral date does not match the state-system referral date (consistency check).' }
        ]
      },
      {
        id: 'F4', grantId: 'G3', name: 'Justice-Involved Participant Enrollment', version: 1, status: 'Published', updated: '2025-02-02',
        description: 'Enrollment record for MHJII participants. Feeds measures M9-M10.',
        duplicateKey: ['client_id'],
        timelinessDays: 7,
        fields: [
          { key: 'client_id', label: 'Client ID', type: 'text', required: true, pattern: '^C-\\d{5}$' },
          { key: 'service_date', label: 'Enrollment date', type: 'date', required: true, notFuture: true },
          { key: 'release_date', label: 'Jail release date', type: 'date', required: true },
          { key: 'diagnosis_group', label: 'Primary diagnosis group', type: 'select', required: true, options: ['Schizophrenia spectrum', 'Bipolar disorder', 'Major depression', 'Co-occurring SUD', 'Other SMI'] },
          { key: 'first_tx_date', label: 'First treatment encounter', type: 'date', required: false },
          { key: 'housing', label: 'Housing status at enrollment', type: 'select', required: true, options: ['Stable', 'Unstable', 'Homeless', 'Unknown'] }
        ],
        rules: [
          { id: 'X7', type: 'dateOrder', a: 'release_date', b: 'first_tx_date', msg: 'First treatment encounter cannot precede jail release.' },
          { id: 'X8', type: 'maxDaysWarn', a: 'release_date', b: 'service_date', days: 90, msg: 'Enrollment more than 90 days after release - confirm eligibility.' }
        ]
      }
    ];
  }

  function records(rand) {
    const out = [];
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const pad5 = (n) => String(n).padStart(5, '0');
    const enteredBy = { F1: ['u1'], F2: ['u1', 'u6'], F3: ['u7'], F4: ['u9'] };
    const mkTs = (date, lag) => U.addDays(date, lag) + 'T' + String(8 + Math.floor(rand() * 9)).padStart(2, '0') + ':' + String(Math.floor(rand() * 60)).padStart(2, '0') + ':00';
    const lagFn = () => (rand() < 0.94 ? Math.floor(rand() * 4) : 8 + Math.floor(rand() * 9));
    let n = 0;
    const push = (formId, grantId, date, values) => {
      const lag = lagFn();
      const createdAt = mkTs(date, lag);
      if (createdAt.slice(0, 10) > GT.DEMO_TODAY) return;
      n++;
      out.push({ id: 'REC-' + String(10000 + n), formId, grantId, values, createdBy: pick(enteredBy[formId]), createdAt, updatedAt: createdAt, voided: false, corrections: [], ack: null });
    };
    const dateIn = (from, days) => U.addDays(from, Math.floor(rand() * days));

    // F1 CCBHC encounters Sep-Nov 2026 (recent operational window)
    const types = ['Intake assessment', 'Psychiatric evaluation', 'Individual therapy', 'Crisis intervention', 'Care coordination', 'Peer support'];
    for (let i = 0; i < 150; i++) {
      const d = dateIn('2026-09-01', 95);
      if (d > '2026-12-04') continue;
      const st = pick(types);
      const screened = rand() < 0.9 ? 'Yes' : 'No';
      const v = {
        client_id: 'C-' + pad5(20000 + Math.floor(rand() * 900)),
        service_date: d, service_type: st,
        age_group: rand() < 0.22 ? 'Child (0-17)' : rand() < 0.9 ? 'Adult (18-64)' : 'Older adult (65+)',
        duration_min: 15 + Math.floor(rand() * 9) * 10,
        suicide_screen_done: screened,
        cssrs_risk: screened === 'Yes' ? (rand() < 0.75 ? 'Low' : rand() < 0.8 ? 'Moderate' : 'High') : '',
        phq9: st === 'Intake assessment' || rand() < 0.4 ? Math.floor(rand() * 24) : '',
        discharge_date: rand() < 0.08 ? U.addDays(d, -1 - Math.floor(rand() * 6)) : '',
        payer: pick(['Medicaid', 'Medicaid', 'Medicaid', 'Uninsured', 'Uninsured', 'Commercial', 'Medicare'])
      };
      push('F1', 'G1', d, v);
    }
    // F2 crisis episodes
    for (let i = 0; i < 80; i++) {
      const d = dateIn('2026-09-01', 95);
      if (d > '2026-12-04') continue;
      const disp = rand() < 0.66 ? (rand() < 0.6 ? 'Resolved in community' : 'Referred to outpatient') : pick(['ED transport', 'Inpatient admission', 'Law enforcement custody', 'ED transport']);
      push('F2', 'G2', d, {
        episode_id: 'MC-' + String(260000 + i * 7 + Math.floor(rand() * 6)),
        client_id: rand() < 0.8 ? 'C-' + pad5(20000 + Math.floor(rand() * 900)) : '',
        service_date: d,
        referral_source: pick(['988 Lifeline', '988 Lifeline', 'Law enforcement', 'Family/self', 'School', 'Hospital/ED']),
        response_min: 25 + Math.floor(rand() * 60),
        disposition: disp,
        le_present: rand() < 0.3
      });
    }
    // F3 ECI timelines
    for (let i = 0; i < 70; i++) {
      const ref = dateIn('2026-07-15', 100);
      const ev = U.addDays(ref, 8 + Math.floor(rand() * 20));
      let ifsp = U.addDays(ev, 3 + Math.floor(rand() * 14));
      if (ifsp > '2026-12-04') continue;
      const late = U.daysBetween(ref, ifsp) > 45;
      push('F3', 'G5', ifsp, {
        child_id: 'E-' + pad5(30000 + Math.floor(rand() * 600)),
        service_date: ref, referral_date: ref, eval_date: ev, ifsp_date: ifsp,
        family_delay: late && rand() < 0.5 ? 'Yes' : 'No',
        delay_reason: late && rand() < 0.5 ? 'Family requested reschedule (illness).' : ''
      });
    }
    // F4 MHJII enrollments
    for (let i = 0; i < 42; i++) {
      const rel = dateIn('2026-07-01', 140);
      const en = U.addDays(rel, 2 + Math.floor(rand() * 20));
      if (en > '2026-12-04') continue;
      push('F4', 'G3', en, {
        client_id: 'C-' + pad5(40000 + i * 3 + Math.floor(rand() * 3)),
        service_date: en, release_date: rel,
        diagnosis_group: pick(['Schizophrenia spectrum', 'Bipolar disorder', 'Major depression', 'Co-occurring SUD', 'Co-occurring SUD', 'Other SMI']),
        first_tx_date: rand() < 0.85 ? U.addDays(rel, 3 + Math.floor(rand() * 25)) : '',
        housing: pick(['Stable', 'Unstable', 'Homeless', 'Stable', 'Unknown'])
      });
    }

    // ---- Inject known data quality problems (so quality features have something to show) ----
    const f1 = out.filter((r) => r.formId === 'F1');
    // duplicates: same client + date + service type
    [3, 17, 41].forEach((idx, j) => {
      const src = f1[idx];
      n++;
      out.push(Object.assign({}, src, { id: 'REC-' + String(10000 + n), values: Object.assign({}, src.values), createdAt: U.addDays(src.createdAt.slice(0, 10), 1) + 'T14:0' + j + ':00', createdBy: 'u1', corrections: [] }));
    });
    f1[8].values.phq9 = 31; // out of range
    f1[12].values.duration_min = 2; // below min
    f1[22].values.client_id = 'C-2041'; // pattern
    f1[29].values.payer = ''; // missing required
    f1[33].values.suicide_screen_done = 'Yes'; f1[33].values.cssrs_risk = ''; // conditional required
    f1[37].values.discharge_date = U.addDays(f1[37].values.service_date, 3); // date logic
    f1[44].values.service_type = 'Intake assessment'; f1[44].values.phq9 = ''; // cross-field
    f1[52].values.service_date = '2026-12-19'; // future date
    const f3 = out.filter((r) => r.formId === 'F3');
    f3[5].values.ifsp_date = U.addDays(f3[5].values.referral_date, 52); f3[5].values.delay_reason = ''; f3[5].values.family_delay = 'No';
    f3[9].values.eval_date = U.addDays(f3[9].values.referral_date, -2);
    f3[14].values.service_date = U.addDays(f3[14].values.referral_date, 1);
    const f4 = out.filter((r) => r.formId === 'F4');
    f4[4].values.first_tx_date = U.addDays(f4[4].values.release_date, -3);
    f4[10].values.housing = '';
    const f2 = out.filter((r) => r.formId === 'F2');
    f2[6].values.response_min = 540;
    n++;
    out.push(Object.assign({}, f2[11], { id: 'REC-' + String(10000 + n), values: Object.assign({}, f2[11].values), corrections: [] }));

    // A documented historical correction
    const c = f1[60];
    c.corrections.push({ ts: U.addDays(c.createdAt.slice(0, 10), 2) + 'T09:14:00', by: 'u2', field: 'duration_min', old: 600, new: c.values.duration_min, reason: 'Keying error - source progress note documents ' + c.values.duration_min + ' minutes.' });
    const c2 = f3[20];
    c2.corrections.push({ ts: U.addDays(c2.createdAt.slice(0, 10), 1) + 'T11:02:00', by: 'u7', field: 'ifsp_date', old: U.addDays(c2.values.ifsp_date, 10), new: c2.values.ifsp_date, reason: 'Date transposed; corrected to signed IFSP date.' });

    out.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    return out;
  }

  function auditSeed(reqs) {
    const A = [];
    const add = (ts, user, action, entity, entityId, field, oldV, newV, detail) =>
      A.push({ id: 'A' + (A.length + 1), ts, user, role: (users().find((u) => u.id === user) || {}).role, action, entity, entityId, field: field || '', old: oldV === undefined ? '' : oldV, new: newV === undefined ? '' : newV, detail: detail || '' });
    add('2026-09-02T08:01:00', 'u5', 'Configure', 'Reporting period', 'FY2027', 'status', '', 'Open', 'FY2027 (Sep 2026 - Aug 2027) opened for data entry');
    add('2026-09-02T08:05:00', 'u5', 'Configure', 'Reporting period', 'FY2026', 'status', 'Open', 'Locked', 'FY2026 locked after annual reconciliation');
    add('2026-07-08T13:20:00', 'u2', 'Publish', 'Form', 'F2', 'version', '1', '2', 'Added "Law enforcement on scene" field');
    add('2026-11-21T10:44:00', 'u5', 'Publish', 'Form', 'F1', 'version', '3', '4', 'Duplicate key validation enabled (CA-5)');
    add('2026-11-21T10:45:00', 'u5', 'Update', 'Corrective action', 'CA-5', 'status', 'In progress', 'Closed', '');
    add('2026-11-12T09:30:00', 'u2', 'Update', 'Measure', 'M3', 'target', '70', '75', 'Target revised per BP3 continuation application');
    add('2026-12-01T16:20:00', 'u6', 'Explain variance', 'Measure', 'M7', '2026-08', '', 'Overnight ED transports...', '');
    add('2026-12-03T09:02:00', 'u4', 'Sign in', 'Session', 'u4', '', '', '', 'MFA verified (authenticator app)');
    add('2026-12-04T11:55:00', 'u6', 'Import', 'Records', 'F2', '', '', '27 rows', 'CSV import: 27 accepted, 1 rejected (duplicate episode_id)');
    add('2026-12-05T07:15:00', 'u5', 'Sign in', 'Session', 'u5', '', '', '', 'MFA verified (authenticator app)');
    add('2026-12-05T08:03:00', 'u2', 'Sign in', 'Session', 'u2', '', '', '', 'MFA verified (authenticator app)');
    add('2026-11-30T14:00:00', 'u5', 'Export', 'Data dictionary', 'G1', '', '', 'CSV', '');
    add('2026-11-28T10:00:00', 'u5', 'Update', 'User', 'u11', 'active', 'true', 'false', 'Deactivated - separated from Center (HR notice)');
    reqs.forEach((r) => {
      let prev = '';
      r.history.forEach((h) => {
        add(h.ts, h.by, h.status === 'Submitted' ? 'Authorize submission' : h.status === 'Draft' ? 'Create' : 'Workflow', 'Deliverable', r.id, 'status', prev, h.status, r.deliverable);
        prev = h.status;
      });
    });
    A.sort((a, b) => (a.ts < b.ts ? 1 : -1));
    return A;
  }

  function settings() {
    return {
      varianceThreshold: 10,
      periods: [
        { id: 'FY2025', label: 'FY2025', start: '2024-09-01', end: '2025-08-31', status: 'Locked', note: 'Data available from Jan 2025 (migration start)' },
        { id: 'FY2026', label: 'FY2026', start: '2025-09-01', end: '2026-08-31', status: 'Locked', note: 'Locked 2026-09-02 after annual reconciliation' },
        { id: 'FY2027', label: 'FY2027', start: '2026-09-01', end: '2027-08-31', status: 'Open', note: 'Current period' }
      ],
      reportingDueDay: 10,
      security: {
        mfaRequired: true, mfaMethods: 'Authenticator app (TOTP), FIDO2 security key', sso: 'SAML 2.0 / OIDC (Entra ID or Okta) - proposed',
        sessionTimeout: 30, passwordPolicy: 'Delegated to Center identity provider', ipAllow: 'Center network + VPN (configurable)',
        encryptionRest: 'AES-256 (database, file storage and backups) - proposed production', encryptionTransit: 'TLS 1.2+ (HSTS) - proposed production',
        backups: 'Nightly full + point-in-time recovery; 35-day retention - proposed production', rpo: '24 hours', rto: '8 hours',
        retention: '7 years after final grant closeout or longer if required by award/Texas records schedule', lastRestoreTest: '2026-11-15 (simulated)',
        auditRetention: 'Audit log immutable; retained for life of contract + 7 years', part2: '42 CFR Part 2 records flagged and segmented; redisclosure notice on exports'
      },
      integrations: [
        { id: 'I1', name: 'EHR encounter extract', method: 'SFTP (CSV, nightly 02:00)', direction: 'Inbound', endpoint: 'sftp://transfer.center.example/granttrack/inbound/', status: 'Configured - pending Center security review', mapping: 'F1' },
        { id: 'I2', name: 'Telephony KPI file (988)', method: 'CSV upload (monthly)', direction: 'Inbound', endpoint: 'Manual import screen', status: 'Active (manual)', mapping: 'M5, M8' },
        { id: 'I3', name: 'State ECI data system', method: 'CSV export (state template)', direction: 'Outbound', endpoint: 'Download -> state portal (Center submits)', status: 'Active', mapping: 'F3' },
        { id: 'I4', name: 'Reporting / BI tools', method: 'REST API (read-only, OAuth 2.0 client credentials)', direction: 'Outbound', endpoint: 'https://api.granttrack.example/v1/', status: 'Available - not enabled', mapping: 'All measures' },
        { id: 'I5', name: 'Center general ledger', method: 'CSV (monthly) - reference only', direction: 'Inbound', endpoint: 'sftp://transfer.center.example/granttrack/finance/', status: 'Not configured', mapping: '—' }
      ],
      mapping: [
        { source: 'PAT_MRN_SYNTH', target: 'client_id', transform: 'Prefix "C-" + 5-digit synthetic ID', form: 'F1' },
        { source: 'ENC_DATE', target: 'service_date', transform: 'MM/DD/YYYY -> ISO 8601', form: 'F1' },
        { source: 'PROC_GROUP', target: 'service_type', transform: 'Lookup table (CPT group -> service type)', form: 'F1' },
        { source: 'ENC_MINUTES', target: 'duration_min', transform: 'Integer', form: 'F1' },
        { source: 'CSSRS_DONE_FLG', target: 'suicide_screen_done', transform: 'Y/N -> Yes/No', form: 'F1' },
        { source: 'CSSRS_LEVEL', target: 'cssrs_risk', transform: 'Code -> Low/Moderate/High', form: 'F1' },
        { source: 'PHQ9_TOTAL', target: 'phq9', transform: 'Integer 0-27', form: 'F1' },
        { source: 'FIN_CLASS', target: 'payer', transform: 'Lookup table (financial class -> payer)', form: 'F1' }
      ],
      schedules: [
        { id: 'S1', report: 'Monthly status report', grant: 'all', freq: 'Monthly - 5th business day', recipients: 'Executive Team; Grants Office', format: 'PDF', next: '2027-01-08', active: true },
        { id: 'S2', report: 'Data quality report', grant: 'all', freq: 'Monthly - 3rd business day', recipients: 'Grant Managers', format: 'Excel', next: '2027-01-06', active: true },
        { id: 'S3', report: 'Quarterly grant performance report', grant: 'G1', freq: 'Quarterly - 10 days after quarter end', recipients: 'CCBHC Program Director; Grants Office', format: 'PDF', next: '2026-12-10', active: true },
        { id: 'S4', report: 'Deadline alert digest', grant: 'all', freq: 'Weekly - Monday 07:00', recipients: 'Deliverable owners', format: 'Email', next: '2026-12-07', active: true }
      ]
    };
  }

  function evaluation() {
    return {
      G1: {
        logic: {
          inputs: ['SAMHSA CCBHC expansion funding ($1.0M/yr)', '3 outpatient clinics + mobile team', 'Designated Collaborating Organizations (MAT, primary care)', 'EHR + GrantTrack data platform', 'Peer specialists and care coordinators'],
          activities: ['Same-day / next-day access scheduling', 'Universal suicide risk screening (C-SSRS) and safety planning', 'Hospital liaison and post-discharge follow-up', 'Integrated primary care screening', 'Care coordination with justice, schools and housing partners'],
          outputs: ['Unique clients served (M1)', 'Encounters with completed screening (M2)', 'Post-discharge follow-up visits (M3)', 'Days to first appointment tracked (M4)'],
          shortTerm: ['Faster access to care', 'Increased identification of suicide risk', 'Improved continuity after hospitalization'],
          longTerm: ['Reduced psychiatric readmissions and ED use', 'Reduced suicide attempts and deaths in service area', 'Sustainable CCBHC model under Medicaid PPS']
        },
        plan: [
          { q: 'Is the CCBHC reaching more people in the service area than before expansion?', indicator: 'M1 Unique clients served vs. baseline; penetration rate per 1,000 residents', source: 'Encounter form, census estimates', method: 'Interrupted time series (24 months pre/post)', timing: 'Quarterly; annual summary' },
          { q: 'Is suicide risk screening implemented with fidelity?', indicator: 'M2 screening rate; % positive screens with same-day safety plan', source: 'Encounter form, EHR safety-plan flag', method: 'Fidelity monitoring; chart audit of 10% random sample', timing: 'Monthly' },
          { q: 'Does the hospital liaison model improve post-discharge follow-up?', indicator: 'M3 7-day follow-up; 30-day readmission rate', source: 'Discharge feed, encounters', method: 'Pre/post comparison with comparison units (difference-in-differences)', timing: 'Semi-annual' },
          { q: 'What barriers limit same-day access?', indicator: 'Staff and client-reported barriers; no-show rate', source: 'Staff interviews (n=12), client survey', method: 'Qualitative thematic analysis; descriptive statistics', timing: 'Year 2 implementation assessment' }
        ],
        irb: 'Program evaluation for quality improvement; human-subjects determination: not research (documented 2025-02-14). Client survey uses voluntary consent script; no identifiable data leaves the Center.'
      },
      G3: {
        logic: {
          inputs: ['HHSC MHGJII funding + county local match', 'Jail in-reach liaison', 'Forensic ACT-style team', 'Booking-match data use agreement with county'],
          activities: ['In-jail screening and engagement before release', 'Warm hand-off to treatment within 7 days', 'Housing navigation and benefits enrollment', 'Medication continuity at release'],
          outputs: ['Participants enrolled (M9)', 'Treatment engagement within 30 days (M10)', 'Housing referrals completed'],
          shortTerm: ['Continuity of care at release', 'Increased treatment engagement', 'Improved housing stability'],
          longTerm: ['Reduced re-arrest and jail days (M11)', 'Reduced crisis episodes', 'County cost avoidance']
        },
        plan: [
          { q: 'Do enrolled participants engage in treatment after release?', indicator: 'M10 engagement within 30 days', source: 'Enrollment form + encounters', method: 'Cohort tracking; Kaplan-Meier time-to-first-encounter', timing: 'Quarterly' },
          { q: 'Does the program reduce recidivism?', indicator: 'M11 re-arrest at 6 and 12 months; jail bed-days', source: 'County booking match (DUA)', method: 'Matched comparison (propensity score) with eligible non-enrolled releasees', timing: 'Annual outcome evaluation' },
          { q: 'Which participant characteristics predict successful engagement?', indicator: 'Engagement by housing status and diagnosis group', source: 'Enrollment form', method: 'Logistic regression; subgroup analysis', timing: 'Annual' }
        ],
        irb: 'Booking-match linkage governed by data use agreement; de-identified analytic file only. Human-subjects determination pending Center review (submitted 2026-11-18).'
      },
      G5: {
        logic: {
          inputs: ['IDEA Part C federal + state ECI funding', 'Service coordinators, therapists, evaluators', 'State ECI data system', 'Family partners'],
          activities: ['Child Find and referral intake', 'Multidisciplinary evaluation', 'IFSP development within 45 days', 'Services in natural environments', 'Transition planning at age 2y9m'],
          outputs: ['Active IFSPs (M15)', 'Timely IFSPs (M16)', 'Timely service starts (M17)', 'Timely transition conferences (M18)'],
          shortTerm: ['Families know their rights and can help their child develop', 'Children improve social-emotional skills'],
          longTerm: ['Children enter school ready to learn', 'Reduced need for special education services']
        },
        plan: [
          { q: 'Is the program meeting federal timeliness compliance indicators?', indicator: 'M16, M17, M18 (Indicators 7, 1, 8C)', source: 'IFSP timeline form, state data system', method: 'Monthly compliance monitoring; root-cause review of every miss', timing: 'Monthly' },
          { q: 'Are child outcomes improving between entry and exit?', indicator: 'Child Outcome Summary (COS) progress categories a-e', source: 'COS ratings at entry/exit', method: 'Descriptive; comparison to state targets', timing: 'Annual' },
          { q: 'How do families experience services?', indicator: 'Family survey (Indicator 4) agreement rates', source: 'Annual family survey', method: 'Survey analysis with response-rate weighting', timing: 'Annual' }
        ],
        irb: 'Federally required program monitoring; not research. FERPA/IDEA confidentiality applies to child records.'
      }
    };
  }

  GT.seed = function () {
    const rand = U.rng(20261205);
    const spec = grantsSpec();
    const measures = buildMeasures(spec, rand);
    const grants = spec.map((g) => {
      const c = Object.assign({}, g);
      delete c.measures;
      c.objectives = g.objectives.map(([id, text]) => ({ id, text }));
      return c;
    });
    const reqs = requirements();
    const recs = records(rand);
    const audit = auditSeed(reqs);
    recs.forEach((r) => r.corrections.forEach((c) => audit.push({ id: 'A' + (audit.length + 1), ts: c.ts, user: c.by, role: c.by === 'u7' ? 'PS' : 'GM', action: 'Correct', entity: 'Record', entityId: r.id, field: c.field, old: c.old, new: c.new, detail: c.reason })));
    audit.sort((a, b) => (a.ts < b.ts ? 1 : -1));
    const corrected = recs.find((r) => r.formId === 'F1' && r.corrections.length);
    return {
      version: 3,
      seededAt: U.nowTs(),
      users: users(),
      grants,
      measures,
      milestones: milestones(),
      requirements: reqs,
      correctiveActions: correctiveActions(),
      varianceExplanations: varianceExplanations(measures),
      forms: forms(),
      records: recs,
      audit,
      settings: settings(),
      evaluation: evaluation(),
      sampling: { lastDrawn: '2026-11-03', size: 10, reconciled: 10, discrepancies: 1, note: 'October sample: 1 of 10 records had a duration keying error (corrected, ' + (corrected ? corrected.id : '') + ').' }
    };
  };

  GT.DATA_RANGE = { from: DATA_FROM, to: DATA_TO };
})();
