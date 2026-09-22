
<?php

ini_set('session.use_strict_mode', '1');
session_start();

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

function requireLogin()
{
    if (!isset($_SESSION["user"])) {
        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Authentication required."
        ]);

        exit;
    }

    return $_SESSION["user"];
}

function requireRole($allowedRoles = [])
{
    $user = requireLogin();

    if (!in_array($user["role"], $allowedRoles)) {
        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "You are not authorized to perform this action."
        ]);

        exit;
    }

    return $user;
}