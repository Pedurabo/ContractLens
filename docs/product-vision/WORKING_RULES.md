# ContractLens Programme Working Rules

These rules govern future planning and implementation sessions for ContractLens.

## 1. Start each session from the durable record

Before proposing the next task:
1. Read this directory's README.
2. Read the Progress Tracker.
3. Read the current milestone and relevant roadmap section.
4. Check the latest repository state and recent changes.
5. Confirm whether any decisions or blockers have changed.

Conversation memory is supplementary. GitHub documentation is the durable programme record.

## 2. One milestone at a time

- Work on the current milestone until it is implemented, verified and recorded.
- Do not jump to later roadmap phases because they appear more exciting.
- Do not start unrelated cleanup or speculative enhancements.
- Keep each implementation task bounded and reviewable.

## 3. Preserve existing functionality and data

- Inspect before changing.
- Do not remove existing routes, workflows, records or user-facing behaviour without explicit approval.
- Protect production data and existing customer workflows.
- Prefer additive, backwards-compatible changes where practical.
- Assess migrations and data transformations before proposing execution.
- Provide rollback/recovery considerations for risky changes.

## 4. Evidence-based status

Use the status vocabulary in the Current-State Baseline. A task is complete only when:
- implementation is present;
- relevant automated or reproducible checks pass;
- critical user workflow is verified;
- security and data implications are addressed; and
- the Progress Tracker is updated.

Never claim tests passed if they were not run. Distinguish test creation from test execution.

## 5. Architecture discipline

- Avoid duplicating existing capabilities.
- Prefer clear domain boundaries and shared services over a collection of disconnected applications.
- Keep route handlers thin and business logic in testable services.
- Separate extraction, storage, chunking, retrieval, validation and presentation responsibilities.
- Enforce authorisation on the server.
- Keep file storage private by default.
- Use strict types and explicit error handling.
- Make asynchronous work idempotent and observable.

These are target engineering principles; inspect the current implementation before declaring it compliant or non-compliant.

## 6. AI and evidence integrity

- Ground material claims in source evidence.
- Preserve source document and version references.
- Do not rely on model-generated citations without independent validation.
- Label AI-generated analysis and proposed wording.
- Surface uncertainty and missing information.
- Require human review for consequential legal, financial or operational decisions.
- Keep external research source, date and verification status visible.

## 7. Security and privacy

- Never commit secrets, credentials, personal data or customer documents.
- Do not expose secret values in diagnostics.
- Enforce tenant isolation and least privilege.
- Treat external integrations and uploaded files as untrusted inputs.
- Record access and consequential administrative actions.
- Define retention, deletion and export controls.

## 8. Change authorisation

The strategic roadmap does not authorise:
- production deployments;
- environment variable or secret changes;
- database migrations or destructive data changes;
- payment-provider or subscription changes;
- broad architectural rewrites;
- release or domain changes.

Obtain explicit authorisation for these actions when they become necessary.

## 9. Session closeout

At the end of each work session, update the Progress Tracker with:
- what was completed;
- exact verification evidence;
- unresolved issues;
- blockers and decisions;
- the next single task;
- explicit exclusions for the next session.

Update the Decision Log when strategic scope, architecture direction, sequencing or constraints change.

## 10. Definition of done

A feature is not done because code compiles or a screen appears. Its agreed user workflow, server-side enforcement, persistence, failure handling, relevant tests, documentation and regression impact must be considered. Apply only the criteria relevant to that feature, and record any deliberate exclusions.
