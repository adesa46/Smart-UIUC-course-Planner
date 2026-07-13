#!/usr/bin/env python3
"""
Entry point for the UIUC Course API server.
"""
import os

from dotenv import load_dotenv

load_dotenv()
from app.server import app

if __name__ == '__main__':
    print("Starting UIUC Course API...")
    app.run(
        host=os.environ.get('HOST', '127.0.0.1'),
        port=int(os.environ.get('PORT', '5000')),
        debug=os.environ.get('FLASK_DEBUG', '').lower() in ('1', 'true', 'yes'),
    )
