## Entry 003 — Requirements and User Stories

- Date: 2026-12-07
- Tool: ChatGPT
- Purpose: Requirements analysis and acceptance criteria preparation.
- Prompt Summary: Continue the project setup and prepare requirements and user stories based on the internship brief.
- AI Output: Draft requirements specification, user stories, acceptance criteria, and open design questions.
- Accepted or Rejected Changes: Pending developer review.
- Validation: Pending comparison with the official project brief.
- AI Mistakes Identified: Pending review.
- Could This Be Done Without AI?: Developer assessment pending.
- Learning Outcome: Developer reflection pending.

## Entry 004 — System Architecture Design

**Date:** December 7, 2026

**AI Tool:** ChatGPT

**Purpose:** Architecture exploration, technical concept explanations, design trade-off analysis, and initial architecture documentation.

**Prompt Summary:** Requested step-by-step assistance in designing the architecture of the Real-Time Live Polling & Feedback Platform, including service responsibilities, PostgreSQL ownership, Kafka communication, concurrency handling, idempotency, real-time communication, and failure recovery.

**AI Assistance Received:**

- Proposed three independently runnable NestJS services.
- Compared database ownership strategies.
- Suggested REST API endpoints and JWT verification.
- Proposed Kafka topics, partition keys, consumer groups, and retry policies.
- Explained concurrency problems and idempotent processing.
- Proposed submission reservations and the Transactional Outbox Pattern.
- Compared WebSocket and SSE approaches.
- Proposed Socket.IO room management and reconnection strategies.
- Generated an initial architecture document and Mermaid diagrams.

**Developer Decisions and Justifications:** Pending independent developer review.

**AI Suggestions Modified or Rejected:** Pending developer review. The transactional outbox proposal requires confirmation against the project requirements.

**Validation Performed:** Architecture concepts and proposed workflows have been discussed. No implementation, integration testing, concurrency testing, or performance testing has been completed for these design decisions.

**Potential Issues Identified:**

- Database reservation and Kafka publishing can fail independently.
- Transactional outbox storage may require clarification against the Kafka-first ingestion requirement.
- Duplicate event delivery requires idempotent database operations.
- WebSocket updates can be missed during disconnection.
- A single Kafka broker does not provide production-grade high availability.

**Could This Be Completed Without AI?** Pending developer reflection.

**Learning Outcomes:** To be completed by the developer after independently reviewing and explaining the architecture.

**Status:** Proposed architecture; developer review and implementation validation pending.