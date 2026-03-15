# backend/database.py

import os
from dotenv import load_dotenv
import psycopg2

load_dotenv()

def get_connection():
    conn = psycopg2.connect(
        host     = os.getenv("DB_HOST",     "localhost"),
        database = os.getenv("DB_NAME",     "hospital_db"),
        user     = os.getenv("DB_USER",     "postgres"),
        password = os.getenv("DB_PASSWORD", "password"),
    )
    return conn