# NHL Live Scoreboard

A real-time NHL scoreboard web application that displays live game scores in a TV broadcast-style interface. Built with vanilla JavaScript and designed for future LED matrix integration.

## Features

- **Real-time NHL scores** with live updates
- **TV-style score bugs** with team logos
- **Carousel mode** for small displays
- **Multi-team filtering** for favorite teams
- **Visual alerts** - red flash for goals, green for periods
- **Goal alarms** showing which team scored
- **Power play indicators** with yellow effects
- **Dark/Light theme toggle** with saved preferences
- **Browser notifications** for goals and period changes
- **Performance metrics** showing API response times
- **Dockerized** for Raspberry Pi deployment

## Demo

Simply open `index.html` in your browser - no server required!

## API Integration

Uses the official NHL API endpoint:
- **Endpoint**: `https://api-web.nhle.com/v1/score/now`
- **No API Key Required** - Public endpoint
- **Real-time Data** - Live scores, game states, and timing information

## Game States

- **Scheduled** - Shows game time and team matchups
- **LIVE** - Real-time scores with period and time remaining
- **Final** - Final scores with overtime/shootout indicators

## Installation

### Local Development
1. Clone the repository: `git clone https://github.com/julianmolinagoni/nhl-scoreboard.git`
2. Run local server: `python server.py`
3. Open `http://localhost:8000`

### Raspberry Pi Deployment
```bash
# Quick setup
curl -fsSL https://raw.githubusercontent.com/julianmolinagoni/nhl-scoreboard/main/pi-setup.sh | bash

# Manual setup
git clone https://github.com/julianmolinagoni/nhl-scoreboard.git
cd nhl-scoreboard
docker-compose up -d
```

## Technical Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Python HTTP server with ESPN API proxy
- **Styling**: CSS Grid, Flexbox, CSS Animations
- **Deployment**: Docker, Docker Compose
- **No Dependencies** - Pure web technologies

## Future Enhancements

- LED matrix display integration
- Historical game data
- Playoff bracket view
- Mobile app version

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License

MIT License - Feel free to use for personal or commercial projects.

---

*Perfect for portfolio demonstrations of REST API integration, responsive design, and real-time data handling.*