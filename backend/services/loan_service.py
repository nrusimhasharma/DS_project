"""
FinSight Loan Service & In-Memory Data Structures State Manager.
Maintains in-memory custom data structures (Hash Table, Linked List, Queue, Priority Queue, BST)
and synchronizes them with the SQLite persistent database.
"""

from database import get_db_connection
from data_structures.hash_table import HashTable
from data_structures.linked_list import LinkedList
from data_structures.queue import Queue
from data_structures.priority_queue import PriorityQueue
from data_structures.bst import BinarySearchTree
from services.risk_engine import RiskEngine
import random
import time

class LoanService:
    def __init__(self):
        # Global Data Structures
        self.customer_hash_table = HashTable(capacity=31)
        self.loan_hash_table = HashTable(capacity=31)
        self.customer_bst = BinarySearchTree()
        self.application_queue = Queue()
        self.priority_queue = PriorityQueue()
        # Dictionary mapping customer_id -> LinkedList of loans/repayments
        self.customer_loan_histories = {}

    def reload_from_db(self):
        """Load database records into custom Data Structures."""
        # Reset DS
        self.customer_hash_table = HashTable(capacity=31)
        self.loan_hash_table = HashTable(capacity=31)
        self.customer_bst = BinarySearchTree()
        self.application_queue = Queue()
        self.priority_queue = PriorityQueue()
        self.customer_loan_histories = {}

        conn = get_db_connection()

        # Load Customers
        customers = conn.execute("SELECT * FROM CUSTOMERS ORDER BY id ASC").fetchall()
        for cust in customers:
            c_dict = dict(cust)
            c_id = c_dict["customer_id"]
            
            # Hash Table
            self.customer_hash_table.insert(c_id, c_dict)
            
            # BST (Key = credit_score)
            self.customer_bst.insert(c_dict["credit_score"], c_dict)
            
            # Linked List init
            self.customer_loan_histories[c_id] = LinkedList()

        # Load Loans
        loans = conn.execute("SELECT * FROM LOANS ORDER BY id ASC").fetchall()
        for l in loans:
            l_dict = dict(l)
            l_id = l_dict["loan_id"]
            c_id = l_dict["customer_id"]

            # Hash Table
            self.loan_hash_table.insert(l_id, l_dict)

            # Append to Customer's Linked List history
            if c_id not in self.customer_loan_histories:
                self.customer_loan_histories[c_id] = LinkedList()
            self.customer_loan_histories[c_id].append(l_dict)

            # Queue & Priority Queue if PENDING or IN_REVIEW
            if l_dict["status"] in ["PENDING", "IN_REVIEW"]:
                self.application_queue.enqueue(l_dict)
                self.priority_queue.insert(l_dict, l_dict["priority_score"])

        conn.close()

    def calculate_priority_score(self, risk_score, loan_amount, urgency_weight=10):
        """
        Calculates priority score for Priority Queue Heap.
        High risk applications (low risk_score) or large loans receive higher priority for manual review.
        """
        # (100 - risk_score) ranges 0..100 (higher = riskier = needs review)
        risk_factor = (100 - risk_score) * 0.5
        amount_factor = min(float(loan_amount) / 10000.0, 50.0) * 0.3
        urgency_factor = urgency_weight * 0.2
        return round(risk_factor + amount_factor + urgency_factor, 2)

    def create_customer(self, customer_data):
        """Create new customer in DB and sync into Hash Table & BST."""
        conn = get_db_connection()
        cursor = conn.cursor()

        customer_id = customer_data.get("customer_id") or f"CUST-{int(time.time() * 1000) % 1000000}"
        
        cursor.execute("""
            INSERT INTO CUSTOMERS (
                customer_id, name, email, phone, borrower_type,
                monthly_income, monthly_revenue, credit_score,
                existing_debt, repayment_rate, previous_defaults
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            customer_id,
            customer_data["name"],
            customer_data["email"],
            customer_data.get("phone", ""),
            customer_data.get("borrower_type", "PERSONAL"),
            float(customer_data.get("monthly_income", 0)),
            float(customer_data.get("monthly_revenue", 0)),
            int(customer_data["credit_score"]),
            float(customer_data.get("existing_debt", 0)),
            float(customer_data.get("repayment_rate", 100)),
            int(customer_data.get("previous_defaults", 0))
        ))
        conn.commit()

        # Retrieve created record
        new_cust = dict(cursor.execute("SELECT * FROM CUSTOMERS WHERE customer_id = ?", (customer_id,)).fetchone())
        conn.close()

        # Update in-memory Data Structures
        self.customer_hash_table.insert(customer_id, new_cust)
        self.customer_bst.insert(new_cust["credit_score"], new_cust)
        self.customer_loan_histories[customer_id] = LinkedList()

        return new_cust

    def create_loan_application(self, app_data):
        """
        Process a new loan application:
        1. Create or fetch customer
        2. Run Risk Analysis Engine
        3. Insert loan record into DB
        4. Sync to Loan Hash Table, Customer Linked List, Queue, & Priority Queue
        """
        # Validate or create customer
        customer_id = app_data.get("customer_id")
        customer = None

        if customer_id:
            customer = self.customer_hash_table.search(customer_id)

        if not customer:
            # Create new customer from applicant details
            customer = self.create_customer({
                "name": app_data.get("name") or app_data.get("applicant_name"),
                "email": app_data.get("email") or f"applicant_{int(time.time())}@finsight.io",
                "phone": app_data.get("phone", "9876543210"),
                "borrower_type": app_data.get("borrower_type", "PERSONAL"),
                "monthly_income": app_data.get("monthly_income", 0),
                "monthly_revenue": app_data.get("monthly_revenue", 0),
                "credit_score": app_data.get("credit_score", 700),
                "existing_debt": app_data.get("existing_debt", 0),
                "repayment_rate": app_data.get("repayment_rate", 100),
                "previous_defaults": app_data.get("previous_defaults", 0)
            })
            customer_id = customer["customer_id"]

        # Run Risk Engine
        income = customer["monthly_revenue"] if customer["borrower_type"] == "MSME" else customer["monthly_income"]
        risk_result = RiskEngine.calculate_risk(
            credit_score=customer["credit_score"],
            income=income,
            existing_debt=customer["existing_debt"],
            loan_amount=app_data["loan_amount"],
            repayment_rate=customer["repayment_rate"],
            previous_defaults=customer["previous_defaults"],
            borrower_type=customer["borrower_type"]
        )

        priority_score = self.calculate_priority_score(
            risk_score=risk_result["risk_score"],
            loan_amount=app_data["loan_amount"]
        )

        loan_id = app_data.get("loan_id") or f"LOAN-{int(time.time() * 1000) % 1000000}"
        
        # Interest rate calculation
        interest_rate = float(app_data.get("interest_rate") or (12.5 if risk_result["risk_level"] == "HIGH" else (9.5 if risk_result["risk_level"] == "MEDIUM" else 7.5)))

        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO LOANS (
                loan_id, customer_id, loan_type, loan_amount,
                interest_rate, tenure, status, risk_score,
                risk_level, priority_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            loan_id,
            customer_id,
            app_data.get("loan_type", "Personal Loan"),
            float(app_data["loan_amount"]),
            interest_rate,
            int(app_data.get("tenure", 24)),
            "PENDING",
            risk_result["risk_score"],
            risk_result["risk_level"],
            priority_score
        ))
        conn.commit()

        loan_record = dict(cursor.execute("SELECT * FROM LOANS WHERE loan_id = ?", (loan_id,)).fetchone())
        conn.close()

        # Sync Data Structures
        self.loan_hash_table.insert(loan_id, loan_record)
        if customer_id not in self.customer_loan_histories:
            self.customer_loan_histories[customer_id] = LinkedList()
        self.customer_loan_histories[customer_id].append(loan_record)

        self.application_queue.enqueue(loan_record)
        self.priority_queue.insert(loan_record, priority_score)

        return {
            "loan": loan_record,
            "customer": customer,
            "risk_analysis": risk_result
        }

    def update_loan_status(self, loan_id, status):
        """Update loan status in DB & refresh state."""
        conn = get_db_connection()
        conn.execute("UPDATE LOANS SET status = ? WHERE loan_id = ?", (status, loan_id))
        conn.commit()
        conn.close()

        self.reload_from_db()
        return self.loan_hash_table.search(loan_id)

# Global singleton service instance
loan_service = LoanService()
