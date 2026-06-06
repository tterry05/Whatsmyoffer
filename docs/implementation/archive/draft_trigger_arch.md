# Superseded Trigger Architecture Draft

This draft has been superseded by:

- `docs/implementation/TECHNICAL_DESIGN.md`
- `docs/implementation/TRIGGER_TASKS.ts`
- `docs/implementation/TESTING_FRAMEWORK.md`
- `docs/implementation/specs/2026-06-06-whats-my-offer-design.md`

## Current Trigger.dev Direction

Trigger.dev owns durable, expensive, or retryable workflows:

- Ephemeral offer parsing orchestration.
- Full live enrichment fan-out/fan-in.
- Paid full report generation.
- Negotiation script generation.
- AI export generation.
- Scheduled enrichment cache refresh.

## Important Revisions From Earlier Draft

- Do not use OpenAI-specific code as the default architecture.
- Use an AI SDK/Gemini-capable provider abstraction.
- Do not persist offer letters or raw extracted text in our app.
- Do not pause parsing tasks for human review with stored raw input. Return structured parsed fields to the app and let the user confirm structured values.
- Do not consume paid report quota until a full report snapshot is successfully persisted.
- Mock Trigger.dev SDK and external providers in automated tests. Dev tunnel testing is manual smoke testing only.

See `docs/implementation/TRIGGER_TASKS.ts` for the active task blueprint.
