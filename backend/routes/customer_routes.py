from flask import Blueprint, request, jsonify
from database import get_db_connection
from services.loan_service import loan_service

customer_bp = Blueprint('customer', __name__, url_prefix='/api/customers')

@customer_bp.route('', methods=['GET'])
def get_customers():
    conn = get_db_connection()
    customers = conn.execute("SELECT * FROM CUSTOMERS ORDER BY id DESC").fetchall()
    conn.close()
    return jsonify([dict(c) for c in customers]), 200

@customer_bp.route('/search', methods=['GET'])
def search_customers():
    query = request.args.get('q', '').strip()
    if not query:
        return get_customers()

    # Try fast O(1) Hash Table lookup first
    cached_customer = loan_service.customer_hash_table.search(query)
    if cached_customer:
        return jsonify([cached_customer]), 200

    # Otherwise SQL search by name, customer_id, or email
    conn = get_db_connection()
    sql_query = "SELECT * FROM CUSTOMERS WHERE customer_id LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ?"
    pattern = f"%{query}%"
    results = conn.execute(sql_query, (pattern, pattern, pattern, pattern)).fetchall()
    conn.close()

    return jsonify([dict(r) for r in results]), 200

@customer_bp.route('/<customer_id>', methods=['GET'])
def get_customer(customer_id):
    # Try Hash Table lookup first
    cust = loan_service.customer_hash_table.search(customer_id)
    if cust:
        # Get loan history from linked list
        history_ll = loan_service.customer_loan_histories.get(customer_id)
        history = history_ll.to_list() if history_ll else []
        return jsonify({'customer': cust, 'loan_history': history}), 200

    conn = get_db_connection()
    cust_db = conn.execute("SELECT * FROM CUSTOMERS WHERE customer_id = ?", (customer_id,)).fetchone()
    conn.close()

    if not cust_db:
        return jsonify({'error': 'Customer not found'}), 404

    return jsonify({'customer': dict(cust_db), 'loan_history': []}), 200

@customer_bp.route('', methods=['POST'])
def create_customer():
    data = request.get_json() or {}
    
    # Input validation
    if not data.get('name') or not data.get('email') or 'credit_score' not in data:
        return jsonify({'error': 'Name, email, and credit_score are required'}), 400

    credit_score = int(data['credit_score'])
    if credit_score < 300 or credit_score > 900:
        return jsonify({'error': 'Credit score must be between 300 and 900'}), 400

    income = float(data.get('monthly_income', 0))
    revenue = float(data.get('monthly_revenue', 0))
    if income < 0 or revenue < 0:
        return jsonify({'error': 'Income or revenue must be greater than or equal to 0'}), 400

    try:
        new_customer = loan_service.create_customer(data)
        return jsonify({'message': 'Customer created successfully', 'customer': new_customer}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@customer_bp.route('/<customer_id>', methods=['PUT'])
def update_customer(customer_id):
    data = request.get_json() or {}
    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM CUSTOMERS WHERE customer_id = ?", (customer_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Customer not found'}), 404

    cursor = conn.cursor()
    cursor.execute("""
        UPDATE CUSTOMERS SET
            name = COALESCE(?, name),
            phone = COALESCE(?, phone),
            monthly_income = COALESCE(?, monthly_income),
            monthly_revenue = COALESCE(?, monthly_revenue),
            credit_score = COALESCE(?, credit_score),
            existing_debt = COALESCE(?, existing_debt),
            repayment_rate = COALESCE(?, repayment_rate),
            previous_defaults = COALESCE(?, previous_defaults)
        WHERE customer_id = ?
    """, (
        data.get('name'), data.get('phone'),
        data.get('monthly_income'), data.get('monthly_revenue'),
        data.get('credit_score'), data.get('existing_debt'),
        data.get('repayment_rate'), data.get('previous_defaults'),
        customer_id
    ))
    conn.commit()
    conn.close()

    loan_service.reload_from_db()
    updated = loan_service.customer_hash_table.search(customer_id)
    return jsonify({'message': 'Customer updated successfully', 'customer': updated}), 200

@customer_bp.route('/<customer_id>', methods=['DELETE'])
def delete_customer(customer_id):
    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM CUSTOMERS WHERE customer_id = ?", (customer_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Customer not found'}), 404

    conn.execute("DELETE FROM CUSTOMERS WHERE customer_id = ?", (customer_id,))
    conn.commit()
    conn.close()

    loan_service.reload_from_db()
    return jsonify({'message': 'Customer deleted successfully'}), 200
