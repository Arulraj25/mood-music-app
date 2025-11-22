// API Base URL
const API_BASE_URL = '/api';

// DOM Elements
const moodOptions = document.querySelectorAll('.mood-option');
const languageButtons = document.querySelectorAll('.language-btn');
const currentMoodDisplay = document.getElementById('currentMood');
const moodText = document.getElementById('moodText');
const languageText = document.getElementById('languageText');
const getRecommendationBtn = document.getElementById('getRecommendation');
const musicResult = document.getElementById('musicResult');
const loadingElement = document.getElementById('loading');
const apiStatusElement = document.getElementById('apiStatus');
const loadTopTracksBtn = document.getElementById('loadTopTracks');
const topTracksLoading = document.getElementById('topTracksLoading');
const topTracksResult = document.getElementById('topTracksResult');
const searchBtn = document.getElementById('searchBtn');
const searchQuery = document.getElementById('searchQuery');
const searchResults = document.getElementById('searchResults');

// State
let selectedMood = null;
let selectedLanguage = 'english';

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎵 MoodTunes Spotify App Initialized');
    
    // Mood selection
    moodOptions.forEach(option => {
        option.addEventListener('click', function() {
            selectMood(this.dataset.mood);
        });
    });
    
    // Language selection
    languageButtons.forEach(button => {
        button.addEventListener('click', function() {
            selectLanguage(this.dataset.language);
        });
    });
    
    // Recommendation button
    getRecommendationBtn.addEventListener('click', getMusicRecommendation);
    
    // Top tracks button
    loadTopTracksBtn.addEventListener('click', loadTopTracks);
    
    // Search button
    searchBtn.addEventListener('click', performSearch);
    
    // Enter key for search
    searchQuery.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    
    // Check backend health
    checkBackendHealth();
});

// Check backend and Spotify connection
async function checkBackendHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        
        if (data.spotify_api === 'connected') {
            apiStatusElement.textContent = 'Spotify: Connected ✅';
            apiStatusElement.className = 'api-status connected';
        } else {
            apiStatusElement.textContent = 'Spotify: Disconnected ❌';
            apiStatusElement.className = 'api-status disconnected';
        }
    } catch (error) {
        apiStatusElement.textContent = 'Backend: Offline ❌';
        apiStatusElement.className = 'api-status disconnected';
    }
}

// Select mood
function selectMood(mood) {
    selectedMood = mood;
    
    // Update UI
    moodOptions.forEach(option => {
        option.classList.remove('active');
        if (option.dataset.mood === mood) {
            option.classList.add('active');
        }
    });
    
    // Show selection
    moodText.textContent = mood.charAt(0).toUpperCase() + mood.slice(1);
    currentMoodDisplay.classList.remove('hidden');
    
    // Hide previous result
    musicResult.classList.add('hidden');
}

// Select language
function selectLanguage(language) {
    selectedLanguage = language;
    
    // Update UI
    languageButtons.forEach(button => {
        button.classList.remove('active');
        if (button.dataset.language === language) {
            button.classList.add('active');
        }
    });
    
    languageText.textContent = language === 'tamil' ? 'தமிழ்' : 'English';
}

// Get music recommendation
async function getMusicRecommendation() {
    if (!selectedMood) {
        alert('Please select a mood first!');
        return;
    }
    
    // Show loading
    loadingElement.classList.remove('hidden');
    musicResult.classList.add('hidden');
    
    try {
        const response = await fetch(`${API_BASE_URL}/recommend-music`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                mood: selectedMood,
                language: selectedLanguage
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            displayMusicResult(data.track);
        } else {
            throw new Error(data.error || 'Failed to get recommendation');
        }
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error: ' + error.message);
    } finally {
        loadingElement.classList.add('hidden');
    }
}

// Display music result
function displayMusicResult(track) {
    const duration = track.duration_ms ? Math.floor(track.duration_ms / 60000) + ':' + 
        String(Math.floor((track.duration_ms % 60000) / 1000)).padStart(2, '0') : 'Unknown';
    
    musicResult.innerHTML = `
        <div class="track-header">
            <div class="track-image" style="background-image: url('${track.image || ''}')">
                ${!track.image ? '🎵' : ''}
            </div>
            <div class="track-info">
                <h3>${track.track}</h3>
                <p><strong>Artist:</strong> ${track.artist}</p>
                <p><strong>Album:</strong> ${track.album}</p>
            </div>
        </div>
        <div class="track-meta">
            <p><strong>Duration:</strong> ${duration}</p>
            <p><strong>Popularity:</strong> ${track.popularity || 'N/A'}/100</p>
            <p><strong>Language:</strong> ${track.language || 'Various'}</p>
        </div>
        <div class="track-actions">
            <a href="${track.link}" target="_blank" class="track-link">
                🎧 Listen on Spotify
            </a>
            ${track.preview_url ? `
                <audio controls style="margin-top: 15px; width: 100%;">
                    <source src="${track.preview_url}" type="audio/mpeg">
                    Your browser does not support the audio element.
                </audio>
            ` : ''}
        </div>
    `;
    
    musicResult.classList.remove('hidden');
}

