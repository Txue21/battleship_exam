<?php
session_start();
require_once 'utils.php';

header('Content-Type: application/json');

// Get the raw POST data
$input = json_decode(file_get_contents('php://input'), true);
// Determine action from GET (for state/reset) or POST (for firing/placing)
$action = $_GET['action'] ?? ($input['action'] ?? null);

// Initialize session if it doesn't exist
if (!isset($_SESSION['battleship'])) {
    $_SESSION['battleship'] = initializeGame();
}

$response = ['success' => false, 'message' => 'Invalid Action'];

switch ($action) {
    case 'get_state':
        $response = [
            'success' => true, 
            'full_state' => getSanitizedState($_SESSION['battleship'])
        ];
        break;

    case 'fire_shot':
        if ($_SESSION['battleship']['game_state'] !== 'PLAYER_TURN') {
            $response['message'] = "It's not your turn!";
        } else {
            $x = $input['x'];
            $y = $input['y'];
            
            // 1. Process Player Shot
            $playerRes = processShot('computer', $x, $y);
            
            // 2. Process Computer Turn (if game didn't end)
            $cpuRes = null;
            if ($_SESSION['battleship']['game_state'] !== 'GAME_OVER') {
                $cpuRes = runComputerTurn();
            }

            $response = [
                'success' => true,
                'player_action' => $playerRes,
                'computer_action' => $cpuRes,
                'full_state' => getSanitizedState($_SESSION['battleship'])
            ];
        }
        break;

    case 'get_leaderboard':
        $filename = __DIR__ . '/leaderboard.json';
        $data = [];
        if (file_exists($filename)) {
            $data = json_decode(file_get_contents($filename), true) ?: [];
        }
        $response = [
            'success' => true,
            'leaderboard' => $data
        ];
        break;

    case 'reset':
        session_destroy();
        session_start();
        $_SESSION['battleship'] = initializeGame();
        $response = ['success' => true];
        break;

    case 'get_hint':
        $human = &$_SESSION['battleship']['players']['human'];
        
        // Check if the player has hints left
        if ($human['hint_count'] <= 0) {
            $response = ['success' => false, 'message' => "No hints remaining!"];
        } 
        // Ensure it is the player's turn
        else if ($_SESSION['battleship']['game_state'] !== 'PLAYER_TURN') {
            $response = ['success' => false, 'message' => "You can only use hints on your turn!"];
        } 
        else {
            // Get a random ship location
            $hintCell = getHint();
            
            if ($hintCell) {
                $human['hint_count']--;
                $response = [
                    'success' => true,
                    'hint' => $hintCell,
                    'remaining' => $human['hint_count'],
                    'full_state' => getSanitizedState($_SESSION['battleship'])
                ];
            } else {
                $response = ['success' => false, 'message' => "No ships left to reveal!"];
            }
        }
        break;
}

echo json_encode($response);