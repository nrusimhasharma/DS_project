"""
FinSight Sample Data Seeder
Populates SQLite database with realistic fictional customer profiles, loan applications, repayments, and auth users.
"""

from database import init_db, get_db_connection
from werkzeug.security import generate_password_hash
from services.risk_engine import RiskEngine
from services.loan_service import loan_service
import random
from datetime import datetime, timedelta

def seed_database():
    print("Initializing database schema...")
    init_db()

    conn = get_db_connection()
    cursor = conn.cursor()

    # Clear existing data
    cursor.execute("DELETE FROM REPAYMENTS;")
    cursor.execute("DELETE FROM LOANS;")
    cursor.execute("DELETE FROM CUSTOMERS;")
    cursor.execute("DELETE FROM USERS;")
    conn.commit()

    print("Creating default users...")
    admin_hash = generate_password_hash("admin123")
    analyst_hash = generate_password_hash("analyst123")

    cursor.execute("""
        INSERT INTO USERS (name, email, password_hash, role)
        VALUES 
        ('Admin User', 'admin@finsight.io', ?, 'ADMIN'),
        ('Risk Analyst', 'analyst@finsight.io', ?, 'ANALYST')
    """, (admin_hash, analyst_hash))

    print("Creating 16 customer profiles (Personal & MSME)...")

    sample_customers = [
        # Low Risk Customers (High Credit Score, High Income/Repayment, Low Debt, 0 Defaults)
        {
            "customer_id": "CUST-1001",
            "name": "Dr. Rajesh Sharma",
            "email": "rajesh.sharma@example.com",
            "phone": "+91 98201 11223",
            "borrower_type": "PERSONAL",
            "monthly_income": 185000,
            "monthly_revenue": 0,
            "credit_score": 820,
            "existing_debt": 25000,
            "repayment_rate": 98.5,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1002",
            "name": "Apex Healthcare Solutions",
            "email": "contact@apexhealth.in",
            "phone": "+91 98450 33445",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 1450000,
            "credit_score": 795,
            "existing_debt": 180000,
            "repayment_rate": 97.0,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1003",
            "name": "Priya Venkatesh",
            "email": "priya.v@example.com",
            "phone": "+91 97110 55667",
            "borrower_type": "PERSONAL",
            "monthly_income": 120000,
            "monthly_revenue": 0,
            "credit_score": 775,
            "existing_debt": 15000,
            "repayment_rate": 96.0,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1004",
            "name": "Zenith Digital Tech Pvt Ltd",
            "email": "finance@zenithtech.io",
            "phone": "+91 99000 77889",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 2100000,
            "credit_score": 810,
            "existing_debt": 250000,
            "repayment_rate": 99.0,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1005",
            "name": "Amitabh Roy",
            "email": "aroy@example.com",
            "phone": "+91 98300 99001",
            "borrower_type": "PERSONAL",
            "monthly_income": 150000,
            "monthly_revenue": 0,
            "credit_score": 760,
            "existing_debt": 30000,
            "repayment_rate": 95.0,
            "previous_defaults": 0
        },

        # Medium Risk Customers (Moderate Credit Score, Moderate DTI, 0-1 Default)
        {
            "customer_id": "CUST-1006",
            "name": "Suresh Fabrics & Retail",
            "email": "suresh@sureshfabrics.com",
            "phone": "+91 98190 12345",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 480000,
            "credit_score": 710,
            "existing_debt": 140000,
            "repayment_rate": 88.0,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1007",
            "name": "Ananya Kulkarni",
            "email": "ananya.k@example.com",
            "phone": "+91 97690 23456",
            "borrower_type": "PERSONAL",
            "monthly_income": 85000,
            "monthly_revenue": 0,
            "credit_score": 695,
            "existing_debt": 28000,
            "repayment_rate": 86.5,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1008",
            "name": "GreenLeaf Organic Foods",
            "email": "info@greenleaf.in",
            "phone": "+91 99200 34567",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 620000,
            "credit_score": 725,
            "existing_debt": 210000,
            "repayment_rate": 91.0,
            "previous_defaults": 0
        },
        {
            "customer_id": "CUST-1009",
            "name": "Vikramaditya Verma",
            "email": "vverma@example.com",
            "phone": "+91 98111 45678",
            "borrower_type": "PERSONAL",
            "monthly_income": 95000,
            "monthly_revenue": 0,
            "credit_score": 680,
            "existing_debt": 38000,
            "repayment_rate": 84.0,
            "previous_defaults": 1
        },
        {
            "customer_id": "CUST-1010",
            "name": "Sri Balaji Engineering Works",
            "email": "balaji.eng@example.com",
            "phone": "+91 98400 56789",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 550000,
            "credit_score": 670,
            "existing_debt": 190000,
            "repayment_rate": 82.0,
            "previous_defaults": 1
        },
        {
            "customer_id": "CUST-1011",
            "name": "Meera Joshi",
            "email": "mjoshi@example.com",
            "phone": "+91 98220 67890",
            "borrower_type": "PERSONAL",
            "monthly_income": 72000,
            "monthly_revenue": 0,
            "credit_score": 705,
            "existing_debt": 22000,
            "repayment_rate": 89.0,
            "previous_defaults": 0
        },

        # High Risk Customers (Low Credit Score, High DTI, Low Repayment, 1+ Defaults)
        {
            "customer_id": "CUST-1012",
            "name": "Rohan Malhotra",
            "email": "rohan.m@example.com",
            "phone": "+91 98760 78901",
            "borrower_type": "PERSONAL",
            "monthly_income": 45000,
            "monthly_revenue": 0,
            "credit_score": 615,
            "existing_debt": 32000,
            "repayment_rate": 68.0,
            "previous_defaults": 2
        },
        {
            "customer_id": "CUST-1013",
            "name": "Classic Woodcraft & Furniture",
            "email": "info@classicwood.in",
            "phone": "+91 98100 89012",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 220000,
            "credit_score": 590,
            "existing_debt": 150000,
            "repayment_rate": 62.0,
            "previous_defaults": 2
        },
        {
            "customer_id": "CUST-1014",
            "name": "Kavita Reddy",
            "email": "kavita.r@example.com",
            "phone": "+91 97000 90123",
            "borrower_type": "PERSONAL",
            "monthly_income": 38000,
            "monthly_revenue": 0,
            "credit_score": 630,
            "existing_debt": 24000,
            "repayment_rate": 72.0,
            "previous_defaults": 1
        },
        {
            "customer_id": "CUST-1015",
            "name": "Metro Logistics & Express",
            "email": "dispatch@metrologistics.com",
            "phone": "+91 98310 01234",
            "borrower_type": "MSME",
            "monthly_income": 0,
            "monthly_revenue": 310000,
            "credit_score": 640,
            "existing_debt": 180000,
            "repayment_rate": 69.5,
            "previous_defaults": 1
        },
        {
            "customer_id": "CUST-1016",
            "name": "Siddharth Nair",
            "email": "snair@example.com",
            "phone": "+91 98470 12389",
            "borrower_type": "PERSONAL",
            "monthly_income": 52000,
            "monthly_revenue": 0,
            "credit_score": 580,
            "existing_debt": 35000,
            "repayment_rate": 55.0,
            "previous_defaults": 3
        }
    ]

    for c in sample_customers:
        cursor.execute("""
            INSERT INTO CUSTOMERS (
                customer_id, name, email, phone, borrower_type,
                monthly_income, monthly_revenue, credit_score,
                existing_debt, repayment_rate, previous_defaults
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            c["customer_id"], c["name"], c["email"], c["phone"], c["borrower_type"],
            c["monthly_income"], c["monthly_revenue"], c["credit_score"],
            c["existing_debt"], c["repayment_rate"], c["previous_defaults"]
        ))
    conn.commit()

    print("Generating 22 realistic loan applications...")

    sample_loans = [
        ("LOAN-2001", "CUST-1001", "Home Improvement", 1200000, 8.5, 36, "APPROVED"),
        ("LOAN-2002", "CUST-1002", "Equipment Financing", 4500000, 9.2, 48, "APPROVED"),
        ("LOAN-2003", "CUST-1003", "Personal Loan", 500000, 10.5, 24, "APPROVED"),
        ("LOAN-2004", "CUST-1004", "Working Capital", 6000000, 8.0, 60, "APPROVED"),
        ("LOAN-2005", "CUST-1005", "Vehicle Purchase", 850000, 9.0, 36, "APPROVED"),
        ("LOAN-2006", "CUST-1006", "Inventory Expansion", 1500000, 11.5, 24, "IN_REVIEW"),
        ("LOAN-2007", "CUST-1007", "Higher Education", 600000, 10.0, 36, "APPROVED"),
        ("LOAN-2008", "CUST-1008", "Store Renovation", 2000000, 10.5, 36, "IN_REVIEW"),
        ("LOAN-2009", "CUST-1009", "Personal Medical Loan", 400000, 12.5, 18, "PENDING"),
        ("LOAN-2010", "CUST-1010", "Machinery Upgrade", 1800000, 13.0, 36, "PENDING"),
        ("LOAN-2011", "CUST-1011", "Debt Consolidation", 350000, 11.0, 24, "APPROVED"),
        ("LOAN-2012", "CUST-1012", "Emergency Cash Loan", 250000, 15.5, 12, "REJECTED"),
        ("LOAN-2013", "CUST-1013", "Business Expansion", 1200000, 16.0, 24, "REJECTED"),
        ("LOAN-2014", "CUST-1014", "Consumer Durable Loan", 150000, 14.5, 12, "REJECTED"),
        ("LOAN-2015", "CUST-1015", "Fleet Repair Loan", 900000, 15.0, 18, "PENDING"),
        ("LOAN-2016", "CUST-1016", "Personal Loan", 300000, 18.0, 12, "REJECTED"),
        ("LOAN-2017", "CUST-1001", "Investment Capital", 1500000, 8.2, 48, "APPROVED"),
        ("LOAN-2018", "CUST-1002", "Technology Upgrade", 3000000, 9.0, 36, "APPROVED"),
        ("LOAN-2019", "CUST-1006", "Seasonal Stock Buy", 800000, 12.0, 12, "PENDING"),
        ("LOAN-2020", "CUST-1008", "Solar Panel Installation", 1200000, 10.2, 36, "IN_REVIEW"),
        ("LOAN-2021", "CUST-1004", "New Branch Launch", 8000000, 7.8, 60, "PENDING"),
        ("LOAN-2022", "CUST-1003", "Travel & Vacation", 250000, 11.5, 12, "APPROVED")
    ]

    for loan_id, customer_id, loan_type, loan_amount, interest_rate, tenure, status in sample_loans:
        # Fetch customer to compute risk score
        cust = dict(cursor.execute("SELECT * FROM CUSTOMERS WHERE customer_id = ?", (customer_id,)).fetchone())
        income = cust["monthly_revenue"] if cust["borrower_type"] == "MSME" else cust["monthly_income"]

        risk_res = RiskEngine.calculate_risk(
            credit_score=cust["credit_score"],
            income=income,
            existing_debt=cust["existing_debt"],
            loan_amount=loan_amount,
            repayment_rate=cust["repayment_rate"],
            previous_defaults=cust["previous_defaults"],
            borrower_type=cust["borrower_type"]
        )

        priority_score = loan_service.calculate_priority_score(
            risk_score=risk_res["risk_score"],
            loan_amount=loan_amount
        )

        created_days_ago = random.randint(1, 120)
        created_at = (datetime.now() - timedelta(days=created_days_ago)).strftime('%Y-%m-%d %H:%M:%S')

        cursor.execute("""
            INSERT INTO LOANS (
                loan_id, customer_id, loan_type, loan_amount,
                interest_rate, tenure, status, risk_score,
                risk_level, priority_score, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            loan_id, customer_id, loan_type, loan_amount,
            interest_rate, tenure, status, risk_res["risk_score"],
            risk_res["risk_level"], priority_score, created_at
        ))

        # Add repayments if APPROVED
        if status == "APPROVED":
            num_payments = random.randint(2, 8)
            emi = round(loan_amount / tenure, 2)
            for p in range(num_payments):
                p_date = (datetime.now() - timedelta(days=p * 30)).strftime('%Y-%m-%d %H:%M:%S')
                p_status = "DEFAULTED" if (cust["previous_defaults"] > 1 and p == 0) else "PAID"
                cursor.execute("""
                    INSERT INTO REPAYMENTS (loan_id, payment_amount, payment_date, status)
                    VALUES (?, ?, ?, ?)
                """, (loan_id, emi, p_date, p_status))

    conn.commit()
    conn.close()

    print("Reloading state into in-memory Data Structures...")
    loan_service.reload_from_db()
    print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed_database()