// Load top tracks
async function loadTopTracks() {
    topTracksLoading.classList.remove('hidden');
    topTracksResult.innerHTML = '';
    
    try {
        const response = await fetch(`${API_BASE_URL}/top-tracks`);
        const data = await response.json();
        
        if (response.ok && data.tracks) {
            displayTopTracks(data.tracks);
        } else {
            throw new Error(data.error || 'Failed to load top tracks');
        }
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error: ' + error.message);
    } finally {
        topTracksLoading.classList.add('hidden');
    }
}

// Display top tracks
function displayTopTracks(tracks) {
    if (tracks.length === 0) {
        topTracksResult.innerHTML = '<p>No top tracks found.</p>';
        return;
    }
    
    topTracksResult.innerHTML = tracks.map(track => `
        <div class="track-item">
            <img src="${track.image || ''}" alt="${track.album}" onerror="this.style.display='none'">
            <div class="track-item-content">
                <h4>${track.track}</h4>
                <p>${track.artist}</p>
                <p><small>Album: ${track.album}</small></p>
                <a href="${track.link}" target="_blank" style="color: #1DB954; text-decoration: none; font-size: 0.9rem;">
                    Open in Spotify
                </a>
            </div>
        </div>
    `).join('');
}

// Perform search
async function performSearch() {
    const query = searchQuery.value.trim();
    if (!query) {
        alert('Please enter a search query');
        return;
    }
    
    searchResults.innerHTML = '<div class="loading"><div class="spinner"></div><p>Searching Spotify...</p></div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/search`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.results) {
            displaySearchResults(data.results, query);
        } else {
            throw new Error(data.error || 'Search failed');
        }
        
    } catch (error) {
        console.error('Error:', error);
        searchResults.innerHTML = `<p style="color: var(--energetic); text-align: center;">Error: ${error.message}</p>`;
    }
}

// Display search results
function displaySearchResults(results, query) {
    if (results.length === 0) {
        searchResults.innerHTML = `<p style="text-align: center;">No results found for "${query}"</p>`;
        return;
    }
    
    searchResults.innerHTML = `
        <h4>Found ${results.length} results for "${query}"</h4>
        <div class="tracks-grid">
            ${results.map(track => `
                <div class="track-item">
                    <img src="${track.image || ''}" alt="${track.album}" onerror="this.style.display='none'">
                    <div class="track-item-content">
                        <h4>${track.track}</h4>
                        <p>${track.artist}</p>
                        <p><small>Album: ${track.album}</small></p>
                        <p><small>Popularity: ${track.popularity || 'N/A'}/100</small></p>
                        <a href="${track.link}" target="_blank" style="color: #1DB954; text-decoration: none; font-size: 0.9rem;">
                            Open in Spotify
                        </a>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}
// In the displayMusicResult function, update to show it's live:
function displayMusicResult(track) {
    const duration = track.duration_ms ? Math.floor(track.duration_ms / 60000) + ':' + 
        String(Math.floor((track.duration_ms % 60000) / 1000)).padStart(2, '0') : 'Unknown';
    
    musicResult.innerHTML = `
        <div class="track-header">
            <div class="track-image" style="background-image: url('${track.image || ''}')">
                ${!track.image ? '🎵' : ''}
            </div>
            <div class="track-info">
                <h3>${track.track}</h3>
                <p><strong>Artist:</strong> ${track.artist}</p>
                <p><strong>Album:</strong> ${track.album}</p>
                <div class="live-badge">🔴 LIVE from Spotify</div>
            </div>
        </div>
        <div class="track-meta">
            <p><strong>Duration:</strong> ${duration}</p>
            <p><strong>Popularity:</strong> ${track.popularity || 'N/A'}/100</p>
            <p><strong>Language:</strong> ${track.language || 'Various'}</p>
            ${track.explicit ? '<p><strong>⚠️ Explicit Content</strong></p>' : ''}
        </div>
        <div class="track-actions">
            <a href="${track.link}" target="_blank" class="track-link">
                🎧 Listen on Spotify
            </a>
            ${track.preview_url ? `
                <audio controls style="margin-top: 15px; width: 100%;">
                    <source src="${track.preview_url}" type="audio/mpeg">
                    Your browser does not support the audio element.
                </audio>
            ` : ''}
        </div>
    `;
    
    musicResult.classList.remove('hidden');
}