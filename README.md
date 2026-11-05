# FinSight: Personal & MSME Loan and Credit Risk Analytics System

> **A Full-Stack Data Structures & Financial Risk Analytics Project**

FinSight is an end-to-end, full-stack personal and MSME (Micro, Small, and Medium Enterprises) loan management and credit-risk scoring system powered by real-time manual Data Structures, a transparent rule-based risk evaluation engine, a RESTful Python Flask backend, SQLite database persistence, and an interactive dark glassmorphic fintech web portal.

---

## 1. Project Motivation
Small business owners (MSMEs) and personal loan applicants frequently face slow, opaque credit evaluation processes. Traditional credit risk models rely on static credit bureau scores without evaluating debt-to-income (DTI) dynamics, historical repayment trends, or cash flow stability. Furthermore, software systems processing financial applications require optimal algorithms and data structures to achieve high-throughput loan queue processing and zero-delay customer indexing. FinSight bridges this gap by demonstrating how core computer science Data Structures directly solve high-stakes credit risk analytics and application queue management problems.

---

## 2. Problem Statement
Modern financial technology systems process thousands of loan applications daily. Simple linear searches or un-indexed database lookups introduce processing latency, while unprioritized application queues delay manual risk reviews for high-exposure borrowers. FinSight solves these algorithmic bottlenecks by implementing manual in-memory Data Structures (Hash Tables, Singly Linked Lists, Queues, Max-Heaps, and Binary Search Trees) alongside a transparent, explainable credit-risk scoring algorithm.

---

## 3. Core Objectives
1. **Algorithmic Efficiency**: Achieve $O(1)$ average customer and loan lookup times using a custom Hash Table with separate chaining.
2. **Sequential Audit Trail**: Maintain customer loan and repayment histories in a Singly Linked List node chain.
3. **Queue Management**: Implement a FIFO Application Queue for standard processing pipelines.
4. **Risk-Based Prioritization**: Utilize an array-backed Binary Max-Heap Priority Queue to route high-risk or high-value applications for urgent manual review.
5. **Score Indexing**: Index customer credit scores (300–900) in a Binary Search Tree (BST) for fast range queries and logarithmic lookups.
6. **Transparent Credit Risk Engine**: Evaluate risk scores (0–100), Debt-to-Income (DTI) ratios, risk level classifications (`LOW`, `MEDIUM`, `HIGH`), and human-readable recommendations.
7. **Interactive Visualization**: Provide live visual state inspection of memory data structures and dynamic Chart.js dashboards.

---

## 4. How Data Structures are Used in FinSight

| Data Structure | Implementation File | Operational Purpose in FinSight | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Hash Table** | `backend/data_structures/hash_table.py` | Customer ID $\rightarrow$ Customer record & Loan ID $\rightarrow$ Loan record mapping with separate chaining for collision resolution. | **Average**: $O(1)$ <br> **Worst**: $O(n)$ |
| **Singly Linked List** | `backend/data_structures/linked_list.py` | Chronological customer loan and repayment history tracking, preserving sequence without fixed array bounds. | **Append**: $O(1)$ <br> **Search**: $O(n)$ |
| **FIFO Queue** | `backend/data_structures/queue.py` | Incoming loan application queue (First-In, First-Out) managed by Front (Head) and Rear (Tail) pointers. | **Enqueue**: $O(1)$ <br> **Dequeue**: $O(1)$ |
| **Priority Queue (Max-Heap)** | `backend/data_structures/priority_queue.py` | Priority ranking of loan applications requiring manual risk review. Priority Score = $f(\text{Risk Score}, \text{Loan Amount}, \text{Urgency})$. | **Insert**: $O(\log n)$ <br> **Extract Max**: $O(\log n)$ |
| **Binary Search Tree (BST)** | `backend/data_structures/bst.py` | Indexing customers by Credit Bureau Score (300–900). Supports sorted in-order traversal and logarithmic searching. | **Search**: $O(\log n)$ avg <br> **Insert**: $O(\log n)$ avg |

---

## 5. Risk Analysis Engine Scoring Rules

The Risk Engine (`backend/services/risk_engine.py`) evaluates creditworthiness on a scale of **0 to 100** (where 100 represents optimal creditworthiness / lowest risk).

### Scoring Matrix Factors:
1. **Credit Score (Max 30 Points)**:
   - $750+$: $+30$ points (Strong positive)
   - $700 - 749$: $+24$ points (Positive)
   - $650 - 699$: $+16$ points (Moderate)
   - Below $650$: $+5$ points (High risk)
2. **Debt-to-Income (DTI) Ratio (Max 25 Points)**:
   - DTI $\le 30\%$: $+25$ points (Healthy)
   - $30\% < \text{DTI} \le 45\%$: $+15$ points (Moderate)
   - $45\% < \text{DTI} \le 60\%$: $+8$ points (Elevated)
   - DTI $> 60\%$: $+0$ points (Risky)
3. **Repayment History Rate (Max 25 Points)**:
   - $95\%+$: $+25$ points (Strong positive)
   - $85 - 94\%$: $+18$ points
   - $70 - 84\%$: $+10$ points
   - Below $70\%$: $+2$ points
4. **Previous Defaults Penalty (Max 15 Points)**:
   - $0$ defaults: $+15$ points
   - $1$ default: $+5$ points
   - $2+$ defaults: $+0$ points
