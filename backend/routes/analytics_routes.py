from flask import Blueprint, jsonify
from services.analytics_service import AnalyticsService

analytics_bp = Blueprint('analytics', __name__, url_prefix='/api/analytics')

@analytics_bp.route('/dashboard', methods=['GET'])
def get_dashboard_data():
    metrics = AnalyticsService.get_dashboard_metrics()
    return jsonify(metrics), 200

@analytics_bp.route('/risk-distribution', methods=['GET'])
def get_risk_distribution():
    distribution = AnalyticsService.get_risk_distribution()
    return jsonify(distribution), 200

@analytics_bp.route('/loan-trends', methods=['GET'])
def get_loan_trends():
    trends = AnalyticsService.get_loan_trends()
    return jsonify(trends), 200

@analytics_bp.route('/borrower-comparison', methods=['GET'])
def get_borrower_comparison():
    comparison = AnalyticsService.get_borrower_comparison()
    return jsonify(comparison), 200

@analytics_bp.route('/defaults', methods=['GET'])
def get_defaults():
    metrics = AnalyticsService.get_dashboard_metrics()
    return jsonify({
        'default_rate': metrics['default_rate'],
        'repayment_summary': 'Repayment analytics synced with database records.'
    }), 200
