<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(200); exit; }

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only POST method is allowed"
    ]);

    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data"
    ]);

    exit;
}

$contract_number = trim($data["contract_number"] ?? "");
$client_name = trim($data["client_name"] ?? "");
$contract_type = trim($data["contract_type"] ?? "Vehicle Transportation");
$start_date = $data["start_date"] ?? "";
$end_date = $data["end_date"] ?? "";
$vehicle_count = intval($data["vehicle_count"] ?? 0);
$rate_type = $data["rate_type"] ?? "per_km";
$rate = floatval($data["rate"] ?? 0);
$fuel_condition = trim($data["fuel_condition"] ?? "");
$description = trim($data["description"] ?? "");

if (
    empty($contract_number) ||
    empty($client_name) ||
    empty($start_date) ||
    empty($end_date)
) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Contract number, client name, start date and end date are required"
    ]);

    exit;
}

if ($end_date < $start_date) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "End date cannot be before start date"
    ]);

    exit;
}

$check = $conn->prepare(
    "SELECT id FROM contracts WHERE contract_number = ? AND company_id = $companyId"
);

$check->bind_param("s", $contract_number);
$check->execute();

$result = $check->get_result();

if ($result->num_rows > 0) {
    http_response_code(409);

    echo json_encode([
        "success" => false,
        "message" => "Contract number already exists"
    ]);

    $check->close();
    $conn->close();

    exit;
}

$check->close();

$sql = "INSERT INTO contracts
(
    company_id,
            contract_number,
    client_name,
    contract_type,
    start_date,
    end_date,
    vehicle_count,
    rate_type,
    rate,
    fuel_condition,
    description
)
VALUES ($companyId, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare SQL statement"
    ]);

    exit;
}

$stmt->bind_param(
    "sssssisdss",
    $contract_number,
    $client_name,
    $contract_type,
    $start_date,
    $end_date,
    $vehicle_count,
    $rate_type,
    $rate,
    $fuel_condition,
    $description
);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Contract created successfully",
        "contract_id" => $stmt->insert_id
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to create contract",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();

?>