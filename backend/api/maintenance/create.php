<?php

header("Content-Type: application/json; charset=UTF-8");

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    // =====================================================
    // METHOD CHECK
    // =====================================================

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only POST method is allowed"
        ]);

        exit;
    }

    // =====================================================
    // READ JSON
    // =====================================================

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!$data) {
        throw new Exception("Invalid JSON data");
    }

    // =====================================================
    // GET DATA
    // =====================================================

    $vehicle_id = isset($data['vehicle_id'])
        ? (int)$data['vehicle_id']
        : 0;

    $service_date = trim(
        $data['service_date'] ?? ''
    );

    $odometer = (
        isset($data['odometer']) &&
        $data['odometer'] !== '' &&
        $data['odometer'] !== null
    )
        ? (float)$data['odometer']
        : null;

    $maintenance_type = trim(
        $data['maintenance_type'] ?? ''
    );

    $description = trim(
        $data['description'] ?? ''
    );

    $cost = (
        isset($data['cost']) &&
        $data['cost'] !== '' &&
        $data['cost'] !== null
    )
        ? (float)$data['cost']
        : 0;

    $next_service_km = (
        isset($data['next_service_km']) &&
        $data['next_service_km'] !== '' &&
        $data['next_service_km'] !== null
    )
        ? (float)$data['next_service_km']
        : null;

    $workshop = trim(
        $data['workshop'] ?? ''
    );

    $receipt = trim(
        $data['receipt'] ?? ''
    );

    // =====================================================
    // VALIDATION
    // =====================================================

    if ($vehicle_id <= 0) {
        throw new Exception(
            "Vehicle is required"
        );
    }

    if ($service_date === '') {
        throw new Exception(
            "Service date is required"
        );
    }

    // =====================================================
    // INSERT
    // =====================================================
    assertCompanyRecord($conn, 'vehicles', (int)$vehicle_id, $companyId);


    $sql = "
        INSERT INTO maintenance
        (
            company_id,
            vehicle_id,
            service_date,
            odometer,
            maintenance_type,
            description,
            cost,
            next_service_km,
            workshop,
            receipt
        )
        VALUES ($companyId, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception(
            "Database prepare failed: " .
            $conn->error
        );
    }

    /*
     * Types:
     *
     * i = vehicle_id
     * s = service_date
     * d = odometer
     * s = maintenance_type
     * s = description
     * d = cost
     * d = next_service_km
     * s = workshop
     * s = receipt
     */

 
    /*
     * Remove the accidental space in the type string.
     */

    $stmt->bind_param(
        "isdssddss",
        $vehicle_id,
        $service_date,
        $odometer,
        $maintenance_type,
        $description,
        $cost,
        $next_service_km,
        $workshop,
        $receipt
    );

    if (!$stmt->execute()) {
        throw new Exception(
            "Failed to create maintenance record: " .
            $stmt->error
        );
    }

    // =====================================================
    // SUCCESS
    // =====================================================

    echo json_encode([
        "success" => true,
        "message" =>
            "Maintenance record created successfully",
        "maintenance_id" =>
            $stmt->insert_id
    ]);

    $stmt->close();

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

?>