BATTLESHIP EXAM - README
========================

INSTALLATION:
-------------
1. Extract "battleship_exam" folder to: C:\xampp\htdocs\
2. Start Apache from XAMPP Control Panel
3. Open browser: http://localhost/battleship_exam/

EXACT URL:
----------
http://localhost/battleship_exam/

FEATURES IMPLEMENTED:
---------------------
Feature 1: Global Leaderboard (PERSISTENT - JSON)
- Tracks wins across all games
- File: api/leaderboard.json (auto-created)
- Persists across browser refresh and Apache restart
- Click "View Leaderboard" button to see

Feature 2: Hint System (STATE REASONING)
- Reveals ONE random ship location per game
- Limited to 1 hint per game  
- Tracked in PHP session (hint_count)
- Click "Get Hint" button to use

TESTING:
--------
1. Play game and win/lose
2. View leaderboard - data persists after refresh
3. Use hint button - reveals 1 ship location
4. Restart Apache - leaderboard still exists

NO MYSQL REQUIRED - Uses JSON file storage
