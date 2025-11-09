#!/usr/bin/env python3
"""
Simple HTTP server to run the Volume & Pitch Editor webapp.
Starts a local server and opens the browser automatically.
"""

import http.server
import socketserver
import webbrowser
import os
from pathlib import Path

PORT = 8000
WEBAPP_DIR = Path(__file__).parent / "webapp"

def main():
    print(f"🎵 Volume & Pitch Editor - Starting Server")
    print(f"📁 Serving from: {WEBAPP_DIR}")
    print(f"🌐 URL: http://localhost:{PORT}")
    print(f"\n{'='*50}")
    print(f"Controls:")
    print(f"  Left Hand (Green)  → Pitch Control")
    print(f"  Right Hand (Red)   → Volume Control")
    print(f"{'='*50}\n")
    
    # Change to webapp directory
    os.chdir(WEBAPP_DIR)
    
    # Create handler
    Handler = http.server.SimpleHTTPRequestHandler
    
    # Start server
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"✅ Server running at http://localhost:{PORT}")
        print(f"🎥 Opening browser...")
        
        # Open browser
        webbrowser.open(f"http://localhost:{PORT}")
        
        print(f"\n⚠️  Press Ctrl+C to stop the server\n")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\n👋 Shutting down server...")
            print("✅ Server stopped")

if __name__ == "__main__":
    main()

