from flask import Blueprint, request, jsonify
from services.loan_service import loan_service

ds_bp = Blueprint('ds', __name__, url_prefix='/api/ds')

# 1. HASH TABLE
@ds_bp.route('/hash-table', methods=['GET'])
def get_hash_table():
    target = request.args.get('target', 'customers')
    ht = loan_service.loan_hash_table if target == 'loans' else loan_service.customer_hash_table
    return jsonify(ht.to_structure_dict()), 200

@ds_bp.route('/hash-table/insert', methods=['POST'])
def ht_insert():
    data = request.get_json() or {}
    key = data.get('key')
    val = data.get('value')
    if not key or not val:
        return jsonify({'error': 'key and value required'}), 400
    inserted = loan_service.customer_hash_table.insert(key, val)
    return jsonify({
        'message': f'Key "{key}" inserted into Hash Table' if inserted else f'Key "{key}" updated in Hash Table',
        'structure': loan_service.customer_hash_table.to_structure_dict()
    }), 200

@ds_bp.route('/hash-table/search', methods=['GET'])
def ht_search():
    key = request.args.get('key')
    if not key:
        return jsonify({'error': 'key query parameter required'}), 400
    val = loan_service.customer_hash_table.search(key)
    return jsonify({'key': key, 'found': val is not None, 'value': val}), 200

@ds_bp.route('/hash-table/delete', methods=['POST'])
def ht_delete():
    data = request.get_json() or {}
    key = data.get('key')
    if not key:
        return jsonify({'error': 'key required'}), 400
    deleted = loan_service.customer_hash_table.delete(key)
    return jsonify({
        'deleted': deleted,
        'message': f'Key "{key}" deleted' if deleted else 'Key not found',
        'structure': loan_service.customer_hash_table.to_structure_dict()
    }), 200

# 2. LINKED LIST
@ds_bp.route('/linked-list/<customer_id>', methods=['GET'])
def get_linked_list(customer_id):
    ll = loan_service.customer_loan_histories.get(customer_id)
    if not ll:
        return jsonify({'customer_id': customer_id, 'size': 0, 'nodes': []}), 200
    return jsonify(ll.to_structure_dict()), 200

# 3. QUEUE
@ds_bp.route('/queue', methods=['GET'])
def get_queue():
    return jsonify(loan_service.application_queue.to_structure_dict()), 200

@ds_bp.route('/queue/enqueue', methods=['POST'])
def queue_enqueue():
    data = request.get_json() or {}
    item = data.get('item', {'applicant_name': 'Demo Applicant', 'loan_amount': 500000, 'status': 'PENDING'})
    loan_service.application_queue.enqueue(item)
    return jsonify({
        'message': 'Item enqueued into FIFO Queue',
        'structure': loan_service.application_queue.to_structure_dict()
    }), 200

@ds_bp.route('/queue/dequeue', methods=['POST'])
def queue_dequeue():
    dequeued = loan_service.application_queue.dequeue()
    return jsonify({
        'dequeued': dequeued,
        'message': 'Front item dequeued from FIFO Queue' if dequeued else 'Queue is empty',
        'structure': loan_service.application_queue.to_structure_dict()
    }), 200

# 4. PRIORITY QUEUE (MAX-HEAP)
@ds_bp.route('/priority-queue', methods=['GET'])
def get_priority_queue():
    return jsonify(loan_service.priority_queue.to_structure_dict()), 200

@ds_bp.route('/priority-queue/insert', methods=['POST'])
def priority_enqueue():
    data = request.get_json() or {}
    item = data.get('item', {'applicant_name': 'Urgent MSME Application', 'loan_amount': 2500000})
    priority = float(data.get('priority', 85.0))
    loan_service.priority_queue.insert(item, priority)
    return jsonify({
        'message': f'Item inserted into Max-Heap with Priority {priority}',
        'structure': loan_service.priority_queue.to_structure_dict()
    }), 200

@ds_bp.route('/priority-queue/extract', methods=['POST'])
def priority_extract():
    extracted = loan_service.priority_queue.extract_max()
    return jsonify({
        'extracted': extracted,
        'message': 'Highest priority application extracted from Max-Heap' if extracted else 'Priority Queue is empty',
        'structure': loan_service.priority_queue.to_structure_dict()
    }), 200

# 5. BINARY SEARCH TREE (BST)
@ds_bp.route('/bst', methods=['GET'])
def get_bst():
    return jsonify(loan_service.customer_bst.to_tree_dict()), 200

@ds_bp.route('/bst/insert', methods=['POST'])
def bst_insert():
    data = request.get_json() or {}
    credit_score = data.get('credit_score')
    customer_data = data.get('customer', {'name': 'BST Test Customer', 'credit_score': credit_score})
    if not credit_score:
        return jsonify({'error': 'credit_score is required'}), 400

    inserted = loan_service.customer_bst.insert(int(credit_score), customer_data)
    return jsonify({
        'inserted': inserted,
        'message': f'Credit Score {credit_score} inserted into BST',
        'tree': loan_service.customer_bst.to_tree_dict()
    }), 200

@ds_bp.route('/bst/search', methods=['GET'])
def bst_search():
    credit_score = request.args.get('credit_score')
    if not credit_score:
        return jsonify({'error': 'credit_score parameter required'}), 400
    res = loan_service.customer_bst.search(int(credit_score))
    return jsonify({
        'credit_score': int(credit_score),
        'found': res is not None,
        'result': res
    }), 200

@ds_bp.route('/bst/delete', methods=['POST'])
def bst_delete():
    data = request.get_json() or {}
    credit_score = data.get('credit_score')
    if not credit_score:
        return jsonify({'error': 'credit_score required'}), 400
    deleted = loan_service.customer_bst.delete(int(credit_score))
    return jsonify({
        'deleted': deleted,
        'message': f'Credit Score {credit_score} deleted from BST' if deleted else 'Score not found in BST',
        'tree': loan_service.customer_bst.to_tree_dict()
    }), 200

# FACULTY DEMO ALL DS SNAPSHOT
@ds_bp.route('/all', methods=['GET'])
def get_all_ds():
    return jsonify({
        'hash_table': loan_service.customer_hash_table.to_structure_dict(),
        'queue': loan_service.application_queue.to_structure_dict(),
        'priority_queue': loan_service.priority_queue.to_structure_dict(),
        'bst': loan_service.customer_bst.to_tree_dict()
    }), 200
