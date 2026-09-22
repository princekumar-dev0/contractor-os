<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");


if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}


require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant', 'driver'], $ctx);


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
        "message" => "Valid vehicle ID is required"
    ]);

    exit;
}


if ($ctx['role'] === 'driver') {
    $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    $assigned = $conn->prepare('SELECT assigned_vehicle_id FROM drivers WHERE id=? AND company_id=? LIMIT 1');
    $assigned->bind_param('ii', $driverId, $companyId); $assigned->execute();
    $assignedId = (int)($assigned->get_result()->fetch_assoc()['assigned_vehicle_id'] ?? 0); $assigned->close();
    if ($assignedId <= 0 || $assignedId !== $id) jsonResponse(['success'=>false,'message'=>'You are not authorized to view this vehicle.'],403);
}

$sql = "SELECT
            v.id,
            v.registration_no,
            v.model,
            v.make,
            v.year,
            v.vehicle_type,
            v.current_odometer,
            v.status,
            v.contract_id,
            c.contract_number,
            c.client_name
        FROM vehicles v
        LEFT JOIN contracts c
            ON v.contract_id = c.id AND c.company_id = $companyId
        WHERE v.id = ? AND v.company_id = $companyId";


$stmt = $conn->prepare($sql);


if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare query",
        "error" => $conn->error
    ]);

    exit;
}


$stmt->bind_param("i", $id);

$stmt->execute();

$result = $stmt->get_result();


if ($result->num_rows === 0) {

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Vehicle not found"
    ]);

    $stmt->close();
    $conn->close();

    exit;
}


$vehicle = $result->fetch_assoc();


echo json_encode([
    "success" => true,
    "vehicle" => $vehicle
]);


$stmt->close();
$conn->close();

?>