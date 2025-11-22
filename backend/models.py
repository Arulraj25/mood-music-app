from pymongo import MongoClient
from datetime import datetime
import os

# MongoDB connection - using local MongoDB
client = MongoClient('mongodb://localhost:27017/')
db = client['mood_music_app']
mood_collection = db['mood_entries']

def init_db():
    # Create index on timestamp for faster queries
    mood_collection.create_index('timestamp')
    print("Database initialized successfully")

def save_mood_entry(mood, track, artist):
    entry = {
        'mood': mood,
        'track': track,
        'artist': artist,
        'timestamp': datetime.now()
    }
    result = mood_collection.insert_one(entry)
    return result.inserted_id

def get_mood_history(limit=20):
    entries = mood_collection.find().sort('timestamp', -1).limit(limit)
    
    history = []
    for entry in entries:
        history.append({
            'mood': entry['mood'],
            'track': entry['track'],
            'artist': entry['artist'],
            'timestamp': entry['timestamp'].isoformat()
        })
    
    return history