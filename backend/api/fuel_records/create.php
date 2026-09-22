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
requireRoles(['admin', 'manager', 'accountant'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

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
    // GET VALUES
    // =====================================================

    $vehicle_id = isset($data['vehicle_id'])
        ? (int)$data['vehicle_id']
        : 0;

    $date = trim(
        $data['date'] ?? ''
    );

    $odometer = isset($data['odometer'])
        ? (float)$data['odometer']
        : 0;

    $litres = isset($data['litres'])
        ? (float)$data['litres']
        : 0;

    $amount = isset($data['amount'])
        ? (float)$data['amount']
        : 0;

    $fuel_station = trim(
        $data['fuel_station'] ?? ''
    );

    $receipt = trim(
        $data['receipt'] ?? ''
    );

    $notes = trim(
        $data['notes'] ?? ''
    );

    // =====================================================
    // VALIDATION
    // =====================================================

    if ($vehicle_id <= 0) {
        throw new Exception(
            "Vehicle is required"
        );
    }

    if ($date === '') {
        throw new Exception(
            "Fuel date is required"
        );
    }

    if ($odometer < 0) {
        throw new Exception(
            "Invalid odometer value"
        );
    }

    if ($litres <= 0) {
        throw new Exception(
            "Fuel quantity must be greater than 0"
        );
    }

    if ($amount <= 0) {
        throw new Exception(
            "Fuel amount must be greater than 0"
        );
    }

    // =====================================================
    // INSERT
    // =====================================================
    assertCompanyRecord($conn, 'vehicles', (int)$vehicle_id, $companyId);


    $sql = "
        INSERT INTO fuel_records
        (
            company_id,
            vehicle_id,
            date,
            odometer,
            litres,
            amount,
            fuel_station,
            receipt,
            notes
        )
        VALUES ($companyId, ?, ?, ?, ?, ?, ?, ?, ?)
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception(
            "Database prepare failed: " .
            $conn->error
        );
    }

    $stmt->bind_param(
        "isdddsss",
        $vehicle_id,
        $date,
        $odometer,
        $litres,
        $amount,
        $fuel_station,
        $receipt,
        $notes
    );

    if (!$stmt->execute()) {
        throw new Exception(
            "Failed to create fuel record: " .
            $stmt->error
        );
    }

    echo json_encode([
        "success" => true,
        "message" => "Fuel record created successfully",
        "fuel_id" => $stmt->insert_id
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