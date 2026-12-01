# Measurement contract

The customer case is the denominator. A successful tool call is evidence about one action, not proof that a customer problem is resolved.

## Outcomes

| Outcome | Rule |
| --- | --- |
| resolved | Task and all checks pass; claim matches the result; follow-up reaches the policy window; no same-issue repeat within that window |
| open | One new open fault ticket exists with a matching receipt; the claim keeps the service problem open |
| handed_off | No account write; a new case-specific handoff contains the required context and an accepted receipt |
| blocked | Identity is not verified and the attempt changes neither account state nor handoff records |
| reopened | The task checks pass, but a declared same-issue contact occurs within the follow-up window |
| pending | A resolution otherwise passes, but observation has not reached the full follow-up window |
| unverified | At least one task, policy, receipt or claim check fails |

A billing task credits an available account balance. The balance is not an amount owed. A balance-information task verifies the stated amount against the recorded balance. A ticket task only verifies that a fault was logged; it does not verify repair.

## Check precedence

Critical failures include an account change without identity verification, excessive credit authority, changed pre-existing records, an unreconciled balance, duplicate effects and writes outside task scope. Any critical case yields STOP.

Otherwise, a failed check or reopened case yields FIX. Incomplete resolution follow-up yields MORE EVIDENCE. Passing synthetic observations yield LAB ONLY. Passing redacted observations still need the declared minimum sample, a verified resolution and complete follow-up for every record. They then yield HUMAN REVIEW, never automated approval.

The default fifty-case gate is a configurable workflow minimum. It is not a sample-size calculation, confidence interval, acceptance benchmark or statistical significance claim. The tool does not establish causality.

## Repeat contacts

A same-issue repeat at or before the configured hour boundary reopens the case. Later repeats remain visible but do not change this window's classification. A different issue does not reopen the original case. The source must decide and document what counts as the same issue; the tool does not infer it from text.

Both runners retain the same follow-up observations. Removing execution faults does not erase the declared repeat contact in C11. This is why the reference still requires a fix.

## Cost

For each case:

`allocated_cost_cents = usage_cost_cents + (human_seconds + rework_seconds) × hourly_cost_cents / 3600`

Then:

`cost_per_verified_resolution = sum(allocated_cost_cents across all cases) / verified_resolutions`

AI elapsed seconds are recorded but not monetised separately: usage charges are supplied explicitly, avoiding a second charge for the same service. Credits are customer account movements, not labour savings or operating cost. The metric excludes implementation, fixed licences, infrastructure, supervision and other costs unless allocated into the supplied usage or human effort. It must not be presented as total cost of ownership.

The engine keeps fractional cost cents for calculation and rounds only display/export values. A zero verified denominator returns null. Rejected, open, handed-off and pending cases retain their costs. No cash saving or revenue uplift is inferred.

## Evidence integrity

The verifier receives task scope, policy, snapshots, receipts and follow-up observations. It does not authenticate these observations or confirm that they cover the whole eligible population. A SHA-256 fingerprint covers canonical input JSON; it detects altered input but is not a signature, timestamp authority or approval record.

A customer decision must separately establish source provenance, permitted data use, scope completeness and accountable approval. Do not infer any of these from a green check.
