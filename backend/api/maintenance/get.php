<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET method is allowed"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| Get ID
|--------------------------------------------------------------------------
*/

$id = intval($_GET["id"] ?? 0);

if ($id <= 0) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Maintenance ID is required"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| Get maintenance record
|--------------------------------------------------------------------------
*/

$stmt = $conn->prepare(
    "SELECT
        id,
        vehicle_id,
        service_date,
        odometer,
        maintenance_type,
        description,
        cost,
        next_service_km,
        workshop,
        receipt,
        created_at
     FROM maintenance
     WHERE id = ? AND company_id = $companyId"
);

if (!$stmt) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare query",
        "error" => $conn->error
    ]);

    $conn->close();
    exit;
}

$stmt->bind_param("i", $id);

$stmt->execute();

$result = $stmt->get_result();

/*
|--------------------------------------------------------------------------
| Record not found
|--------------------------------------------------------------------------
*/

if ($result->num_rows === 0) {

    $stmt->close();
    $conn->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Maintenance record not found"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| Fetch record
|--------------------------------------------------------------------------
*/

$maintenance = $result->fetch_assoc();

/*
|--------------------------------------------------------------------------
| Success
|--------------------------------------------------------------------------
*/

echo json_encode([
    "success" => true,
    "maintenance" => $maintenance
]);

$stmt->close();
$conn->close();

?>