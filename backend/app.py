from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
import base64
import random
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Spotify credentials
CLIENT_ID = os.getenv('SPOTIFY_CLIENT_ID')
CLIENT_SECRET = os.getenv('SPOTIFY_CLIENT_SECRET')

print(f"🔧 Environment check:")
print(f"   CLIENT_ID: {'✅ Set' if CLIENT_ID else '❌ Missing'}")
print(f"   CLIENT_SECRET: {'✅ Set' if CLIENT_SECRET else '❌ Missing'}")

# Cache for the access token
spotify_token = None
token_expiry = None

def get_spotify_token():
    """Get or refresh Spotify access token using client credentials"""
    global spotify_token, token_expiry
    
    if spotify_token and token_expiry and datetime.now().timestamp() < token_expiry:
        return spotify_token
    
    if not CLIENT_ID or not CLIENT_SECRET:
        print("❌ Spotify credentials not configured")
        return None
    
    # Encode client credentials
    auth_string = f"{CLIENT_ID}:{CLIENT_SECRET}"
    auth_bytes = auth_string.encode('utf-8')
    auth_base64 = base64.b64encode(auth_bytes).decode('utf-8')
    
    url = 'https://accounts.spotify.com/api/token'
    headers = {
        'Authorization': f'Basic {auth_base64}',
        'Content-Type': 'application/x-www-form-urlencoded'
    }
    data = {'grant_type': 'client_credentials'}
    
    try:
        print("🔑 Getting Spotify token...")
        response = requests.post(url, headers=headers, data=data, timeout=10)
        
        if response.status_code == 200:
            token_data = response.json()
            spotify_token = token_data['access_token']
            token_expiry = datetime.now().timestamp() + 3300  # 55 minutes
            print("✅ Spotify token obtained")
            return spotify_token
        else:
            print(f"❌ Token request failed: {response.status_code}")
            return None
            
    except Exception as e:
        print(f"❌ Error getting token: {e}")
        return None

def search_spotify_tracks(query, limit=10):
    """Search for tracks on Spotify"""
    token = get_spotify_token()
    if not token:
        return {'error': 'Spotify authentication failed'}
    
    headers = {'Authorization': f'Bearer {token}'}
    search_url = 'https://api.spotify.com/v1/search'
    params = {
        'q': query,
        'type': 'track',
        'limit': limit,
        'market': 'US'
    }
    
    try:
        print(f"🔍 Searching: '{query}'")
        response = requests.get(search_url, headers=headers, params=params, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            tracks = data['tracks']['items']
            
            if not tracks:
                return {'error': f'No tracks found for: {query}'}
            
            formatted_tracks = []
            for item in tracks:
                if item.get('is_playable', True):
                    track = {
                        'track': item['name'],
                        'artist': item['artists'][0]['name'],
                        'album': item['album']['name'],
                        'link': item['external_urls']['spotify'],
                        'preview_url': item.get('preview_url'),
                        'image': item['album']['images'][0]['url'] if item['album']['images'] else None,
                        'popularity': item['popularity'],
                        'language': 'tamil' if 'tamil' in query.lower() else 'english'
                    }
                    formatted_tracks.append(track)
            
            print(f"✅ Found {len(formatted_tracks)} tracks")
            return formatted_tracks
        else:
            return {'error': f'Spotify API error {response.status_code}'}
            
    except Exception as e:
        return {'error': f'Error: {str(e)}'}

def get_mood_recommendations(mood, language='english'):
    """Get music recommendations based on mood"""
    if not CLIENT_ID or not CLIENT_SECRET:
        return {'error': 'Spotify credentials not configured'}
    
    print(f"🎵 Getting {mood} {language} recommendations...")
    
    search_terms = {
        'happy': {
            'english': ['happy', 'upbeat', 'dance pop'],
            'tamil': ['tamil', 'tamil songs']
        },
        'sad': {
            'english': ['sad', 'emotional', 'melancholy'],
            'tamil': ['tamil sad', 'tamil emotional']
        },
        'energetic': {
            'english': ['energy', 'workout', 'motivational'],
            'tamil': ['tamil kuthu', 'tamil beats']
        },
        'stressed': {
            'english': ['calm', 'relaxing', 'peaceful'],
            'tamil': ['tamil slow', 'tamil relax']
        }
    }
    
    terms = search_terms.get(mood, {}).get(language, ['popular songs'])
    all_tracks = []
    
    for term in terms[:2]:
        result = search_spotify_tracks(term, limit=5)
        if isinstance(result, list):
            all_tracks.extend(result)
    
    if not all_tracks:
        return {'error': 'No tracks found. Please try again.'}
    
    # Remove duplicates
    seen = set()
    unique_tracks = []
    for track in all_tracks:
        identifier = (track['track'].lower(), track['artist'].lower())
        if identifier not in seen:
            seen.add(identifier)
            unique_tracks.append(track)
    
    return unique_tracks[:8]

@app.route('/api/recommend-music', methods=['POST'])
def recommend_music():
    """Get music recommendations based on mood"""
    try:
        data = request.get_json()
        mood = data.get('mood', '').lower()
        language = data.get('language', 'english').lower()
        
        if not mood or mood not in ['happy', 'sad', 'energetic', 'stressed']:
            return jsonify({'error': 'Please select a valid mood'}), 400
        
        recommendations = get_mood_recommendations(mood, language)
        
        if isinstance(recommendations, dict) and 'error' in recommendations:
            return jsonify({'error': recommendations['error']}), 500
        
        track_info = random.choice(recommendations)
        
        return jsonify({
            'success': True,
            'mood': mood,
            'language': language,
            'track': track_info,
            'total_options': len(recommendations)
        })
        
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    test_result = search_spotify_tracks('happy', limit=1)
    spotify_status = 'connected' if isinstance(test_result, list) else 'disconnected'
    
    return jsonify({
        'status': 'healthy' if CLIENT_ID and CLIENT_SECRET else 'misconfigured',
        'spotify_api': spotify_status,
        'credentials_configured': bool(CLIENT_ID and CLIENT_SECRET),
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/moods', methods=['GET'])
def get_moods():
    """Get available moods"""
    return jsonify({
        'happy': {'emoji': '😊', 'description': 'Upbeat and cheerful music'},
        'sad': {'emoji': '😢', 'description': 'Emotional and melancholic music'},
        'energetic': {'emoji': '⚡', 'description': 'High-energy motivational tracks'},
        'stressed': {'emoji': '😫', 'description': 'Calming and relaxing music'}
    })

if __name__ == '__main__':
    print("🎵 MoodTunes Spotify Backend Starting...")
    
    if CLIENT_ID and CLIENT_SECRET:
        print("✅ Credentials loaded")
        test_result = search_spotify_tracks('test', limit=1)
        if isinstance(test_result, list):
            print("✅ Spotify API: Connected!")
        else:
            print(f"❌ Spotify API: {test_result.get('error')}")
    else:
        print("❌ Spotify credentials missing!")
    
    print("🌐 Server: http://0.0.0.0:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)