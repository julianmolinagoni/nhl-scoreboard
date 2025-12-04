#!/usr/bin/env python3
import http.server
import socketserver
import webbrowser
import os
import urllib.request
import json
from datetime import datetime, timedelta

PORT = 8000

class NHLProxyHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        super().end_headers()
    
    def do_GET(self):
        if self.path.startswith('/api/nhl'):
            self.handle_nhl_api()
        else:
            super().do_GET()
    
    def handle_nhl_api(self):
        try:
            # Use ESPN API for NHL data (free, no auth required)
            espn_url = 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard'
            
            print(f"Fetching NHL data from ESPN API")
            
            req = urllib.request.Request(espn_url)
            req.add_header('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
            
            with urllib.request.urlopen(req) as response:
                espn_data = json.loads(response.read())
            
            # Convert ESPN format to our expected format
            converted_data = self.convert_espn_to_nhl_format(espn_data)
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(converted_data).encode())
            
        except Exception as e:
            print(f"Error fetching NHL data: {e}")
            self.send_response(500)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            error_response = json.dumps({"error": "Failed to fetch NHL data"})
            self.wfile.write(error_response.encode())
    
    def convert_espn_to_nhl_format(self, espn_data):
        games = []
        
        for event in espn_data.get('events', []):
            competitions = event.get('competitions', [])
            if not competitions:
                continue
                
            competition = competitions[0]
            competitors = competition.get('competitors', [])
            
            if len(competitors) < 2:
                continue
            
            # Find home and away teams
            home_team = next((c for c in competitors if c.get('homeAway') == 'home'), None)
            away_team = next((c for c in competitors if c.get('homeAway') == 'away'), None)
            
            if not home_team or not away_team:
                continue
            
            # Determine game state
            status = competition.get('status', {})
            state_type = status.get('type', {}).get('name', '')
            
            if 'STATUS_SCHEDULED' in state_type:
                game_state = 'FUT'
            elif 'STATUS_IN_PROGRESS' in state_type:
                game_state = 'LIVE'
            else:
                game_state = 'OFF'
            
            game = {
                'gameState': game_state,
                'startTimeUTC': event.get('date'),
                'awayTeam': {
                    'abbrev': away_team.get('team', {}).get('abbreviation', ''),
                    'score': away_team.get('score', 0)
                },
                'homeTeam': {
                    'abbrev': home_team.get('team', {}).get('abbreviation', ''),
                    'score': home_team.get('score', 0)
                },
                'period': status.get('period', 1),
                'clock': {
                    'timeRemaining': status.get('displayClock', '')
                },
                'periodDescriptor': {
                    'periodType': 'REG' if status.get('period', 1) <= 3 else 'OT'
                }
            }
            
            games.append(game)
        
        return {'games': games}

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with socketserver.TCPServer(("", PORT), NHLProxyHandler) as httpd:
        print(f"NHL Scoreboard server running at http://localhost:{PORT}")
        print("Press Ctrl+C to stop the server")
        
        # Only open browser if not in Docker
        if not os.environ.get('DOCKER_CONTAINER'):
            webbrowser.open(f'http://localhost:{PORT}')
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")