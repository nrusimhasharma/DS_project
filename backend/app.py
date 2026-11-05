from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
import os
import sys

# Ensure backend folder is in python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import Config
from database import init_db
from services.loan_service import loan_service

from routes.auth_routes import auth_bp
from routes.customer_routes import customer_bp
from routes.loan_routes import loan_bp
from routes.risk_routes import risk_bp
from routes.analytics_routes import analytics_bp
from routes.ds_routes import ds_bp

frontend_folder = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))

app = Flask(__name__, static_folder=frontend_folder, static_url_path='')
app.config.from_object(Config)
CORS(app)

# Register REST API Blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(customer_bp)
app.register_blueprint(loan_bp)
app.register_blueprint(risk_bp)
app.register_blueprint(analytics_bp)
app.register_blueprint(ds_bp)

# Frontend Static File Serving
@app.route('/')
def serve_index():
    return send_from_directory(frontend_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join(frontend_folder, path)):
        return send_from_directory(frontend_folder, path)
    return send_from_directory(frontend_folder, 'index.html')

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Resource or endpoint not found'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'error': 'Internal server error', 'details': str(e)}), 500

def initialize_app():
    print("[FinSight] Initializing Database Schema...")
    init_db()
    print("[FinSight] Loading records into custom Data Structures...")
    loan_service.reload_from_db()
    print(f"[FinSight] Backend initialization complete! ({loan_service.customer_hash_table.size} customers, {loan_service.loan_hash_table.size} loans loaded into memory DS)")

if __name__ == '__main__':
    initialize_app()
    print("[FinSight] Starting Flask Server on http://127.0.0.1:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
