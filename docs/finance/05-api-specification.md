# Finance API Specification

**Module:** Finance
**Document:** API Specification
**Version:** 1.0
**Status:** Draft
**Owner:** AllianceOS Architecture Team

---

# 1. Purpose

This document defines the public API contract for the Finance module.

The Finance API exposes accounting functionality to:

* Finance UI
* Platform Services
* Other AllianceOS Modules
* External Integrations

All Finance APIs shall conform to this specification.

---

# 2. API Principles

## API-001

APIs shall be RESTful.

## API-002

APIs shall be stateless.

## API-003

Every request shall execute within a Finance Tenant context.

## API-004

Business validation shall occur in the Service layer.

## API-005

Repository classes shall never be called directly by Routes.

---

# 3. Base URL

```text
/api/finance
```

---

# 4. Authentication

Every request shall include:

```http
Authorization: Bearer <JWT>
```

---

# 5. Tenant Resolution

Every request shall resolve:

```text
finance_tenant_id
```

before executing business logic.

Requests without a valid Finance Tenant shall be rejected.

---

# 6. Standard Response

Successful response:

```json
{
    "success": true,
    "data": {},
    "error": null
}
```

Error response:

```json
{
    "success": false,
    "data": null,
    "error": {
        "code": "",
        "message": ""
    }
}
```

This response format is mandatory.

---

# 7. Resource Groups

Finance APIs are organised into the following resource groups.

| Resource           | Purpose                              |
| ------------------ | ------------------------------------ |
| Organization       | Company profile and finance settings |
| Chart of Accounts  | Account management                   |
| Financial Years    | Financial year management            |
| Accounting Periods | Period management                    |
| Voucher Types      | Voucher configuration                |
| Vouchers           | Accounting transactions              |
| Journals           | Manual journals                      |
| Bank Accounts      | Banking                              |
| Reconciliation     | Bank reconciliation                  |
| Cost Centres       | Cost allocation                      |
| Projects           | Project accounting                   |
| Funds              | Fund accounting                      |
| Budgets            | Budget management                    |
| Fixed Assets       | Asset management                     |
| GST                | GST administration                   |
| TDS                | TDS administration                   |
| Reports            | Financial reporting                  |

---

# 8. CRUD Standards

Standard operations:

```text
GET
POST
PUT
PATCH
DELETE
```

Where business rules prohibit deletion, DELETE shall return an error.

Soft delete is preferred.

---

# 9. Endpoint Naming

Collection:

```text
/api/finance/chart-of-accounts
```

Single Resource:

```text
/api/finance/chart-of-accounts/{id}
```

Nested resources shall be avoided unless ownership requires them.

---

# 10. Pagination

List endpoints shall support:

| Parameter | Description      |
| --------- | ---------------- |
| page      | Page number      |
| pageSize  | Records per page |
| search    | Search text      |
| sort      | Sort column      |
| order     | ASC / DESC       |

Responses shall include pagination metadata.

---

# 11. Filtering

Filtering shall use query parameters.

Example:

```text
?status=ACTIVE
```

Multiple filters shall be supported.

---

# 12. Validation

Validation occurs within the Service layer.

Validation errors return:

```http
422 Unprocessable Entity
```

Validation messages shall be user-friendly.

---

# 13. Business Errors

Examples:

* Closed Financial Year
* Closed Accounting Period
* Duplicate Voucher Number
* Invalid Ledger Account
* Unbalanced Voucher
* Missing Posting Rule
* Invalid Currency

Business errors shall never expose internal implementation details.

---

# 14. Permissions

Each endpoint shall define required permissions.

Examples:

* Finance.View
* Finance.Create
* Finance.Edit
* Finance.Delete
* Finance.Post
* Finance.Reverse
* Finance.ClosePeriod
* Finance.CloseYear

Authorization shall be enforced before business processing.

---

# 15. Idempotency

Operations such as posting Business Events shall be idempotent.

Repeated requests shall not create duplicate accounting records.

---

# 16. Audit

Every mutating endpoint shall generate an audit record.

Audit shall include:

* User
* Timestamp
* Operation
* Finance Tenant
* Resource
* Resource ID

---

# 17. Versioning

Breaking API changes require a new API version.

Example:

```text
/api/v2/finance
```

Non-breaking additions do not require version changes.

---

# 18. Documentation

Every endpoint shall define:

* Purpose
* Request
* Response
* Permissions
* Validation
* Errors
* Business Rules

---

# 19. Compliance

All Finance APIs shall comply with this specification.

Implementation shall not expose undocumented endpoints.

---

# 20. Future Enhancements

The API architecture shall support:

* Webhooks
* Bulk Operations
* Async Processing
* GraphQL Gateway
* External ERP Integrations
* AI Services

without breaking existing clients.

---

**End of Document**
