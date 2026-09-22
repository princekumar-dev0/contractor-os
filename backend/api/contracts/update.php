<?php

// ============================================================
// CORS
// ============================================================

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Methods: PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

// ============================================================
// HANDLE PREFLIGHT REQUEST
// ============================================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

// ============================================================
// ONLY PUT ALLOWED
// ============================================================

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only PUT method is allowed."
    ]);

    exit();
}

// ============================================================
// DATABASE
// ============================================================

// CHANGE THIS REQUIRE PATH IF YOUR DB FILE IS DIFFERENT
require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

// ============================================================
// READ JSON BODY
// ============================================================

$input = json_decode(
    file_get_contents("php://input"),
    true
);

// ============================================================
// CHECK JSON
// ============================================================

if (!is_array($input)) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON request."
    ]);

    exit();
}

// ============================================================
// GET ID
// ============================================================

$id = isset($input["id"])
    ? (int)$input["id"]
    : 0;

if ($id <= 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Valid contract ID is required."
    ]);

    exit();
}

// ============================================================
// GET DATA
// ============================================================

$contract_number =
    trim($input["contract_number"] ?? "");

$client_name =
    trim($input["client_name"] ?? "");

$contract_type =
    trim($input["contract_type"] ?? "Vehicle Transportation");

$start_date =
    trim($input["start_date"] ?? "");

$end_date =
    trim($input["end_date"] ?? "");

$vehicle_count =
    isset($input["vehicle_count"])
        ? (int)$input["vehicle_count"]
        : 0;

$rate_type =
    trim($input["rate_type"] ?? "per_km");

$rate =
    isset($input["rate"])
        ? (float)$input["rate"]
        : 0;

$fuel_condition =
    trim($input["fuel_condition"] ?? "");

$description =
    trim($input["description"] ?? "");

// ============================================================
// VALIDATION
// ============================================================

if ($contract_number === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Contract number is required."
    ]);

    exit();
}

if ($client_name === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Client name is required."
    ]);

    exit();
}

if ($start_date === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Start date is required."
    ]);

    exit();
}

if ($end_date === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "End date is required."
    ]);

    exit();
}

if ($end_date < $start_date) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "End date cannot be before start date."
    ]);

    exit();
}

if ($vehicle_count < 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle count cannot be negative."
    ]);

    exit();
}

if ($rate < 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Rate cannot be negative."
    ]);

    exit();
}

// ============================================================
// CHECK CONTRACT EXISTS
// ============================================================

$checkSql = "
    SELECT id
    FROM contracts
    WHERE id = ? AND company_id = $companyId
    LIMIT 1
";

$checkStmt = $conn->prepare($checkSql);

if (!$checkStmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Database prepare error."
    ]);

    exit();
}

$checkStmt->bind_param(
    "i",
    $id
);

$checkStmt->execute();

$result = $checkStmt->get_result();

if ($result->num_rows === 0) {

    $checkStmt->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Contract not found."
    ]);

    exit();
}

$checkStmt->close();

// ============================================================
// UPDATE CONTRACT
// ============================================================

$sql = "
    UPDATE contracts
    SET
        contract_number = ?,
        client_name = ?,
        contract_type = ?,
        start_date = ?,
        end_date = ?,
        vehicle_count = ?,
        rate_type = ?,
        rate = ?,
        fuel_condition = ?,
        description = ?
    WHERE id = ? AND company_id = $companyId
";

$stmt = $conn->prepare($sql);

if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare update query.",
        "error" => $conn->error
    ]);

    exit();
}

// ============================================================
// BIND PARAMETERS
// ============================================================

$stmt->bind_param(
    "sssssisdssi",
    $contract_number,
    $client_name,
    $contract_type,
    $start_date,
    $end_date,
    $vehicle_count,
    $rate_type,
    $rate,
    $fuel_condition,
    $description,
    $id
);

// ============================================================
// EXECUTE
// ============================================================

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Contract updated successfully."
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to update contract.",
        "error" => $stmt->error
    ]);
}

// ============================================================
// CLOSE
// ============================================================

$stmt->close();

if (isset($conn)) {
    $conn->close();
}