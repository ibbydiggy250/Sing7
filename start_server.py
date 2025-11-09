#!/usr/bin/env python3
"""Ultra-simple HTTP server - guaranteed to work!"""

import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

# Configuration
PORT = 8000
WEBAPP_DIR = os.path.join(os.path.dirname(__file__), 'webapp')

def run_server():
    # Change to webapp directory
    os.chdir(WEBAPP_DIR)
    
    # Create server
    server = HTTPServer(('localhost', PORT), SimpleHTTPRequestHandler)
    
    print("="*60)
    print("  🎵 VOLUME & PITCH EDITOR - Hand Control")
    print("="*60)
    print(f"\n✅ Server running!")
    print(f"📍 URL: http://localhost:{PORT}")
    print(f"📁 Serving: {WEBAPP_DIR}")
    print("\n🎮 Controls:")
    print("   • Left Hand (Green)  → Pitch")
    print("   • Right Hand (Red)   → Volume")
    print("\n⚠️  Press Ctrl+C to stop\n")
    print("="*60)
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n\n🛑 Stopping server...")
        server.shutdown()
        print("✅ Done!\n")

if __name__ == '__main__':
    run_server()

