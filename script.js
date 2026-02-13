/* script.js - Battleship with Hint System */
const API_URL = 'api/game_logic.php';

let currentGameState = null;

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    loadGameState();
});

/**
 * Fetch the current state from PHP session
 */
async function loadGameState() {
    try {
        const response = await fetch(`${API_URL}?action=get_state`);
        const data = await response.json();
        
        if (data.success) {
            currentGameState = data.full_state;
            updateUI(data.full_state);
        }
    } catch (error) {
        console.error("Error loading game:", error);
    }
}

/**
 * Main UI Orchestrator
 */
function updateUI(gameState) {
    currentGameState = gameState;
    
    const playerBoard = document.getElementById('player-board');
    const computerBoard = document.getElementById('computer-board');

    // Render both grids
    renderGrid(playerBoard, gameState.players.human.grid, false);
    renderGrid(computerBoard, gameState.players.computer.grid, true);

    // Update Status
    document.getElementById('status-msg').innerText = gameState.game_state.replace('_', ' ');
    
    // Update hint count
    if (gameState.players.human.hint_count !== undefined) {
        document.getElementById('hint-count').innerText = gameState.players.human.hint_count;
        const hintBtn = document.getElementById('hint-btn');
        if (gameState.players.human.hint_count <= 0) {
            hintBtn.disabled = true;
            hintBtn.style.opacity = '0.5';
            hintBtn.style.cursor = 'not-allowed';
        }
    }

    // Update instruction
    if (gameState.game_state === 'PLAYER_TURN') {
        document.getElementById('instruction').innerText = "Click on the Enemy Waters to fire!";
    } else if (gameState.game_state === 'GAME_OVER') {
        document.getElementById('instruction').innerText = `Winner: ${gameState.winner.toUpperCase()}!`;
    }
}

/**
 * Render grid cells
 */
function renderGrid(container, gridData, isOpponent) {
    container.innerHTML = '';
    
    gridData.forEach((row, y) => {
        row.forEach((cellStatus, x) => {
            const cell = document.createElement('div');
            cell.className = 'cell';
            
            // Map status to CSS classes
            if (cellStatus === 'HIT') cell.classList.add('hit');
            else if (cellStatus === 'MISS') cell.classList.add('miss');
            else if (cellStatus === 'SHIP') cell.classList.add('ship');

            // Add click handler ONLY to opponent cells
            if (isOpponent) {
                cell.addEventListener('click', () => handleCellClick(x, y, cellStatus));
            }

            container.appendChild(cell);
        });
    });
}

/**
 * Handle cell click - fire shot if valid
 */
function handleCellClick(x, y, cellStatus) {
    if (cellStatus !== 'HIT' && cellStatus !== 'MISS') {
        fireShot(x, y);
    }
}

/**
 * Fire a shot at coordinates
 */
async function fireShot(x, y) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'fire_shot', x, y })
        });

        const data = await response.json();
        if (data.success) {
            updateUI(data.full_state);
            if (data.player_action.sunk) {
                console.log(`You sunk their ${data.player_action.sunk}!`);
            }
        }
    } catch (error) {
        console.error("Fire shot error:", error);
    }
}

/**
 * Use hint to reveal a ship location
 */
async function useHint() {
    const hintCount = parseInt(document.getElementById('hint-count').innerText);
    
    if (hintCount <= 0) {
        alert('No hints remaining!');
        return;
    }
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'get_hint' })
        });

        const data = await response.json();
        
        if (data.success) {
            const hintCell = data.hint;
            
            // Update game state FIRST
            updateUI(data.full_state);
            
            // THEN highlight the hint cell (after re-render)
            setTimeout(() => {
                const computerBoard = document.getElementById('computer-board');
                const cells = computerBoard.querySelectorAll('.cell');
                const index = hintCell.y * 10 + hintCell.x;
                const cell = cells[index];
                
                if (cell) {
                    // Add pulsing animation class
                    cell.style.border = '5px solid #ffd700';
                    cell.style.boxShadow = '0 0 25px #ffd700, inset 0 0 20px #ffeb3b';
                    cell.style.backgroundColor = '#ffeb3b';
                    cell.style.transform = 'scale(1.15)';
                    cell.style.transition = 'all 0.3s ease';
                    cell.style.zIndex = '100';
                    cell.style.position = 'relative';
                    
                    // Add a star marker
                    cell.innerHTML = '⭐';
                    cell.style.fontSize = '24px';
                    
                    // Remove effect after 6 seconds
                    setTimeout(() => {
                        cell.style.border = '';
                        cell.style.boxShadow = '';
                        cell.style.backgroundColor = '';
                        cell.style.transform = '';
                        cell.style.zIndex = '';
                        cell.style.position = '';
                        cell.innerHTML = '';
                        cell.style.fontSize = '';
                    }, 6000);
                }
            }, 100); // Small delay to ensure DOM is ready
            
            alert(`💡 HINT: There's a ship at coordinates (${hintCell.x}, ${hintCell.y})!\n\n⭐ Look for the STAR marker!`);
        } else {
            alert(data.message || 'Hint failed');
        }
    } catch (error) {
        console.error("Hint error:", error);
    }
}

/**
 * Show leaderboard modal
 */
async function showLeaderboard() {
    const modal = document.getElementById('leaderboard-modal');
    const content = document.getElementById('leaderboard-content');
    
    modal.style.display = 'block';
    content.innerHTML = '<p style="text-align: center;">Loading...</p>';
    
    try {
        const response = await fetch(`${API_URL}?action=get_leaderboard`);
        const data = await response.json();
        
        if (data.success && data.leaderboard.length > 0) {
            let html = '<table style="width: 100%; border-collapse: collapse;">';
            html += '<thead><tr style="background: #007bff; color: white;"><th style="padding: 10px;">Rank</th><th>Player</th><th>Wins</th></tr></thead>';
            html += '<tbody>';
            
            data.leaderboard.forEach((entry, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
                html += `<tr style="border-bottom: 1px solid #ddd;">
                    <td style="padding: 10px; text-align: center;">${medal} ${index + 1}</td>
                    <td style="padding: 10px;">${entry.name}</td>
                    <td style="padding: 10px; text-align: center; font-weight: bold;">${entry.wins}</td>
                </tr>`;
            });
            
            html += '</tbody></table>';
            content.innerHTML = html;
        } else {
            content.innerHTML = '<p style="text-align: center; color: #666;">No games won yet. Be the first on the leaderboard!</p>';
        }
    } catch (error) {
        console.error("Leaderboard error:", error);
        content.innerHTML = '<p style="text-align: center; color: red;">Error loading leaderboard</p>';
    }
}

/**
 * Close leaderboard modal
 */
function closeLeaderboard() {
    document.getElementById('leaderboard-modal').style.display = 'none';
}

/**
 * Reset game
 */
async function resetGame() {
    if(confirm("Are you sure you want to clear your progress?")) {
        await fetch('api/game_logic.php?action=reset');
        location.reload();
    }
}
