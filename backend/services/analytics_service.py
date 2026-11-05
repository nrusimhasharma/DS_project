"""
FinSight Analytics Service
Calculates real-time metrics, risk distribution, trends, and comparison aggregations from the database.
"""

from database import get_db_connection

class AnalyticsService:
    @staticmethod
    def get_dashboard_metrics():
        conn = get_db_connection()

        # Customers count
        total_customers = conn.execute("SELECT COUNT(*) FROM CUSTOMERS").fetchone()[0] or 0

        # Loan aggregations
        loan_stats = conn.execute("""
            SELECT 
                COUNT(*) as total_apps,
                COALESCE(SUM(loan_amount), 0) as total_val,
                COALESCE(AVG(loan_amount), 0) as avg_amount,
                SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = 'PENDING' OR status = 'IN_REVIEW' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN risk_level = 'LOW' THEN 1 ELSE 0 END) as low_risk,
                SUM(CASE WHEN risk_level = 'MEDIUM' THEN 1 ELSE 0 END) as med_risk,
                SUM(CASE WHEN risk_level = 'HIGH' THEN 1 ELSE 0 END) as high_risk
            FROM LOANS
        """).fetchone()

        total_apps = loan_stats["total_apps"] or 0
        total_val = loan_stats["total_val"] or 0
        avg_amount = loan_stats["avg_amount"] or 0
        approved = loan_stats["approved"] or 0
        pending = loan_stats["pending"] or 0
        rejected = loan_stats["rejected"] or 0
        low_risk = loan_stats["low_risk"] or 0
        med_risk = loan_stats["med_risk"] or 0
        high_risk = loan_stats["high_risk"] or 0

        approval_rate = round((approved / total_apps * 100), 1) if total_apps > 0 else 0.0
        low_risk_pct = round((low_risk / total_apps * 100), 1) if total_apps > 0 else 0.0
        med_risk_pct = round((med_risk / total_apps * 100), 1) if total_apps > 0 else 0.0
        high_risk_pct = round((high_risk / total_apps * 100), 1) if total_apps > 0 else 0.0

        # Repayments / Defaults metrics
        default_stats = conn.execute("""
            SELECT 
                COUNT(*) as total_repayments,
                SUM(CASE WHEN status = 'DEFAULTED' OR status = 'OVERDUE' THEN 1 ELSE 0 END) as defaulted
            FROM REPAYMENTS
        """).fetchone()

        total_repayments = default_stats["total_repayments"] or 1
        defaulted = default_stats["defaulted"] or 0
        default_rate = round((defaulted / total_repayments * 100), 1) if total_repayments > 0 else 0.0

        conn.close()

        return {
            "total_customers": total_customers,
            "total_loan_value": total_val,
            "total_applications": total_apps,
            "approved_loans": approved,
            "pending_loans": pending,
            "rejected_loans": rejected,
            "approval_rate": approval_rate,
            "low_risk_percentage": low_risk_pct,
            "medium_risk_percentage": med_risk_pct,
            "high_risk_percentage": high_risk_pct,
            "default_rate": default_rate,
            "average_loan_amount": round(avg_amount, 2)
        }

    @staticmethod
    def get_risk_distribution():
        conn = get_db_connection()
        distribution = conn.execute("""
            SELECT risk_level, COUNT(*) as count 
            FROM LOANS 
            GROUP BY risk_level
        """).fetchall()
        conn.close()
        return {row["risk_level"]: row["count"] for row in distribution}

    @staticmethod
    def get_loan_trends():
        """Get monthly aggregated loan application counts and totals."""
        conn = get_db_connection()
        trends = conn.execute("""
            SELECT 
                strftime('%Y-%m', created_at) as month,
                COUNT(*) as count,
                SUM(loan_amount) as total_amount
            FROM LOANS
            GROUP BY month
            ORDER BY month ASC
        """).fetchall()
        conn.close()
        return [dict(row) for row in trends]

    @staticmethod
    def get_borrower_comparison():
        """Compare Personal vs MSME loan metrics."""
        conn = get_db_connection()
        data = conn.execute("""
            SELECT 
                c.borrower_type,
                COUNT(l.id) as count,
                COALESCE(SUM(l.loan_amount), 0) as total_amount,
                COALESCE(AVG(l.risk_score), 0) as avg_risk_score
            FROM CUSTOMERS c
            LEFT JOIN LOANS l ON c.customer_id = l.customer_id
            GROUP BY c.borrower_type
        """).fetchall()
        conn.close()
        return [dict(row) for row in data]
