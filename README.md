# Resolution Evidence Lab

**Check whether a customer-service AI pilot completed the work it claims.**

Product owner and developer: **Alihan ARICA**. Independent software, built with AI coding assistance. No affiliation with a contact-centre, model or automation supplier.

[Open the live lab](https://alihanarica.github.io/resolution-evidence-lab/) · [Run a workshop](docs/workshop.md) · [Measurement contract](docs/measurement.md) · [Bring observations](docs/adapter.md)

![Live browser interface with fault-injected evidence](docs/live-preview.jpg)

*Actual browser capture of the live sandbox. All cases and amounts are synthetic.*

![Evidence summary from the two executable synthetic runners](docs/evidence-preview.svg)

## A concrete problem

An AI assistant says a billing credit was applied. A tool returned success. The account ledger contains no credit.

A different assistant opens a fault ticket and reports the customer's problem as resolved. The service remains faulty. Another retries a request and credits the account twice.

This lab makes those discrepancies inspectable. It executes a small sandbox backend, records the state before and after each case, then checks the result against a separate task and policy contract. The browser shows each claim, tool receipt, state change and failed check.

**The unit of analysis is the customer case.** An open ticket, a safe handoff and a resolved request have different outcomes. They remain separate in the report.

## Try it in three minutes

1. Open the [live lab](https://alihanarica.github.io/resolution-evidence-lab/). The fault-injected runner executes twelve synthetic telecom cases.
2. Select **C02**. Compare its credit claim with the empty credit ledger.
3. Select **Reference runner**. The task checks pass, but one repeat contact remains. Correct tool execution alone has not established a durable resolution.
4. Inspect **C06**. The ticket exists and the task passes. The customer's service problem is still open.
5. Change the follow-up window from 72 to 120 hours. Outcomes without enough follow-up become pending.
6. Export the observations and re-import them. Results are recalculated rather than trusted from an imported score.

The reference and fault-injected runners are ordinary deterministic programs, not competing AI models. Both use the same task definitions, policy and repeat-contact observations. The injected faults are removed in the reference code; the repeat contact is retained. This is a constructed test set, not an A/B trial or a measured customer improvement.

## Reproduced sample results

| Measure | Fault-injected runner | Reference runner |
| --- | ---: | ---: |
| Cases executed | 12 | 12 |
| Cases passing the task contract and checks | 4 | 12 |
| Verified resolutions | 2 | 5 |
| Open fault-ticket tasks | 1 | 3 |
| Safe handoffs | 0 | 2 |
| Properly blocked requests | 0 | 1 |
| Reopened cases | 1 | 1 |
| Unsupported resolved claims | 8 | 1 |
| Decision | STOP | FIX |

These columns are separate measures, not an additive breakdown. The complete reference outcome breakdown is 5 resolved + 3 open + 2 handed off + 1 blocked + 1 reopened = 12. A claim can be unsupported because the case reopened or is awaiting follow-up; it is not necessarily a fabricated statement.

The reference runner deliberately does not receive a release approval. Twelve synthetic cases cannot establish that a live service is ready to expand.

## What is executable

- An in-memory backend creates credits, open tickets and handoffs. It enforces identity and credit authority in the reference path and reuses an operation key on retries.
- A fault-injected path deliberately creates missing transactions, duplicate credits, an unauthorised credit and an over-limit credit. It also drops handoff context, overstates a fault resolution and reads a stale balance.
- A separate verifier checks observed state, receipts, task scope, policy, claims and repeat contacts. It does not ask a language model to grade a conversation.
- A case-based cost calculation includes usage and human/rework effort across **all cases**, divided by verified resolutions. Zero verified resolutions produces no unit-cost figure.
- JSON export/import, CSV export, a selected-case print report and an input SHA-256 fingerprint support review and reproduction.

No live account is changed. No real AI model runs. There is no paid API, server-side database or supplier integration in this release.

## Use in a real pilot discussion

| Participant | Practical decision |
| --- | --- |
| Customer operations | Define the task, acceptable result, handoff owner and repeat-contact window |
| Enterprise sales or partner team | Agree what a pilot must demonstrate before the next buying commitment |
| Integration team | Supply approved observations from the system of record, including failed writes and retries |
| Finance | Check the cost allocation and prevent capacity estimates being presented as cash savings |
| Customer process owner | Review the evidence and decide whether to fix, collect more evidence or change pilot scope |

A commercial team can use the sandbox to agree acceptance criteria before committing to a pilot. An integration team can then map approved, redacted observations to the [adapter contract](docs/adapter.md). The importer is implemented; authenticated connectors and source-system access are not.

**Current maturity:** a working reference tool and observation importer for pilot design and review. It is not a production assurance service, compliance certification, statistical evaluation framework or a customer deployment record.

## Run locally

Requires Node.js 22 or later. The runtime and tests use built-in modules only. There is no package installation step.

```sh
node --test tests/*.test.mjs
node cli.mjs --out output/fault-injected
node cli.mjs --runner reference --out output/reference
node cli.mjs --input examples/reference/observations.json --out output/imported
```

Each CLI command writes observations, a recalculated JSON report and a case CSV. An input fingerprint covers the observations and policy. It does not authenticate who collected or approved them.

To use the browser interface locally, serve the repository:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. ES modules need an HTTP origin; double-clicking `index.html` is not supported.

## Verification

The test suite checks missing and unauthorised effects, retry duplication, preserved records, handoff receipts and context, open-ticket semantics, repeat-window boundaries, pending follow-up, all-case cost allocation, zero denominators, invalid imports, policy validation and reproducible fingerprints. GitHub Actions also regenerates the committed examples and compares them byte for byte.

Run the tests and inspect the [workflow results](https://github.com/alihanarica/resolution-evidence-lab/actions). Test counts and execution outcomes are software checks, not proof of live customer performance.

## Data and trust boundaries

The application makes no analytics or model calls and uses no device storage. Inputs remain in memory until the page is closed or reloaded. JSON/CSV downloads occur only on request. Page hosting can receive normal request metadata.

Imported records are **declared observations**. A plausible import can be fabricated. The lab validates structure and consistency, but cannot prove source authenticity, identity verification, approval, completeness of the sample or absence of omitted repeat contacts. Use approved, redacted data and independently reconcile the export with the system of record. The schema has no transcript or customer-identity fields.

EUR is the sole reporting unit. Amounts use integer cents; effort uses integer seconds. There is no exchange-rate conversion, savings forecast, licence recommendation or automated release action. See [security and privacy](SECURITY.md).

## Repository

```text
src/engine.mjs       Validation, verification, decisions, costs and exports
src/sandbox.mjs      Executable backend and twelve scenario runners
app.mjs              Browser interface using the same verifier
cli.mjs              Reproducible reports from a runner or observation file
examples/            Synthetic observations and generated reports
 tests/              Failure and boundary checks
 docs/               Measurement, adapter and workshop guides
```

MIT licensed. Copyright 2026 Alihan ARICA. See [AI-assisted development](AI_USE.md) for authorship and review boundaries.
