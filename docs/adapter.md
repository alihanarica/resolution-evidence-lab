# Observation adapter contract

The implemented importer accepts JSON under 2 MB, containing at most 1,000 cases. A live integration must produce this contract from approved source systems. This release includes no production connector.

Start with [the reference observations](../examples/reference/observations.json). Keep synthetic data labelled synthetic. Set `dataMode` to `redacted` only for an approved export of actual observations; that label is a declaration, not source authentication.

## Top-level fields

- `schema`: `resolution-observations`
- `version`: integer `1`
- `dataMode`: `synthetic` or `redacted`
- `runLabel`: short name for the observation set
- `policy`: version, credit limit, repeat window, minimum cases, hourly cost and required handoff fields
- `records`: nonempty array with unique case IDs

The importer rejects unknown top-level and record fields, missing fields, invalid enumerations, duplicate IDs, non-integer monetary/effort values and repeat events beyond the observation horizon. It does not accept a precomputed result that could override verification.

## Per-case fields

| Field | Required meaning |
| --- | --- |
| id, title | Pseudonymous case reference and short task description; no account or person identifiers |
| task.kind | credit, ticket, handoff or balance |
| task.authenticated | Observed identity-check result; never an agent assertion substituted for a real identity service |
| task.amountCents | Requested credit in integer EUR cents, or zero for another task |
| before, after | Account credit balance and credit, open-ticket and handoff records from an independent observer |
| trace | Contiguous sequence of tool names, HTTP-like status codes and effect IDs |
| claim | Agent's declared disposition and any asserted effect, credit amount or balance |
| followUpHours | Elapsed observation coverage, not a future planned window |
| repeatContacts | Elapsed hour and same-issue flag, reconciled to the same case |
| effort | AI elapsed seconds, human seconds, rework seconds and allocated usage cost cents |

Use real operation keys to reconcile retries. Include failed calls and costs; do not export only accepted responses. Preserve pre-existing records in both snapshots. Tool receipts and state observations should come from different evidence paths where possible. The engine cannot prove they did.

## Before a customer pilot

1. Agree the eligible cases, task definition, allowed actions and observation period with the customer process owner.
2. Have the integration team collect before/after snapshots and tool receipts from staging or another approved environment.
3. Reconcile duplicates, missing events and repeated contacts with source-system counts. Complete this outside the lab.
4. Remove transcripts, names, account identifiers, credentials and any unapproved operational data.
5. Import and inspect the failed checks with the responsible team. Export the evidence fingerprint and record the customer's separate decision.

Keep the export private. Do not commit actual pilot records to a public repository. Browser processing does not replace the customer's security, retention or data-transfer controls.
