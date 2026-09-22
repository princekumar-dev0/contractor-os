<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    // Check driver ID
    if (!isset($_GET['id']) || !is_numeric($_GET['id'])) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Driver ID is required"
        ]);

        exit;
    }

    $id = (int) $_GET['id'];

    $sql = "
        SELECT
            d.id,
            d.name,
            d.phone,
            d.license_no,
            d.license_expiry,
            d.joining_date,
            d.salary,
            d.assigned_vehicle_id,
            d.status,
            d.created_at,

            v.registration_no AS vehicle_registration_no,
            v.model AS vehicle_model,
            v.make AS vehicle_make,
            v.year AS vehicle_year,
            v.vehicle_type,
            v.current_odometer,
            v.status AS vehicle_status

        FROM drivers d

        LEFT JOIN vehicles v
            ON d.assigned_vehicle_id = v.id AND v.company_id = $companyId

        WHERE d.id = ? AND d.company_id = $companyId

        LIMIT 1
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception($conn->error);
    }

    $stmt->bind_param("i", $id);

    $stmt->execute();

    $result = $stmt->get_result();

    if ($result->num_rows === 0) {

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Driver not found"
        ]);

        exit;
    }

    $driver = $result->fetch_assoc();

    echo json_encode([
        "success" => true,
        "driver" => $driver
    ]);

    $stmt->close();

} catch (Exception $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

$conn->close();

?>