<?php
/**
 * ContractorOS database configuration.
 *
 * Local defaults keep the existing XAMPP setup working.
 * Production should provide CONTRACTOROS_DB_HOST, CONTRACTOROS_DB_NAME,
 * CONTRACTOROS_DB_USER and CONTRACTOROS_DB_PASSWORD as server environment
 * variables instead of storing credentials in source control.
 */

$host = getenv('CONTRACTOROS_DB_HOST') ?: 'localhost';
$user = getenv('CONTRACTOROS_DB_USER') ?: 'root';
$password = getenv('CONTRACTOROS_DB_PASSWORD') ?: '';
$database = getenv('CONTRACTOROS_DB_NAME') ?: 'contractoros';

$conn = new mysqli($host, $user, $password, $database);

if ($conn->connect_error) {
    header('Content-Type: application/json; charset=UTF-8');
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed.'
    ]);
    exit;
}

$conn->set_charset('utf8mb4');
