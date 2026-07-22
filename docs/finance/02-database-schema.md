# Finance Database Specification

**Module:** Finance
**Document:** Database Schema Specification
**Version:** 1.0
**Status:** Draft
**Owner:** AllianceOS Architecture Team

---

# 1. Purpose

This document defines the canonical database architecture of the Finance module.

It specifies:

* Database objects
* Ownership
* Relationships
* Business purpose
* Constraints
* Design rules

The SQL migration shall implement this specification.

---

# 2. Database Principles

The Finance database shall satisfy the following principles:

* Tenant isolated
* Fully auditable
* Normalized
* Extensible
* API-first
* Event-driven
* Enterprise scalable

---

# 3. Database Ownership

Finance owns every table prefixed with:

```text
finance_
```

No other module may modify Finance-owned tables directly.

Cross-module interaction shall occur only through:

* Public APIs
* Business Events

---

# 4. Tenant Model

Finance uses:

```text
finance_tenant_id
```

as the logical ownership boundary.

Every Finance business record belongs to exactly one Finance tenant.

The tenant registry is maintained in:

```text
finance_tenants
```

---

# 5. Table Categories

Finance tables are organised into logical domains.

| Domain       | Purpose                             |
| ------------ | ----------------------------------- |
| Foundation   | Tenant, Organization, Configuration |
| Accounting   | COA, Years, Periods, Ledger         |
| Transactions | Voucher Engine                      |
| Dimensions   | Cost Centres, Projects, Funds       |
| Banking      | Banks, Statements, Reconciliation   |
| Taxation     | GST, TDS                            |
| Assets       | Fixed Assets                        |
| Budgeting    | Budgets                             |
| Reporting    | Snapshots, Statements               |
| Audit        | Audit Logs                          |

---

# 6. Foundation Tables

| Table                 | Purpose                  |
| --------------------- | ------------------------ |
| finance_tenants       | Finance tenancy registry |
| finance_organizations | Organization profile     |

These tables shall exist before all other Finance data.

---

# 7. Accounting Tables

| Table                     | Purpose                   |
| ------------------------- | ------------------------- |
| finance_chart_of_accounts | Ledger account master     |
| finance_financial_years   | Financial year definition |
| finance_periods           | Accounting periods        |
| finance_voucher_types     | Voucher configuration     |
| finance_vouchers          | Voucher header            |
| finance_voucher_lines     | Voucher detail            |
| finance_account_balances  | Running balances          |

These tables form the accounting core.

---

# 8. Dimension Tables

| Table                | Purpose            |
| -------------------- | ------------------ |
| finance_cost_centers | Cost allocation    |
| finance_projects     | Project accounting |
| finance_funds        | Fund accounting    |

Dimensions are optional during posting but mandatory where configured.

---

# 9. Banking Tables

| Table                               | Purpose                |
| ----------------------------------- | ---------------------- |
| finance_bank_accounts               | Bank master            |
| finance_bank_statement_imports      | Imported statements    |
| finance_bank_statement_lines        | Statement transactions |
| finance_bank_reconciliation_matches | Reconciliation results |

---

# 10. Taxation Tables

GST

| Table                     | Purpose           |
| ------------------------- | ----------------- |
| finance_gst_registrations | GST registrations |
| finance_gst_returns       | GST returns       |
| finance_gstr2b_imports    | GSTR-2B imports   |
| finance_gstr2b_lines      | Imported lines    |

TDS

| Table                    | Purpose          |
| ------------------------ | ---------------- |
| finance_tds_sections     | TDS sections     |
| finance_tds_transactions | TDS transactions |

---

# 11. Fixed Asset Tables

| Table                          | Purpose          |
| ------------------------------ | ---------------- |
| finance_fixed_asset_categories | Asset categories |
| finance_fixed_assets           | Asset register   |

---

# 12. Budget Tables

| Table                | Purpose        |
| -------------------- | -------------- |
| finance_budgets      | Budget master  |
| finance_budget_lines | Budget details |

---

# 13. Reporting Tables

| Table                  | Purpose                        |
| ---------------------- | ------------------------------ |
| finance_statement_runs | Generated financial statements |

Reporting tables store generated outputs and execution metadata.

---

# 14. Audit Tables

| Table              | Purpose                 |
| ------------------ | ----------------------- |
| finance_audit_logs | Financial audit history |

Audit records are immutable.

---

# 15. Standard Columns

Unless explicitly documented otherwise, every Finance table shall include:

```text
id

finance_tenant_id

created_at
created_by

updated_at
updated_by

deleted_at
deleted_by

version
```

This is the mandatory base structure for Finance tables.

---

# 16. Naming Standards

Tables:

```text
finance_<domain>
```

Primary Keys:

```text
id
```

Foreign Keys:

```text
<referenced_table>_id
```

Examples:

```text
voucher_type_id
account_id
financial_year_id
project_id
cost_center_id
```

---

# 17. Constraints

Every table shall define:

* Primary Key
* Foreign Keys
* Required UNIQUE constraints
* CHECK constraints where applicable
* Supporting indexes

Constraint names shall remain consistent.

---

# 18. Relationships

The accounting hierarchy is:

```text
Finance Tenant
        │
Organization
        │
Chart of Accounts
        │
Financial Year
        │
Accounting Period
        │
Voucher Type
        │
Voucher
        │
Voucher Line
        │
Account Balance
```

All accounting transactions shall follow this hierarchy.

---

# 19. Database Evolution

Schema changes shall be introduced through migrations.

No manual database modifications are permitted.

Breaking changes require:

* Specification update
* Migration
* Documentation update

---

# 20. Compliance

The SQL migration implementing Finance shall conform to this specification.

Implementation shall not introduce tables, columns or relationships that are not documented here without updating this specification.

---

**End of Document**
