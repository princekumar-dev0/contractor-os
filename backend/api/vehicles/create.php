<?php

// =====================================================
// CORS
// =====================================================

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");


// =====================================================
// HANDLE PREFLIGHT REQUEST
// =====================================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {

    http_response_code(200);

    exit;
}


// =====================================================
// DATABASE
// =====================================================

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";


// =====================================================
// ONLY POST
// =====================================================

if ($_SERVER["REQUEST_METHOD"] !== "POST") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only POST method is allowed"
    ]);

    exit;
}


// =====================================================
// GET JSON DATA
// =====================================================

$rawData = file_get_contents("php://input");

$data = json_decode($rawData, true);


if (!$data) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data"
    ]);

    exit;
}


// =====================================================
// RECEIVE DATA
// =====================================================

$registration_no =
    trim($data["registration_no"] ?? "");

$model =
    trim($data["model"] ?? "");

$make =
    trim($data["make"] ?? "");

$year =
    intval($data["year"] ?? 0);

$vehicle_type =
    trim($data["vehicle_type"] ?? "");

$current_odometer =
    floatval($data["current_odometer"] ?? 0);

$status =
    $data["status"] ?? "active";

$allowedStatuses = ['active','maintenance','inactive'];
if (!in_array($status, $allowedStatuses, true)) {
    http_response_code(400);
    echo json_encode(['success'=>false,'message'=>'Invalid vehicle status.']);
    exit;
}

$contract_id =
    !empty($data["contract_id"])
        ? intval($data["contract_id"])
        : null;


// =====================================================
// VALIDATION
// =====================================================

if ($registration_no === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle registration number is required"
    ]);

    exit;
}


// =====================================================
// CHECK DUPLICATE VEHICLE
// =====================================================

$check = $conn->prepare(
    "SELECT id FROM vehicles WHERE registration_no = ? AND company_id = $companyId"
);


if (!$check) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Database query preparation failed",
        "error" => $conn->error
    ]);

    exit;
}


$check->bind_param(
    "s",
    $registration_no
);


$check->execute();

$result = $check->get_result();


if ($result->num_rows > 0) {

    http_response_code(409);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle registration number already exists"
    ]);

    $check->close();
    $conn->close();

    exit;
}


$check->close();


// =====================================================
// INSERT VEHICLE
// =====================================================
    // Ensure related records belong to the same company.
    if ($contract_id !== null && (int)$contract_id > 0) {
        assertCompanyRecord($conn, 'contracts', (int)$contract_id, $companyId);
    }


$sql = "INSERT INTO vehicles
(
    company_id,
            registration_no,
    model,
    make,
    year,
    vehicle_type,
    current_odometer,
    status,
    contract_id
)
VALUES ($companyId, ?, ?, ?, ?, ?, ?, ?, ?)";


$stmt = $conn->prepare($sql);


if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare insert query",
        "error" => $conn->error
    ]);

    exit;
}


// =====================================================
// BIND PARAMETERS
// =====================================================

$stmt->bind_param(
    "sssisdsi",
    $registration_no,
    $model,
    $make,
    $year,
    $vehicle_type,
    $current_odometer,
    $status,
    $contract_id
);


// =====================================================
// EXECUTE
// =====================================================

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Vehicle created successfully",
        "vehicle_id" => $stmt->insert_id
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to create vehicle",
        "error" => $stmt->error
    ]);

}


// =====================================================
// CLOSE
// =====================================================

$stmt->close();

$conn->close();

?>