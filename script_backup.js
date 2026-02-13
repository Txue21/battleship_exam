/* script.js */
const API_URL = 'api/game_logic.php';

// Global state - MUST initialize before any other code runs
window.sonarMode = false;
let currentGameState = null;

console.log('Script loaded. Initial sonar mode:', window.sonarMode);

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, loading game state...');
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
        } else {
            document.getElementById('status-msg').innerText = "Ready to start?";
            document.getElementById('instruction').innerText = "Place your ships to begin.";
        }
    } catch (error) {
        console.error("Error loading game:", error);
    }
}

/**
 * Re-render the current game state (useful after toggling modes)
 */
function rerenderGame() {
    console.log('rerenderGame called, currentGameState:', currentGameState ? 'exists' : 'null');
    if (currentGameState) {
        updateUI(currentGameState);
    } else {
        console.warn('No current game state to render');
    }
}

/**
 * Main UI Orchestrator
 */
function updateUI(gameState) {
    currentGameState = gameState;
    
    console.log('📊 updateUI called');
    
    const playerBoard = document.getElementById('player-board');
    const computerBoard = document.getElementById('computer-board');
    
    console.log('Player board element:', playerBoard);
    console.log('Computer board element:', computerBoard);

    // Render both grids
    renderGrid(playerBoard, gameState.players.human.grid, false);
    renderGrid(computerBoard, gameState.players.computer.grid, true);
    
    console.log('After rendering:');
    console.log('- Player board children:', playerBoard.children.length);
    console.log('- Computer board children:', computerBoard.children.length);

    // Update Status Message
    const statusMsg = document.getElementById('status-msg');
    const instruction = document.getElementById('instruction');
    const state = gameState.game_state;

    statusMsg.innerText = state.replace('_', ' ');

    // Update sonar count
    const sonarCount = document.getElementById('sonar-count');
    const sonarBtn = document.getElementById('sonar-btn');
    if (sonarCount && gameState.players.human.sonar_count !== undefined) {
        sonarCount.innerText = gameState.players.human.sonar_count;
        
        // Disable sonar button if no charges left
        if (sonarBtn) {
            if (gameState.players.human.sonar_count <= 0) {
                sonarBtn.disabled = true;
                sonarBtn.style.opacity = '0.5';
                sonarBtn.style.cursor = 'not-allowed';
            } else {
                sonarBtn.disabled = false;
                sonarBtn.style.opacity = '1';
                sonarBtn.style.cursor = 'pointer';
            }
        }
    }

    if (state === 'PLAYER_TURN') {
        instruction.innerText = "Click on the Enemy Waters to fire!";
        computerBoard.classList.add('my-turn');
    } else if (state === 'GAME_OVER') {
        instruction.innerText = `Winner: ${gameState.winner.toUpperCase()}!`;
        computerBoard.classList.remove('my-turn');
    } else if (state === 'SETUP') {
        instruction.innerText = "Deployment Phase: Place your fleet.";
    }
    
    console.log('✓ updateUI complete');
}

/**
 * Logic for drawing cells and adding click listeners
 */
function renderGrid(container, gridData, isOpponent) {
    console.log('renderGrid called, isOpponent:', isOpponent, 'sonarMode:', window.sonarMode);
    container.innerHTML = '';
    
    let clickableCount = 0;
    
    gridData.forEach((row, y) => {
        row.forEach((cellStatus, x) => {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.x = x;
            cell.dataset.y = y;
            cell.dataset.isOpponent = isOpponent;
            
            // Ensure cells can receive clicks
            cell.style.pointerEvents = 'auto';
            cell.style.minWidth = '40px';
            cell.style.minHeight = '40px';
            
            // Map the server string to CSS classes
            if (cellStatus === 'HIT') cell.classList.add('hit');
            else if (cellStatus === 'MISS') cell.classList.add('miss');
            else if (cellStatus === 'SHIP') cell.classList.add('ship');

            // Add click handler to ALL opponent cells
            if (isOpponent) {
                clickableCount++;
                
                // Add hover effect to verify mouse events work
                cell.onmouseenter = function() {
                    console.log('🖱️ Mouse entered cell', x, y);
                    cell.style.opacity = '0.8';
                };
                cell.onmouseleave = function() {
                    cell.style.opacity = '1';
                };
                
                // SIMPLE direct assignment - this MUST work
                cell.onclick = function(e) {
                    console.log('✅ ONCLICK FIRED for cell', x, y, '| sonarMode:', window.sonarMode);
                    
                    // Check if sonar mode is active (true or truthy)
                    if (window.sonarMode) {
                        console.log('>>> SONAR MODE: Calling handleSonarScan');
                        if (window.handleSonarScan) {
                            window.handleSonarScan(x, y);
                        } else {
                            console.error('handleSonarScan not found!');
                        }
                    } else if (cellStatus !== 'HIT' && cellStatus !== 'MISS') {
                        console.log('>>> FIRE MODE: Calling handlePlayerShot');
                        if (window.handlePlayerShot) {
                            window.handlePlayerShot(x, y);
                        } else {
                            console.error('handlePlayerShot not found!');
                        }
                    } else {
                        console.log('>>> Cell already fired upon, ignoring');
                    }
                };
                
                // Update cursor based on current mode and cell status
                if (window.sonarMode === true) {
                    cell.style.cursor = 'crosshair';
                } else if (cellStatus !== 'HIT' && cellStatus !== 'MISS') {
                    cell.style.cursor = 'pointer';
                } else {
                    cell.style.cursor = 'not-allowed';
                }
            }

            container.appendChild(cell);
        });
    });
    
    if (isOpponent) {
        console.log(`✓ Added onclick handlers to ${clickableCount} opponent cells`);
        alert(`DEBUG: Created ${clickableCount} enemy cells with onclick handlers. Check console for details.`);
        
        // Verify cells are actually clickable
        setTimeout(() => {
            const cells = container.querySelectorAll('.cell');
            console.log(`Verification: Found ${cells.length} cells in DOM`);
            if (cells.length > 0) {
                const testCell = cells[50]; // Middle cell
                console.log('Test cell (middle) properties:', {
                    hasOnclick: !!testCell.onclick,
                    hasOnmouseenter: !!testCell.onmouseenter,
                    cursor: testCell.style.cursor,
                    pointerEvents: getComputedStyle(testCell).pointerEvents,
                    width: testCell.offsetWidth,
                    height: testCell.offsetHeight,
                    display: getComputedStyle(testCell).display,
                    visibility: getComputedStyle(testCell).visibility,
                    zIndex: getComputedStyle(testCell).zIndex
                });
                
                // Try to manually trigger the click
                console.log('Attempting to programmatically click middle cell...');
                if (testCell.onclick) {
                    testCell.click();
                } else {
                    console.error('❌ Middle cell has NO onclick handler!');
                }
            }
        }, 500);
    }
}

