#!/usr/bin/env python3
"""
Entry point for the UIUC Course API server.
"""
from app.server import app

if __name__ == '__main__':
    print("Starting UIUC Course API...")
    app.run(debug=True, port=5000)
