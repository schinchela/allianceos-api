────────────────────────────────────────────────────────────────────────────
ALLIANCEOS FINANCE V1
ARCHITECTURE CONTRACT
────────────────────────────────────────────────────────────────────────────

PRINCIPLES

1. Engine-first architecture.
2. Business-event driven, not voucher driven.
3. Configuration-driven by default.
4. One responsibility per engine.
5. Posting Engine is the ONLY engine that creates accounting entries.
6. Ledger Engine is the ONLY source of accounting truth.
7. Reporting Engine reads Reporting tables only.
8. No engine writes directly into another engine's tables.
9. Every engine is independently testable.
10. Every engine follows:
    Manifest
    Entities
    Validators
    Business Rules
    Providers
    Services
    Routes
    Repository (if persistence required)

────────────────────────────────────────────────────────────────────────────

FINANCE PROCESSING ENGINES

• Decision Engine
• Obligation Engine
• Settlement Engine
• Execution Engine
• Direct Tax Engine
• Indirect Tax Engine
• Posting Engine
• Ledger Engine
• Reporting Posting Engine
• Reporting Engine
• Opening Balance Engine

These engines are peers.
No engine owns another.

────────────────────────────────────────────────────────────────────────────

FINANCE EXECUTION PIPELINE

Business Event
        │
        ▼
Decision
        │
        ▼
Obligation
        │
        ▼
Settlement
        │
        ▼
Execution
        │
        ▼
Direct Tax (if applicable)
        │
        ▼
Indirect Tax (if applicable)
        │
        ▼
Posting Engine
        │
        ▼
Ledger Engine
        │
        ├──────────────┐
        ▼              ▼
Reporting Posting   Future Analytics
        │
        ▼
Reporting Engine

Opening Balance uses:

Opening Balance
        │
        ▼
Opening Balance Engine
        │
        ▼
Posting
        │
        ▼
Ledger
        │
        ▼
Reporting Posting

────────────────────────────────────────────────────────────────────────────

BUSINESS EVENTS

Finance is built around Business Events.

Examples:

Accounting
Purchase
Sales
Banking
Treasury
Direct Tax
Indirect Tax
Payroll
Inventory Integration
Manufacturing
Fixed Assets
Investments
Year End

Vouchers are UI entry mechanisms.
Business Events determine processing.

────────────────────────────────────────────────────────────────────────────

VOUCHER FRAMEWORK

Each Business Event declares which engines participate.

Decision
Obligation
Settlement
Execution
Direct Tax
Indirect Tax
Posting
Reporting
Inventory (optional)

No voucher hardcodes engine execution.

────────────────────────────────────────────────────────────────────────────

POSTING RULE

Only Posting Engine creates accounting entries.

No Compliance Engine
No Inventory Engine
No Payroll Engine
No Reporting Engine

may create ledger entries directly.

────────────────────────────────────────────────────────────────────────────

LEDGER RULE

Ledger Engine owns:

Journal Entries
Running Balances
Trial Balance Source
Financial Statement Source

No report reads vouchers directly.

────────────────────────────────────────────────────────────────────────────

REPORTING RULE

Reporting Posting Engine projects business/accounting events
into Reporting tables.

Reporting Engine reads Reporting tables through Providers.

Reports never calculate business logic.

────────────────────────────────────────────────────────────────────────────

COMPLIANCE RULE

Direct Tax and Indirect Tax are independent pipelines.

Each uses:

Registry
Provider
Pipeline
Mapping
Classification
Legislative Resolution
Calculation

Neither writes ledger entries.

────────────────────────────────────────────────────────────────────────────

V1 GOAL

Finish all engines.
Integrate all Business Events.
Complete voucher awareness.
Freeze architecture.
Documentation after V1 freeze.

No further architectural redesign unless a fundamental flaw is discovered.

────────────────────────────────────────────────────────────────────────────