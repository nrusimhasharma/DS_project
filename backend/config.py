import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DB_DIR = os.path.join(BASE_DIR, '..', 'database')
os.makedirs(DB_DIR, exist_ok=True)

DB_PATH = os.path.join(DB_DIR, 'finsight.db')

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'finsight-super-secret-key-2026'
    DATABASE_PATH = DB_PATH
