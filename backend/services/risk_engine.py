"""
FinSight Risk Analysis Engine
Transparent, rule-based credit risk assessment scoring algorithm.
Generates risk score (0-100), risk level (LOW/MEDIUM/HIGH), recommendation, and explainable factors.
"""

class RiskEngine:
    @staticmethod
    def calculate_risk(
        credit_score,
        income,
        existing_debt,
        loan_amount,
        repayment_rate,
        previous_defaults,
        borrower_type="PERSONAL"
    ):
        """
        Calculates credit score rating (0-100).
        Higher score = lower risk (100 = minimal risk / optimal creditworthiness).
        """
        score = 0
        reasons = []

        # 1. Credit Score Evaluation (Max 30 points)
        credit_score = float(credit_score)
        if credit_score >= 750:
            score += 30
            reasons.append(f"Excellent credit score ({int(credit_score)})")
        elif credit_score >= 700:
            score += 24
            reasons.append(f"Good credit score ({int(credit_score)})")
        elif credit_score >= 650:
            score += 16
            reasons.append(f"Fair credit score ({int(credit_score)}) - moderate risk")
        else:
            score += 5
            reasons.append(f"Low credit score ({int(credit_score)}) - high risk factor")

        # 2. Debt-to-Income (DTI) Ratio Evaluation (Max 25 points)
        income = float(income) if float(income) > 0 else 1.0
        existing_debt = float(existing_debt)
        loan_amount = float(loan_amount)
        
        # Estimate monthly debt burden (existing debt service + 3% of proposed loan amount as monthly EMI)
        estimated_monthly_emi = loan_amount * 0.03
        total_monthly_obligations = existing_debt + estimated_monthly_emi
        dti_ratio = (total_monthly_obligations / income) * 100

        if dti_ratio <= 30:
            score += 25
            reasons.append(f"Healthy debt-to-income ratio ({dti_ratio:.1f}%)")
        elif dti_ratio <= 45:
            score += 15
            reasons.append(f"Moderate debt-to-income ratio ({dti_ratio:.1f}%)")
        elif dti_ratio <= 60:
            score += 8
            reasons.append(f"Elevated debt-to-income ratio ({dti_ratio:.1f}%)")
        else:
            score += 0
            reasons.append(f"Risky debt-to-income ratio ({dti_ratio:.1f}%) exceeds healthy limits")

        # 3. Repayment History Rate (Max 25 points)
        repayment_rate = float(repayment_rate)
        if repayment_rate >= 95:
            score += 25
            reasons.append(f"Strong historical repayment rate ({repayment_rate:.1f}%)")
        elif repayment_rate >= 85:
            score += 18
            reasons.append(f"Satisfactory repayment rate ({repayment_rate:.1f}%)")
        elif repayment_rate >= 70:
            score += 10
            reasons.append(f"Moderate repayment rate ({repayment_rate:.1f}%)")
        else:
            score += 2
            reasons.append(f"Poor repayment rate ({repayment_rate:.1f}%)")

        # 4. Previous Defaults Penalty (Max 15 points)
        previous_defaults = int(previous_defaults)
        if previous_defaults == 0:
            score += 15
            reasons.append("Clean record with zero previous defaults")
        elif previous_defaults == 1:
            score += 5
            reasons.append("Warning: 1 previous loan default recorded")
        else:
            score += 0
            reasons.append(f"Critical penalty: {previous_defaults} previous loan defaults on record")

        # 5. Loan-to-Income / Business Stability Boost (Max 5 points)
        loan_to_income = loan_amount / income
        if borrower_type.upper() == "MSME":
            if loan_to_income <= 6:
                score += 5
                reasons.append("MSME revenue strongly covers requested loan capital")
            else:
                score += 2
        else:
            if loan_to_income <= 4:
                score += 5
                reasons.append("Personal loan size is well within annual income capacity")
            else:
                score += 2

        # Final score clamp between 0 and 100
        risk_score = int(min(100, max(0, round(score))))

        # Determine Risk Level and Recommendation
        if risk_score >= 80:
            risk_level = "LOW"
            recommendation = "APPROVE"
        elif risk_score >= 50:
            risk_level = "MEDIUM"
            recommendation = "MANUAL REVIEW"
        else:
            risk_level = "HIGH"
            recommendation = "REJECT"

        return {
            "risk_score": risk_score,
            "risk_level": risk_level,
            "recommendation": recommendation,
            "dti_ratio": round(dti_ratio, 1),
            "reasons": reasons
        }
