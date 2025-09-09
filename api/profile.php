<?php
/**
 * PathFinder Profile Management API
 * Handles user profile operations - Compatible with existing session system
 */

session_start();
require_once '../config/database.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Check if user is logged in using existing session functions
if (!isUser()) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$userId = getSession('user_id');

// Get action from request
$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'get':
        try {
            // Fetch fresh user profile data from database
            $user = fetchOne("SELECT full_name, email, phone FROM users WHERE id = ?", [$userId]);
            
            if ($user) {
                echo json_encode(['success' => true, 'user' => $user]);
            } else {
                echo json_encode(['success' => false, 'message' => 'User not found']);
            }
        } catch (Exception $e) {
            error_log("Profile fetch error: " . $e->getMessage());
            echo json_encode(['success' => false, 'message' => 'Failed to fetch profile']);
        }
        break;

    case 'update':
        try {
            $fullName = sanitizeInput($_POST['fullName'] ?? '');
            $email = sanitizeInput($_POST['email'] ?? '');
            $phone = sanitizeInput($_POST['phone'] ?? '');
            $newPassword = $_POST['newPassword'] ?? '';

            // Validate inputs
            if (empty($fullName) || empty($email)) {
                echo json_encode(['success' => false, 'message' => 'Full name and email are required']);
                exit;
            }

            if (!isValidEmail($email)) {
                echo json_encode(['success' => false, 'message' => 'Invalid email format']);
                exit;
            }

            // Check if email already exists for another user
            $existingUser = fetchOne("SELECT id FROM users WHERE email = ? AND id != ?", [$email, $userId]);
            
            if ($existingUser) {
                echo json_encode(['success' => false, 'message' => 'Email already exists']);
                exit;
            }

            // Update query based on whether password is being changed
            if (!empty($newPassword)) {
                $hashedPassword = hashPassword($newPassword);
                $stmt = executeQuery(
                    "UPDATE users SET full_name = ?, email = ?, phone = ?, password = ? WHERE id = ?",
                    [$fullName, $email, $phone, $hashedPassword, $userId]
                );
            } else {
                $stmt = executeQuery(
                    "UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?",
                    [$fullName, $email, $phone, $userId]
                );
            }

            if ($stmt && $stmt->rowCount() > 0) {
                // Update session variables with new data using existing functions
                setSession('user_name', $fullName);
                setSession('user_email', $email);
                
                echo json_encode(['success' => true, 'message' => 'Profile updated successfully']);
            } else {
                echo json_encode(['success' => false, 'message' => 'No changes made or update failed']);
            }
        } catch (Exception $e) {
            error_log("Profile update error: " . $e->getMessage());
            echo json_encode(['success' => false, 'message' => 'Database error while updating profile']);
        }
        break;

    case 'delete':
        try {
            // Get database connection
            $conn = getDB();
            
            // Start transaction
            $conn->beginTransaction();
            
            // Delete user's applications first (to maintain referential integrity)
            executeQuery("DELETE FROM applications WHERE user_id = ?", [$userId]);
            
            // Delete user account
            $stmt = executeQuery("DELETE FROM users WHERE id = ?", [$userId]);
            
            if ($stmt && $stmt->rowCount() > 0) {
                $conn->commit();
                
                // Use existing session destruction function
                destroySession();
                
                echo json_encode(['success' => true, 'message' => 'Account deleted successfully']);
            } else {
                $conn->rollback();
                echo json_encode(['success' => false, 'message' => 'Failed to delete account']);
            }
        } catch (Exception $e) {
            if (isset($conn)) {
                $conn->rollback();
            }
            error_log("Account deletion error: " . $e->getMessage());
            echo json_encode(['success' => false, 'message' => 'Database error while deleting account']);
        }
        break;

    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
        break;
}
?>