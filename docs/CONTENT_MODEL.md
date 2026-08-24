# CONTENT_MODEL.md - Setu Portal Content Model & Data Schema

## 1. Domain Entities & Database Schema

The system state is modeled in PostgreSQL via Prisma (`prisma/schema.prisma`).

```
                              +--------------------+
                              |        User        |
                              | - id, mobile, role |
                              +---------+----------+
                                        |
                  +---------------------+---------------------+
                  |                                           |
        +---------v----------+                      +---------v----------+
        |    AgentWallet     |                      |  CustomerProfile   |
        | - balance, agentId |                      | - agentId, name    |
        +---------+----------+                      +---------+----------+
                  |                                           |
        +---------v----------+                      +---------v----------+
        | WalletTransaction  |                      |  CustomerDocument  |
        +--------------------+                      +--------------------+

                               +--------------------+
                               |      Service       |
                               | - code, title, fee |
                               +---------+----------+
                                         |
                  +----------------------+----------------------+
                  |                                             |
        +---------v----------+                        +---------v----------+
        |    ServiceField    |                        | ServiceDocumentRule|
        | - name, fieldType  |                        | - docName, required|
        +--------------------+                        +--------------------+

                               +--------------------+
                               |    Application     |
                               | - appNo, status    |
                               +---------+----------+
                                         |
         +-------------------------------+-------------------------------+
         |                               |                               |
+--------v---------+            +--------v---------+            +--------v---------+
| ApplicationValue |            |     Document     |            |    Assignment    |
| - fieldId, value |            | - filePath, status|           | - processorId    |
+------------------+            +------------------+            +------------------+
```

---

## 2. Model Specifications

### Identity & Security
- `User`: Primary account record (`USER`, `CYBER_AGENT`, `PROCESSOR`, `ADMIN`).
- `Role`: Enum (`USER`, `CYBER_AGENT`, `PROCESSOR`, `ADMIN`).

### Service Engine Metadata
- `Service`: Service catalog entry (e.g. `INCOME_CERT`, `CASTE_CERT`, `NON_CREAMY_LAYER`). Stores title, department, statutory delivery timeline, government fee, and agent processing fee.
- `ServiceField`: Dynamic field definitions (`TEXT`, `NUMBER`, `DATE`, `SELECT`, `RADIO`, `CHECKBOX`, `TEXTAREA`).
- `ServiceDocumentRule`: Required document attachment rules (e.g. Aadhaar Card, Ration Card, Self Declaration).
- `FeeSplitSetting`: Platform commission vs agent split percentages.

### Workflow & Operational State
- `Application`: Core application instance. Stores `applicationNumber`, `status` (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `ACTION_REQUIRED`, `APPROVED`, `REJECTED`), applicant details, and total fee paid.
- `ApplicationFieldValue`: Key-value storage mapping dynamic `ServiceField` IDs to user input values.
- `Document`: Uploaded applicant files and processor certificate output files.
- `Assignment`: Active assignment of application to processor for review.
- `ApplicationStatusLog`: Immutable audit trail of every status transition.

### Agent Wallet & Financial Ledger
- `AgentWallet`: Pre-funded agent balance.
- `WalletTransaction`: Recharges (`CREDIT`) via Razorpay or debits (`DEBIT`) on application submission.
- `CustomerPayment` & `CustomerCharge`: Internal ledger tracking charges collected by cyber agents from citizens vs net wallet debits.

### Location Master Data
- `MasterDistrict`: Maharashtra districts.
- `MasterTaluka`: Talukas linked to district.
- `MasterVillage`: Villages linked to taluka.

---

## 3. Dynamic Form Data Structure Example

```json
{
  "serviceCode": "INCOME_CERT_MH",
  "fields": [
    {
      "name": "annualIncome",
      "label": "Annual Income (INR)",
      "fieldType": "NUMBER",
      "isRequired": true
    },
    {
      "name": "incomeSource",
      "label": "Primary Income Source",
      "fieldType": "SELECT",
      "options": ["Agriculture", "Business", "Salary", "Labor"],
      "isRequired": true
    }
  ],
  "documentRules": [
    { "docCode": "AADHAAR", "label": "Aadhaar Card", "isRequired": true },
    { "docCode": "7_12_EXTRACT", "label": "7/12 Extract", "isRequired": false }
  ]
}
```
