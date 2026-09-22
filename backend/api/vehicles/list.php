<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");


// Handle browser preflight request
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


if ($ctx['role'] === 'driver') {
    $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    $sql = "SELECT
            v.id, v.registration_no, v.model, v.make, v.year, v.vehicle_type, v.current_odometer, v.status, v.contract_id, c.contract_number, c.client_name
        FROM vehicles v
        LEFT JOIN contracts c ON v.contract_id = c.id AND c.company_id = $companyId
        WHERE v.company_id = $companyId
          AND v.id = (SELECT assigned_vehicle_id FROM drivers WHERE id = $driverId AND company_id = $companyId LIMIT 1)
        ORDER BY v.id DESC";
} else {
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
        WHERE v.company_id = $companyId
        ORDER BY v.id DESC";
}


$result = $conn->query($sql);


if (!$result) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to fetch vehicles",
        "error" => $conn->error
    ]);

    exit;
}


$vehicles = [];


while ($row = $result->fetch_assoc()) {

    $vehicles[] = $row;

}


echo json_encode([
    "success" => true,
    "count" => count($vehicles),
    "vehicles" => $vehicles
]);


$conn->close();

?>