5. **Loan Size vs Income Balance (Max 5 Points)**

### Risk Level Categorization:
- **80 – 100**: `LOW RISK` $\rightarrow$ Recommendation: **APPROVE**
- **50 – 79**: `MEDIUM RISK` $\rightarrow$ Recommendation: **MANUAL REVIEW / CONDITIONAL**
- **0 – 49**: `HIGH RISK` $\rightarrow$ Recommendation: **REJECT**

---

## 6. Database Schema (SQLite)

- **`CUSTOMERS`**: `id`, `customer_id` (UQ), `name`, `email` (UQ), `phone`, `borrower_type`, `monthly_income`, `monthly_revenue`, `credit_score`, `existing_debt`, `repayment_rate`, `previous_defaults`, `created_at`
- **`LOANS`**: `id`, `loan_id` (UQ), `customer_id` (FK), `loan_type`, `loan_amount`, `interest_rate`, `tenure`, `status`, `risk_score`, `risk_level`, `priority_score`, `created_at`
- **`REPAYMENTS`**: `id`, `loan_id` (FK), `payment_amount`, `payment_date`, `status`
- **`USERS`**: `id`, `name`, `email` (UQ), `password_hash`, `role`, `created_at`

---

## 7. REST API Reference Summary

### Authentication:
- `POST /api/auth/register` - Register analyst user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get active session user

### Customers:
- `GET /api/customers` - Fetch all customers
- `GET /api/customers/search?q=` - Search customers via Hash Table / SQL
- `GET /api/customers/<customer_id>` - Get customer details and loan history linked list
- `POST /api/customers` - Create customer
- `PUT /api/customers/<customer_id>` - Update customer details
- `DELETE /api/customers/<customer_id>` - Delete customer

### Loans & Queue:
- `GET /api/loans` - Fetch all loan applications
- `POST /api/loans` - Submit new loan application
- `PUT /api/loans/<loan_id>` - Update loan status
- `GET /api/applications/queue` - Get FIFO queue state
- `GET /api/applications/priority` - Get Max-Heap priority queue state
- `POST /api/applications/process?mode=fifo|priority` - Dequeue & process next application

### Risk & Analytics:
- `POST /api/risk/analyze` - Calculate risk score and return breakdown
- `GET /api/analytics/dashboard` - Get dashboard aggregate statistics
- `GET /api/analytics/loan-trends` - Monthly trend graph data
- `GET /api/analytics/risk-distribution` - Risk level breakdown percentages
- `GET /api/analytics/borrower-comparison` - Personal vs MSME comparison

### Data Structures Inspector:
- `GET /api/ds/hash-table` - Get Hash Table buckets state
- `GET /api/ds/queue` - Get Queue elements with Front/Rear pointers
- `GET /api/ds/priority-queue` - Get Max-Heap array/tree representation
- `GET /api/ds/bst` - Get Binary Search Tree JSON structure
- `POST /api/ds/hash-table/insert` / `search` / `delete` - Interactive Hash Table operations
- `POST /api/ds/queue/enqueue` / `dequeue` - Interactive Queue operations
- `POST /api/ds/priority-queue/insert` / `extract` - Interactive Max-Heap operations
- `POST /api/ds/bst/insert` / `search` / `delete` - Interactive BST operations

---

## 8. Installation & Setup Guide

### System Requirements:
- Python 3.8+ (Tested on Python 3.14)
- Pip package manager

### Step 1: Clone / Navigate to Project Directory
```bash
cd "c:\Users\avadh\OneDrive\Desktop\3rd year odd sem\DS\project"
```

### Step 2: Create and Activate Virtual Environment
**Windows PowerShell:**
```powershell
python -m venv venv
.\venv\Scripts\activate
```

### Step 3: Install Required Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Seed Database with Sample Data
```bash
python backend/seed.py
```

### Step 5: Start Flask Backend Server
```bash
python backend/app.py
```
The server will run on **`http://127.0.0.1:5000`**.

### Step 6: Access Frontend Web Application
Open your web browser and navigate to:
```
http://127.0.0.1:5000/
```
*(Or simply open `frontend/index.html` directly in any browser).*

---

## 9. Faculty Demonstration Workflow

To demonstrate the full-stack system to faculty members:
1. Click the **"Start Guided Demo"** button on the left sidebar footer (or top right banner).
2. The interactive stepper banner guides through all 9 demonstration steps:
   - **Step 1 (Add Customer)**: Shows database record creation and DS synchronization.
   - **Step 2 (Hash Table Search)**: Executes $O(1)$ Hash Table lookup for customer ID `CUST-1001`.
   - **Step 3 (Create Loan Application)**: Opens New Loan submission modal.
   - **Step 4 (FIFO Application Queue)**: Visualizes incoming applications pipeline.
   - **Step 5 (Risk Analysis Engine)**: Runs transparent credit scoring algorithm.
   - **Step 6 (Max-Heap Priority Queue)**: Shows high-priority risk review heap sorting.
   - **Step 7 (Linked List History)**: Displays customer loan nodes linked sequentially.
   - **Step 8 (BST Credit Score Search)**: Searches BST by credit score (e.g. `795`).
   - **Step 9 (Live Dashboard)**: Verifies dynamic stats and Chart.js graphics.

---

## 10. Default Credentials

- **Admin Account**: `admin@finsight.io` / `admin123`
- **Analyst Account**: `analyst@finsight.io` / `analyst123`
