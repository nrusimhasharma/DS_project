from flask import Blueprint, request, jsonify
from database import get_db_connection
from services.loan_service import loan_service

loan_bp = Blueprint('loan', __name__, url_prefix='/api')

@loan_bp.route('/loans', methods=['GET'])
def get_loans():
    conn = get_db_connection()
    loans = conn.execute("""
        SELECT l.*, c.name as customer_name, c.borrower_type 
        FROM LOANS l 
        LEFT JOIN CUSTOMERS c ON l.customer_id = c.customer_id 
        ORDER BY l.id DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(l) for l in loans]), 200

@loan_bp.route('/loans/<loan_id>', methods=['GET'])
def get_loan(loan_id):
    # Try Hash Table lookup
    loan = loan_service.loan_hash_table.search(loan_id)
    if loan:
        return jsonify(loan), 200

    conn = get_db_connection()
    l = conn.execute("SELECT * FROM LOANS WHERE loan_id = ?", (loan_id,)).fetchone()
    conn.close()

    if not l:
        return jsonify({'error': 'Loan not found'}), 404

    return jsonify(dict(l)), 200

@loan_bp.route('/loans', methods=['POST'])
def create_loan():
    data = request.get_json() or {}
    
    # Input validation
    if not data.get('loan_amount') or float(data.get('loan_amount', 0)) <= 0:
        return jsonify({'error': 'Loan amount must be greater than 0'}), 400

    if 'credit_score' in data:
        cs = int(data['credit_score'])
        if cs < 300 or cs > 900:
            return jsonify({'error': 'Credit score must be between 300 and 900'}), 400

    if 'repayment_rate' in data:
        rr = float(data['repayment_rate'])
        if rr < 0 or rr > 100:
            return jsonify({'error': 'Repayment rate must be between 0 and 100'}), 400

    try:
        result = loan_service.create_loan_application(data)
        return jsonify({
            'message': 'Loan application submitted successfully',
            'loan': result['loan'],
            'customer': result['customer'],
            'risk_analysis': result['risk_analysis']
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@loan_bp.route('/loans/<loan_id>', methods=['PUT'])
def update_loan(loan_id):
    data = request.get_json() or {}
    status = data.get('status')

    if not status or status not in ['PENDING', 'APPROVED', 'REJECTED', 'IN_REVIEW']:
        return jsonify({'error': 'Invalid loan status'}), 400

    updated_loan = loan_service.update_loan_status(loan_id, status)
    return jsonify({'message': f'Loan status updated to {status}', 'loan': updated_loan}), 200

@loan_bp.route('/loans/<loan_id>', methods=['DELETE'])
def delete_loan(loan_id):
    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM LOANS WHERE loan_id = ?", (loan_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Loan not found'}), 404

    conn.execute("DELETE FROM LOANS WHERE loan_id = ?", (loan_id,))
    conn.commit()
    conn.close()

    loan_service.reload_from_db()
    return jsonify({'message': 'Loan application deleted successfully'}), 200

# Queue API Endpoints
@loan_bp.route('/applications/queue', methods=['GET'])
def get_application_queue():
    """Return incoming applications in FIFO Queue order."""
    queue_list = loan_service.application_queue.to_list()
    return jsonify({
        'count': len(queue_list),
        'queue': queue_list,
        'structure': loan_service.application_queue.to_structure_dict()
    }), 200

@loan_bp.route('/applications/queue', methods=['POST'])
def enqueue_application():
    data = request.get_json() or {}
    return create_loan()

@loan_bp.route('/applications/priority', methods=['GET'])
def get_priority_applications():
    """Return applications ordered by Max-Heap Priority Score."""
    heap_list = loan_service.priority_queue.to_list()
    return jsonify({
        'count': len(heap_list),
        'applications': heap_list,
        'structure': loan_service.priority_queue.to_structure_dict()
    }), 200

@loan_bp.route('/applications/process', methods=['POST'])
def process_next_application():
    """Process (dequeue) next application from FIFO Queue or Priority Heap."""
    mode = request.args.get('mode', 'fifo')
    
    if mode == 'priority':
        app = loan_service.priority_queue.extract_max()
    else:
        app = loan_service.application_queue.dequeue()

    if not app:
        return jsonify({'message': 'Queue is empty. No pending applications to process.'}), 200

    # Auto-approve or assign status based on risk level
    new_status = 'APPROVED' if app['risk_level'] == 'LOW' else ('IN_REVIEW' if app['risk_level'] == 'MEDIUM' else 'REJECTED')
    updated = loan_service.update_loan_status(app['loan_id'], new_status)

    return jsonify({
        'message': f'Application {app["loan_id"]} processed via {mode.upper()}',
        'processed_application': app,
        'new_status': new_status,
        'updated_loan': updated
    }), 200
