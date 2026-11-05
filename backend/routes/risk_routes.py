from flask import Blueprint, request, jsonify
from services.risk_engine import RiskEngine
from services.loan_service import loan_service

risk_bp = Blueprint('risk', __name__, url_prefix='/api/risk')

@risk_bp.route('/analyze', methods=['POST'])
def analyze_risk():
    data = request.get_json() or {}

    # Validation
    credit_score = data.get('credit_score')
    monthly_income = data.get('monthly_income') or data.get('income') or data.get('monthly_revenue', 0)
    existing_debt = data.get('existing_debt', 0)
    loan_amount = data.get('loan_amount')
    repayment_rate = data.get('repayment_rate', 100)
    previous_defaults = data.get('previous_defaults', 0)
    borrower_type = data.get('borrower_type', 'PERSONAL')

    if credit_score is None or loan_amount is None:
        return jsonify({'error': 'credit_score and loan_amount are required'}), 400

    cs = int(credit_score)
    if cs < 300 or cs > 900:
        return jsonify({'error': 'Credit score must be between 300 and 900'}), 400

    la = float(loan_amount)
    if la <= 0:
        return jsonify({'error': 'Loan amount must be greater than 0'}), 400

    rr = float(repayment_rate)
    if rr < 0 or rr > 100:
        return jsonify({'error': 'Repayment rate must be between 0 and 100'}), 400

    result = RiskEngine.calculate_risk(
        credit_score=cs,
        income=monthly_income,
        existing_debt=existing_debt,
        loan_amount=la,
        repayment_rate=rr,
        previous_defaults=previous_defaults,
        borrower_type=borrower_type
    )

    return jsonify(result), 200

@risk_bp.route('/<loan_id>', methods=['GET'])
def get_loan_risk(loan_id):
    loan = loan_service.loan_hash_table.search(loan_id)
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404

    customer = loan_service.customer_hash_table.search(loan['customer_id'])
    if not customer:
        return jsonify({'error': 'Associated customer not found'}), 404

    income = customer['monthly_revenue'] if customer['borrower_type'] == 'MSME' else customer['monthly_income']
    analysis = RiskEngine.calculate_risk(
        credit_score=customer['credit_score'],
        income=income,
        existing_debt=customer['existing_debt'],
        loan_amount=loan['loan_amount'],
        repayment_rate=customer['repayment_rate'],
        previous_defaults=customer['previous_defaults'],
        borrower_type=customer['borrower_type']
    )

    return jsonify({
        'loan_id': loan_id,
        'customer_id': loan['customer_id'],
        'customer_name': customer['name'],
        'risk_analysis': analysis
    }), 200
