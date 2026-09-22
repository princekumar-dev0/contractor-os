<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// Handle OPTIONS request
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Database connection
require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

// Only GET allowed
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET method is allowed"
    ]);

    exit;
}

// Get maintenance records
$sql = "
    SELECT *
    FROM maintenance
    WHERE company_id = $companyId ORDER BY id DESC
";

$result = $conn->query($sql);

// Check query
if (!$result) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to fetch maintenance records",
        "error" => $conn->error
    ]);

    $conn->close();
    exit;
}

// Store records
$maintenance = [];

while ($row = $result->fetch_assoc()) {
    $maintenance[] = $row;
}

// Success response
echo json_encode([
    "success" => true,
    "count" => count($maintenance),
    "maintenance" => $maintenance
]);

$conn->close();

?>