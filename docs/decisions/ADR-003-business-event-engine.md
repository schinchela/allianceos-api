# ADR-003: Business Event Engine

**Status:** Accepted
**Date:** 2026-06-25
**Owner:** AllianceOS Architecture Team

---

# 1. Decision

AllianceOS shall use a Business Event architecture for all cross-module communication.

Application modules shall communicate through:

* Business Events
* Public APIs
* Platform Shared Services

Application modules shall not directly modify another module's database.

---

# 2. Context

AllianceOS is a modular ERP.

Modules include:

* Finance
* Inventory
* HRM
* Membership
* CRM
* Procurement
* Payroll
* Manufacturing
* Projects
* Fixed Assets

Each module owns its own business domain.

As the number of modules increases, direct module-to-module dependencies become difficult to maintain.

A Business Event architecture provides loose coupling while preserving ownership.

---

# 3. Principles

## Principle 1

Each module owns its own data.

---

## Principle 2

Business Events represent completed business actions.

---

## Principle 3

Business Events are immutable.

---

## Principle 4

Business Events are published only after successful transaction commit.

---

## Principle 5

Subscribers process Business Events independently.

---

## Principle 6

Publishers do not know who consumes their events.

---

# 4. Integration Flow

```text
Business Action
        ↓
Module Validation
        ↓
Database Commit
        ↓
Business Event
        ↓
Platform Event Bus
        ↓
Subscribers
        ↓
Subscriber Processing
```

---

# 5. Finance

Finance subscribes to accounting-related Business Events.

Finance determines:

* Whether accounting is required.
* Which Posting Rule applies.
* Which Voucher Type applies.
* Which Ledger Accounts are affected.

Only Finance creates accounting entries.

---

# 6. Inventory

Inventory owns:

* Stock
* Warehouses
* Batches
* Serials

Inventory publishes stock-related Business Events.

Inventory never creates ledger entries.

---

# 7. HRM

HRM owns:

* Employees
* Attendance
* Leave
* Shifts

HRM publishes payroll and accounting events where required.

HRM never posts journals.

---

# 8. Membership

Membership owns:

* Members
* Renewals
* Member Lifecycle

Membership publishes renewal and billing events.

Membership never creates accounting entries.

---

# 9. CRM

CRM owns:

* Companies
* Contacts
* Opportunities

CRM may publish commercial events.

CRM does not own accounting.

---

# 10. Procurement

Procurement owns:

* Purchase Requests
* RFQs
* Purchase Orders

Procurement publishes purchasing events.

Finance performs accounting.

---

# 11. Manufacturing

Manufacturing publishes:

* Production Completed
* Material Consumed
* Finished Goods Received

Finance determines accounting treatment.

---

# 12. Event Rules

Business Events shall:

* Be immutable.
* Be versioned.
* Be auditable.
* Have globally unique identifiers.
* Include publisher information.
* Include timestamps.
* Include correlation identifiers.

---

# 13. Subscriber Rules

Subscribers shall:

* Be idempotent.
* Handle duplicate delivery safely.
* Record processing status.
* Retry failed processing.
* Never modify published events.

---

# 14. Benefits

This architecture provides:

* Loose coupling.
* Independent deployment.
* Scalability.
* Extensibility.
* Auditability.
* Easier testing.
* Easier module licensing.
* Future integration with queues and event streaming.

---

# 15. Exceptions

Direct synchronous APIs may be used where immediate responses are required.

Examples:

* Authentication
* User validation
* Search
* Configuration lookup

These APIs shall not violate module ownership.

---

# 16. Compliance

Every new AllianceOS module shall support Business Events.

Cross-module database updates are prohibited.

Violation of this ADR requires approval through a new ADR.

---

# 17. Status

Accepted.

Effective immediately for all existing and future modules.

---

End of Document
