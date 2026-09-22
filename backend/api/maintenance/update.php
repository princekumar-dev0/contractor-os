<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only PUT method is allowed"
    ]);

    exit;
}

$data = json_decode(
    file_get_contents("php://input"),
    true
);

if (!is_array($data)) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| Get data
|--------------------------------------------------------------------------
*/

$id = intval($data["id"] ?? 0);
$vehicle_id = intval($data["vehicle_id"] ?? 0);
$service_date = trim($data["service_date"] ?? "");

$odometer = $data["odometer"] ?? null;
$maintenance_type = trim($data["maintenance_type"] ?? "");
$description = trim($data["description"] ?? "");
$cost = $data["cost"] ?? 0;
$next_service_km = $data["next_service_km"] ?? null;
$workshop = trim($data["workshop"] ?? "");
$receipt = trim($data["receipt"] ?? "");

/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

if ($id <= 0) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Maintenance ID is required"
    ]);

    exit;
}

if ($vehicle_id <= 0) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle is required"
    ]);

    exit;
}

if ($service_date === "") {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Service date is required"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| Check maintenance record
|--------------------------------------------------------------------------
*/

$check = $conn->prepare(
    "SELECT id
     FROM maintenance
     WHERE id = ? AND company_id = $companyId"
);

if (!$check) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare maintenance query",
        "error" => $conn->error
    ]);

    exit;
}

$check->bind_param("i", $id);
$check->execute();

$result = $check->get_result();

if ($result->num_rows === 0) {

    $check->close();
    $conn->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Maintenance record not found"
    ]);

    exit;
}

$check->close();

/*
|--------------------------------------------------------------------------
| Check vehicle
|--------------------------------------------------------------------------
*/

$vehicle = $conn->prepare(
    "SELECT id
     FROM vehicles
     WHERE id = ? AND company_id = $companyId"
);

if (!$vehicle) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare vehicle query",
        "error" => $conn->error
    ]);

    exit;
}

$vehicle->bind_param("i", $vehicle_id);
$vehicle->execute();

$vehicleResult = $vehicle->get_result();

if ($vehicleResult->num_rows === 0) {

    $vehicle->close();
    $conn->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle not found"
    ]);

    exit;
}

$vehicle->close();

/*
|--------------------------------------------------------------------------
| Convert numeric values
|--------------------------------------------------------------------------
*/

$odometer = ($odometer === "" || $odometer === null)
    ? null
    : floatval($odometer);

$cost = ($cost === "" || $cost === null)
    ? 0
    : floatval($cost);

$next_service_km = ($next_service_km === "" || $next_service_km === null)
    ? null
    : floatval($next_service_km);

/*
|--------------------------------------------------------------------------
| Optional values
|--------------------------------------------------------------------------
*/

$maintenance_type = $maintenance_type !== ""
    ? $maintenance_type
    : null;

$description = $description !== ""
    ? $description
    : null;

$workshop = $workshop !== ""
    ? $workshop
    : null;

$receipt = $receipt !== ""
    ? $receipt
    : null;

/*
|--------------------------------------------------------------------------
| Update maintenance
|--------------------------------------------------------------------------
*/
    // Ensure related records belong to the same company.
    assertCompanyRecord($conn, 'vehicles', (int)$vehicle_id, $companyId);


$stmt = $conn->prepare(
    "UPDATE maintenance
     SET
        vehicle_id = ?,
        service_date = ?,
        odometer = ?,
        maintenance_type = ?,
        description = ?,
        cost = ?,
        next_service_km = ?,
        workshop = ?,
        receipt = ?
     WHERE id = ? AND company_id = $companyId"
);

if (!$stmt) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare update query",
        "error" => $conn->error
    ]);

    $conn->close();
    exit;
}

$stmt->bind_param(
    "isdssddssi",
    $vehicle_id,
    $service_date,
    $odometer,
    $maintenance_type,
    $description,
    $cost,
    $next_service_km,
    $workshop,
    $receipt,
    $id
);

/*
|--------------------------------------------------------------------------
| Execute
|--------------------------------------------------------------------------
*/

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Maintenance record updated successfully"
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to update maintenance record",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();

?>