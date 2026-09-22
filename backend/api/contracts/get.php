<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(200); exit; }

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant'], $ctx);


require_once __DIR__ . "/../config/db.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET method is allowed"
    ]);

    exit;
}

$id = intval($_GET["id"] ?? 0);

if ($id <= 0) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Valid contract ID is required"
    ]);

    exit;
}

$stmt = $conn->prepare(
    "SELECT
        id,
        contract_number,
        client_name,
        contract_type,
        start_date,
        end_date,
        vehicle_count,
        rate_type,
        rate,
        fuel_condition,
        description,
        status,
        created_at
     FROM contracts
     WHERE id = ? AND company_id = $companyId"
);

$stmt->bind_param("i", $id);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Contract not found"
    ]);

    exit;
}

$contract = $result->fetch_assoc();

echo json_encode([
    "success" => true,
    "contract" => $contract
]);

$stmt->close();
$conn->close();

?>