/**
 * Handle user clicking a coordinate
 */
async function handlePlayerShot(x, y) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'fire_shot', x, y })
        });

        const data = await response.json();
        if (data.success) {
            updateUI(data.full_state);
            
            // Log what happened in the console for debugging
            if (data.player_action.sunk) {
                console.log(`You sunk their ${data.player_action.sunk}!`);
            }
        } else {
            console.warn(data.message);
        }
    } catch (error) {
        console.error("Fetch error:", error);
    }
}

/**
 * Handle sonar scan usage
 */
async function handleSonarScan(x, y) {
    console.log(`Attempting sonar scan at (${x}, ${y})`);
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'use_sonar', x, y })
        });

        const data = await response.json();
        console.log('Sonar response:', data);
        
        if (data.success) {
            // Turn off sonar mode
            window.sonarMode = false;
            const indicator = document.getElementById('sonar-mode-indicator');
            const btn = document.getElementById('sonar-btn');
            indicator.style.display = 'none';
            btn.style.background = '#17a2b8';
            btn.style.fontWeight = 'normal';
            
            // Display sonar results visually
            displaySonarResults(data.sonar_results);
            
            // Update UI with new state
            updateUI(data.full_state);
            
            console.log(`Sonar scan complete. ${data.remaining} scans remaining.`);
        } else {
            alert(data.message);
            console.warn('Sonar failed:', data.message);
        }
    } catch (error) {
        console.error("Sonar error:", error);
    }
}

// Make functions globally accessible
window.handleSonarScan = handleSonarScan;
window.handlePlayerShot = handlePlayerShot;
window.rerenderGame = rerenderGame;
window.loadGameState = loadGameState;

console.log('All functions exposed on window object');

/**
 * Visually highlight sonar scan results
 */
function displaySonarResults(results) {
    const computerBoard = document.getElementById('computer-board');
    const cells = computerBoard.querySelectorAll('.cell');
    
    console.log('=== DISPLAYING SONAR RESULTS ===');
    console.log('Total cells scanned:', results.length);
    console.log('Results:', results);
    
    let shipsFound = 0;
    
    results.forEach(result => {
        const index = result.y * 10 + result.x;
        const cell = cells[index];
        
        console.log(`Cell (${result.x}, ${result.y}): status=${result.status}, index=${index}`);
        
        if (cell) {
            // First, add a visual indicator to show this cell was scanned
            cell.style.position = 'relative';
            
            if (result.status === 'SHIP' || result.status === 'HIT') {
                // SHIP DETECTED - bright blue glow
                shipsFound++;
                cell.style.border = '4px solid #00ffff';
                cell.style.boxShadow = '0 0 15px #00ffff, inset 0 0 10px #00ffff';
                cell.style.backgroundColor = '#17a2b8';
                
                // Add a temporary "SHIP!" indicator
                const indicator = document.createElement('div');
                indicator.textContent = '⚓';
                indicator.style.cssText = 'position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); font-size:20px; z-index:10;';
                cell.appendChild(indicator);
                
                setTimeout(() => {
                    cell.style.border = '';
                    cell.style.boxShadow = '';
                    cell.style.backgroundColor = '';
                    if (indicator.parentNode) indicator.remove();
                }, 5000);
            } else {
                // EMPTY CELL - gray border to show it was scanned
                cell.style.border = '3px solid #6c757d';
                cell.style.backgroundColor = '#e9ecef';
                setTimeout(() => {
                    cell.style.border = '';
                    cell.style.backgroundColor = '';
                }, 3000);
            }
        } else {
            console.warn(`Cell at index ${index} not found!`);
        }
    });
    
    // Show alert with results
    const message = `📡 SONAR SCAN COMPLETE!\n\nScanned ${results.length} cells\n🎯 Ships detected: ${shipsFound}\n💧 Empty water: ${results.length - shipsFound}`;
    alert(message);
}