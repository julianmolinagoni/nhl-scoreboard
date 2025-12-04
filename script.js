class NHLScoreboard {
    constructor() {
        this.apiUrl = this.getApiUrl(); // Get API endpoint
        this.refreshInterval = null; // Timer for auto-refresh
        this.autoRefreshEnabled = true;
        this.carouselInterval = null; // Timer for carousel mode
        this.currentGameIndex = 0; // Current game in carousel
        this.games = []; // All games data
        this.carouselMode = false;
        this.selectedTeams = new Set(); // Multi-team filter
        this.previousScores = new Map(); // Track score changes
        this.previousPeriods = new Map(); // Track period changes
        this.notificationsEnabled = false; // Browser notifications
        this.apiStartTime = null; // Performance tracking
        
        // ESPN uses different abbreviations than NHL logos
        this.teamLogoMap = {
            'TB': 'TBL',  // Tampa Bay
            'VGK': 'VGK', // Vegas Golden Knights
            'VEG': 'VGK', // Vegas alternate
            'SJ': 'SJS',  // San Jose Sharks
            'LA': 'LAK',  // Los Angeles Kings
            'NJ': 'NJD'   // New Jersey Devils
        };
        
        this.init();
        this.loadSavedTheme(); // Apply saved theme
    }

    getApiUrl() {
        // Proxy handles CORS and date logic (yesterday before noon EST)
        return '/api/nhl';
    }

    getLogoAbbrev(abbrev) {
        // Fix mismatched team abbreviations for logo URLs
        return this.teamLogoMap[abbrev] || abbrev;
    }

    init() {
        this.bindEvents();
        this.loadGames();
        this.startAutoRefresh();
    }

    bindEvents() {
        // Manual refresh button
        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.loadGames();
        });

        // Toggle auto-refresh every 30 seconds
        document.getElementById('auto-refresh').addEventListener('change', (e) => {
            this.autoRefreshEnabled = e.target.checked;
            if (this.autoRefreshEnabled) {
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });

        // Toggle carousel mode (cycles through games)
        document.getElementById('carousel-mode').addEventListener('change', (e) => {
            this.carouselMode = e.target.checked;
            if (this.carouselMode) {
                this.startCarousel();
            } else {
                this.stopCarousel();
                this.renderAllGames(); // Show all games again
            }
        });

        // Multi-team selection dropdown
        document.getElementById('team-filter').addEventListener('change', (e) => {
            const team = e.target.value;
            if (team) {
                // Toggle team selection (add/remove)
                if (this.selectedTeams.has(team)) {
                    this.selectedTeams.delete(team);
                    e.target.selectedIndex = 0; // Reset dropdown
                } else {
                    this.selectedTeams.add(team);
                }
                this.updateTeamFilterDisplay();
                this.filterAndRender();
            }
        });

        // Clear all team filters
        document.getElementById('clear-teams').addEventListener('click', () => {
            this.selectedTeams.clear();
            this.updateTeamFilterDisplay();
            this.filterAndRender();
        });

        // Demo buttons for testing effects
        document.getElementById('demo-score').addEventListener('click', () => {
            this.flashEffect('score'); // Red flash
            // Show goal alarm on first game
            const firstGame = this.games[0];
            if (firstGame) {
                const gameId = `${firstGame.awayTeam.abbrev}@${firstGame.homeTeam.abbrev}`;
                this.showGoalAlarm(gameId, firstGame.awayTeam.abbrev);
            }
        });

        document.getElementById('demo-period').addEventListener('click', () => {
            this.flashEffect('period'); // Green flash
        });

        document.getElementById('demo-powerplay').addEventListener('click', () => {
            this.flashEffect('powerplay'); // Yellow flash
            // Add temp power play indicator to first card
            const container = document.getElementById('games-container');
            const firstCard = container.querySelector('.game-card');
            if (firstCard) {
                firstCard.classList.add('powerplay-active'); // Yellow border
                const powerplayIndicator = document.createElement('div');
                powerplayIndicator.className = 'powerplay-indicator';
                powerplayIndicator.innerHTML = '⚡ TOR Power Play';
                firstCard.appendChild(powerplayIndicator);
                
                // Remove after 5 seconds
                setTimeout(() => {
                    firstCard.classList.remove('powerplay-active');
                    powerplayIndicator.remove();
                }, 5000);
            }
        });

        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Notifications toggle
        document.getElementById('notifications-enabled').addEventListener('change', (e) => {
            if (e.target.checked) {
                this.requestNotificationPermission();
            } else {
                this.notificationsEnabled = false;
            }
        });
    }

    async loadGames() {
        try {
            this.apiStartTime = performance.now(); // Start timing
            const response = await fetch(this.apiUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            
            // Update performance metrics
            const responseTime = Math.round(performance.now() - this.apiStartTime);
            this.updatePerformanceMetrics('Connected', responseTime);
            
            const games = data.games || [];
            console.log(`Found ${games.length} games`);
            
            if (games.length === 0) {
                this.showError('No games found for this date');
                return;
            }
            
            this.checkForChanges(games); // Look for score/period changes
            this.games = games;
            this.populateTeamFilter(); // Update team dropdown
            this.filterAndRender();
            this.updateTimestamp();
        } catch (error) {
            // CORS issues or API down, use demo data
            console.log('API unavailable, showing demo data');
            this.updatePerformanceMetrics('Demo Mode', 0);
            this.loadDemoData();
        }
    }

    filterAndRender() {
        let filteredGames = this.games;
        
        // Filter by selected teams if any
        if (this.selectedTeams.size > 0) {
            filteredGames = this.games.filter(game => 
                this.selectedTeams.has(game.awayTeam.abbrev) || 
                this.selectedTeams.has(game.homeTeam.abbrev)
            );
        }
        
        // Render based on current mode
        if (this.carouselMode) {
            this.renderCarousel(filteredGames); // One game at a time
        } else {
            this.renderAllGames(filteredGames); // Grid view
        }
    }

    renderAllGames(games = this.games) {
        const container = document.getElementById('games-container');
        
        if (games.length === 0) {
            container.innerHTML = '<div class="loading">No games found</div>';
            return;
        }

        const gamesHtml = games.map(game => this.createGameCard(game)).join('');
        container.innerHTML = gamesHtml;
    }

    renderCarousel(games) {
        const container = document.getElementById('games-container');
        
        if (games.length === 0) {
            container.innerHTML = '<div class="loading">No games found</div>';
            return;
        }
        
        // Reset index if we filtered out current game
        if (this.currentGameIndex >= games.length) {
            this.currentGameIndex = 0;
        }
        
        const currentGame = games[this.currentGameIndex];
        const gameHtml = this.createGameCard(currentGame, true); // Larger card
        
        container.innerHTML = `
            <div class="carousel-container">
                ${gameHtml}
                <div class="carousel-indicator">
                    Game ${this.currentGameIndex + 1} of ${games.length}
                </div>
            </div>
        `;
    }

    createGameCard(game, isCarousel = false) {
        const homeTeam = game.homeTeam;
        const awayTeam = game.awayTeam;
        const gameState = this.getGameState(game); // Parse game status
        const cardClass = isCarousel ? 'game-card carousel-card' : 'game-card';
        
        return `
            <div class="${cardClass} ${gameState.cssClass}">
                <div class="game-status">${gameState.status}</div>
                
                <div class="teams-container">
                    <div class="team">
                        <img src="https://assets.nhle.com/logos/nhl/svg/${this.getLogoAbbrev(awayTeam.abbrev)}_light.svg" 
                             alt="${awayTeam.abbrev}" class="team-logo" 
                             onerror="this.style.display='none'">
                        <div class="team-name">${awayTeam.abbrev}</div>
                        <div class="team-score">${gameState.awayScore}</div>
                    </div>
                    
                    <div class="vs-separator">@</div>
                    
                    <div class="team">
                        <img src="https://assets.nhle.com/logos/nhl/svg/${this.getLogoAbbrev(homeTeam.abbrev)}_light.svg" 
                             alt="${homeTeam.abbrev}" class="team-logo" 
                             onerror="this.style.display='none'">
                        <div class="team-name">${homeTeam.abbrev}</div>
                        <div class="team-score">${gameState.homeScore}</div>
                    </div>
                </div>
                
                <div class="game-info">
                    <div class="period-info">${gameState.period}</div>
                    <div class="time-info">${gameState.time}</div>
                </div>
            </div>
        `;
    }

    getGameState(game) {
        const gameState = game.gameState;
        const clock = game.clock || {};
        
        // Future/scheduled games
        if (gameState === 'FUT' || gameState === 'PRE') {
            return {
                status: 'Scheduled',
                cssClass: 'status-scheduled',
                awayScore: '--',
                homeScore: '--',
                period: '',
                time: this.formatGameTime(game.startTimeUTC)
            };
        }
        
        // Live games (including critical/late game)
        if (gameState === 'LIVE' || gameState === 'CRIT') {
            return {
                status: 'LIVE',
                cssClass: 'status-live', // Red pulsing border
                awayScore: game.awayTeam.score || 0,
                homeScore: game.homeTeam.score || 0,
                period: this.formatPeriod(game.period, game.periodDescriptor),
                time: clock.timeRemaining || ''
            };
        }
        
        // Finished games
        return {
            status: 'Final',
            cssClass: 'status-final',
            awayScore: game.awayTeam.score || 0,
            homeScore: game.homeTeam.score || 0,
            period: game.periodDescriptor?.periodType === 'OT' ? 'OT' : 
                   game.periodDescriptor?.periodType === 'SO' ? 'SO' : 'Final',
            time: ''
        };
    }

    formatPeriod(period, periodOrdinal) {
        if (periodOrdinal) {
            return periodOrdinal === 'OT' ? 'Overtime' : 
                   periodOrdinal === 'SO' ? 'Shootout' : periodOrdinal;
        }
        return `${this.getOrdinal(period)} Period`;
    }

    getOrdinal(num) {
        const ordinals = ['', '1st', '2nd', '3rd'];
        return ordinals[num] || `${num}th`;
    }

    formatGameTime(utcTime) {
        if (!utcTime) return '';
        
        const date = new Date(utcTime);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            timeZoneName: 'short'
        });
    }

    loadDemoData() {
        // Add demo indicator to header
        const header = document.querySelector('.header h1');
        header.innerHTML = 'NHL LIVE SCORES <span style="font-size: 0.6em; color: #f39c12;">(DEMO)</span>';
        
        const demoGames = [
            {
                awayTeam: { abbrev: 'TOR', score: 3 },
                homeTeam: { abbrev: 'BOS', score: 2 },
                gameState: 'OFF',
                periodDescriptor: { periodType: 'OT' }
            },
            {
                awayTeam: { abbrev: 'NYR', score: 1 },
                homeTeam: { abbrev: 'MTL', score: 4 },
                gameState: 'LIVE',
                period: 2,
                periodDescriptor: { periodType: 'REG' },
                clock: { timeRemaining: '12:34' }
            },
            {
                awayTeam: { abbrev: 'EDM' },
                homeTeam: { abbrev: 'CGY' },
                gameState: 'FUT',
                startTimeUTC: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
            }
        ];
        
        this.games = demoGames;
        this.populateTeamFilter();
        this.updateTeamFilterDisplay();
        this.filterAndRender();
        this.updateTimestamp();
    }

    updateTimestamp() {
        const now = new Date();
        document.getElementById('timestamp').textContent = now.toLocaleTimeString();
    }

    showError(message) {
        const container = document.getElementById('games-container');
        container.innerHTML = `<div class="loading" style="color: #e74c3c;">${message}</div>`;
    }

    startAutoRefresh() {
        this.stopAutoRefresh();
        if (this.autoRefreshEnabled) {
            this.refreshInterval = setInterval(() => {
                this.loadGames();
            }, 30000); // 30 seconds
        }
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    startCarousel() {
        this.stopCarousel();
        this.currentGameIndex = 0;
        this.filterAndRender();
        
        this.carouselInterval = setInterval(() => {
            const filteredGames = this.getFilteredGames();
            this.currentGameIndex = (this.currentGameIndex + 1) % filteredGames.length;
            this.renderCarousel(filteredGames);
        }, 4000); // Change every 4 seconds
    }

    stopCarousel() {
        if (this.carouselInterval) {
            clearInterval(this.carouselInterval);
            this.carouselInterval = null;
        }
    }

    getFilteredGames() {
        if (this.selectedTeams.size > 0) {
            return this.games.filter(game => 
                this.selectedTeams.has(game.awayTeam.abbrev) || 
                this.selectedTeams.has(game.homeTeam.abbrev)
            );
        }
        return this.games;
    }

    populateTeamFilter() {
        const select = document.getElementById('team-filter');
        const teams = new Set();
        
        this.games.forEach(game => {
            teams.add(game.awayTeam.abbrev);
            teams.add(game.homeTeam.abbrev);
        });
        
        const sortedTeams = Array.from(teams).sort();
        
        select.innerHTML = '<option value="">Select Team</option>' + 
            sortedTeams.map(team => `<option value="${team}">${team}</option>`).join('');
    }

    updateTeamFilterDisplay() {
        const display = document.getElementById('selected-teams');
        if (this.selectedTeams.size === 0) {
            display.textContent = 'All Teams';
        } else {
            display.textContent = Array.from(this.selectedTeams).join(', ');
        }
    }

    checkForChanges(newGames) {
        newGames.forEach(game => {
            const gameId = `${game.awayTeam.abbrev}@${game.homeTeam.abbrev}`;
            const currentScore = `${game.awayTeam.score}-${game.homeTeam.score}`;
            const currentPeriod = game.period || 1;
            
            const previousScore = this.previousScores.get(gameId);
            const previousPeriod = this.previousPeriods.get(gameId);
            
            // Someone scored!
            if (previousScore && previousScore !== currentScore && game.gameState === 'LIVE') {
                this.flashEffect('score'); // Red screen flash
                
                // Figure out which team scored by comparing scores
                const [prevAway, prevHome] = previousScore.split('-').map(Number);
                const scoringTeam = game.awayTeam.score > prevAway ? game.awayTeam.abbrev : game.homeTeam.abbrev;
                this.showGoalAlarm(gameId, scoringTeam); // Show goal alarm
                
                // Send notification
                this.sendNotification(`GOAL! ${scoringTeam} scores!`, `${game.awayTeam.abbrev} ${game.awayTeam.score} - ${game.homeTeam.score} ${game.homeTeam.abbrev}`);
            }
            
            // Period ended or OT started
            if (previousPeriod && previousPeriod !== currentPeriod) {
                this.flashEffect('period'); // Green screen flash
                this.sendNotification('Period Change', `Now in ${this.formatPeriod(currentPeriod)}`);
            }
            
            // Store current values for next comparison
            this.previousScores.set(gameId, currentScore);
            this.previousPeriods.set(gameId, currentPeriod);
        });
    }

    flashEffect(type) {
        const body = document.body;
        let flashClass;
        
        // Different colors for different events
        switch(type) {
            case 'score':
                flashClass = 'flash-score'; // Red
                break;
            case 'period':
                flashClass = 'flash-period'; // Green
                break;
            case 'powerplay':
                flashClass = 'flash-powerplay'; // Yellow
                break;
        }
        
        // Flash the entire screen
        body.classList.add(flashClass);
        setTimeout(() => {
            body.classList.remove(flashClass);
        }, 2000);
    }

    showGoalAlarm(gameId, scoringTeam) {
        // Find which game card this goal belongs to
        const gameCards = document.querySelectorAll('.game-card');
        let targetCard = null;
        
        gameCards.forEach(card => {
            const teams = card.querySelectorAll('.team-name');
            if (teams.length >= 2) {
                const awayTeam = teams[0].textContent;
                const homeTeam = teams[1].textContent;
                if (gameId === `${awayTeam}@${homeTeam}`) {
                    targetCard = card;
                }
            }
        });
        
        if (!targetCard) return;
        
        // Create the goal alarm popup
        const goalAlarm = document.createElement('div');
        goalAlarm.className = 'goal-alarm';
        goalAlarm.innerHTML = `
            <div class="goal-icon">🚨</div>
            <div class="goal-text">GOAL!</div>
            <div class="goal-team">${scoringTeam}</div>
        `;
        
        targetCard.style.position = 'relative'; // For absolute positioning
        targetCard.appendChild(goalAlarm);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (goalAlarm.parentNode) {
                goalAlarm.remove();
            }
        }, 3000);
    }

    toggleTheme() {
        const body = document.body;
        const themeBtn = document.getElementById('theme-toggle');
        
        if (body.classList.contains('light-theme')) {
            body.classList.remove('light-theme');
            themeBtn.textContent = '🌙'; // Moon icon
            localStorage.setItem('theme', 'dark');
        } else {
            body.classList.add('light-theme');
            themeBtn.textContent = '☀️'; // Sun icon
            localStorage.setItem('theme', 'light');
        }
    }

    loadSavedTheme() {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            document.getElementById('theme-toggle').textContent = '☀️';
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            this.notificationsEnabled = permission === 'granted';
            
            if (this.notificationsEnabled) {
                this.sendNotification('Notifications Enabled', 'You\'ll get alerts for goals and period changes');
            }
        }
    }

    sendNotification(title, body) {
        if (this.notificationsEnabled && 'Notification' in window) {
            new Notification(title, {
                body: body,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🏒</text></svg>'
            });
        }
    }

    updatePerformanceMetrics(status, responseTime) {
        document.getElementById('api-status').textContent = `API: ${status}`;
        document.getElementById('response-time').textContent = responseTime > 0 ? `Response: ${responseTime}ms` : 'Response: --';
    }
}

// Initialize the scoreboard when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new NHLScoreboard();
});