<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: PUT, PATCH, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    // Read JSON
    $input = json_decode(file_get_contents("php://input"), true);

    if (!is_array($input)) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data"
        ]);

        exit;
    }

    $currentDriverId = null;
    if ($ctx['role'] === 'driver') {
        $currentDriverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    }

    // -------------------------------------------------
    // TRIP ID
    // -------------------------------------------------

    $trip_id = isset($input['id']) ? (int)$input['id'] : 0;

    if ($trip_id <= 0) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Valid trip ID is required"
        ]);

        exit;
    }

    // -------------------------------------------------
    // CHECK TRIP EXISTS
    // -------------------------------------------------

    $stmt = $conn->prepare(
        "SELECT id FROM trips WHERE id = ? AND company_id = $companyId LIMIT 1"
    );

    $stmt->bind_param("i", $trip_id);
    $stmt->execute();

    $result = $stmt->get_result();

    if ($result->num_rows === 0) {

        $stmt->close();

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Trip not found"
        ]);

        exit;
    }

    $stmt->close();

    if ($currentDriverId !== null) {
        assertDriverOwnedRecord($conn, 'trips', $trip_id, $companyId, $currentDriverId);
    }

    // -------------------------------------------------
    // GET VALUES
    // -------------------------------------------------

    $vehicle_id = isset($input['vehicle_id']) ? (int)$input['vehicle_id'] : 0;
    $driver_id = isset($input['driver_id']) ? (int)$input['driver_id'] : 0;
    $contract_id = isset($input['contract_id']) ? (int)$input['contract_id'] : 0;

    if ($currentDriverId !== null) {
        $driver_id = $currentDriverId;
        $assignedStmt = $conn->prepare('SELECT assigned_vehicle_id FROM drivers WHERE id=? AND company_id=? LIMIT 1');
        $assignedStmt->bind_param('ii', $driver_id, $companyId); $assignedStmt->execute();
        $assignedVehicleId = (int)($assignedStmt->get_result()->fetch_assoc()['assigned_vehicle_id'] ?? 0); $assignedStmt->close();
        if ($assignedVehicleId <= 0 || $vehicle_id !== $assignedVehicleId) jsonResponse(['success'=>false,'message'=>'Drivers can use only their assigned vehicle.'],403);
        $contract_id = 0;
    }
    if ($driver_id <= 0) jsonResponse(['success'=>false,'message'=>'Driver is required.'],400);
    $contract_id = $contract_id > 0 ? $contract_id : null;

    $passenger_name = $input['passenger_name'] ?? null;
    $start_location = $input['start_location'] ?? null;
    $destination = $input['destination'] ?? null;

    $start_time = $input['start_time'] ?? null;
    $end_time = $input['end_time'] ?? null;

    $start_odometer = isset($input['start_odometer'])
        ? (float)$input['start_odometer']
        : null;

    $end_odometer = isset($input['end_odometer'])
        ? (float)$input['end_odometer']
        : null;

    $purpose = $input['purpose'] ?? null;

    $status = $input['status'] ?? 'draft';
    $status = validateEnum((string)$status, ['draft','completed','cancelled'], 'status');

    // -------------------------------------------------
    // VALIDATE VEHICLE
    // -------------------------------------------------

    if ($vehicle_id <= 0) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Vehicle ID is required"
        ]);

        exit;
    }

    $stmt = $conn->prepare(
        "SELECT id FROM vehicles WHERE id = ? AND company_id = $companyId LIMIT 1"
    );

    $stmt->bind_param("i", $vehicle_id);
    $stmt->execute();

    $result = $stmt->get_result();

    if ($result->num_rows === 0) {

        $stmt->close();

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Selected vehicle does not exist",
            "vehicle_id_received" => $vehicle_id
        ]);

        exit;
    }

    $stmt->close();

    // -------------------------------------------------
    // VALIDATE DRIVER
    // -------------------------------------------------

    if ($driver_id > 0) {

        $stmt = $conn->prepare(
            "SELECT id FROM drivers WHERE id = ? AND company_id = $companyId LIMIT 1"
        );

        $stmt->bind_param("i", $driver_id);
        $stmt->execute();

        $result = $stmt->get_result();

        if ($result->num_rows === 0) {

            $stmt->close();

            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Selected driver does not exist",
                "driver_id_received" => $driver_id
            ]);

            exit;
        }

        $stmt->close();
    }

    // -------------------------------------------------
    // VALIDATE CONTRACT
    // -------------------------------------------------

    if ($contract_id > 0) {

        $stmt = $conn->prepare(
            "SELECT id FROM contracts WHERE id = ? AND company_id = $companyId LIMIT 1"
        );

        $stmt->bind_param("i", $contract_id);
        $stmt->execute();

        $result = $stmt->get_result();

        if ($result->num_rows === 0) {

            $stmt->close();

            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Selected contract does not exist",
                "contract_id_received" => $contract_id
            ]);

            exit;
        }

        $stmt->close();
    }

    // -------------------------------------------------
    // CALCULATE DISTANCE
    // -------------------------------------------------

    $distance = null;

    if (
        $start_odometer !== null &&
        $end_odometer !== null
    ) {

        if ($end_odometer < $start_odometer) {

            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "End odometer cannot be less than start odometer"
            ]);

            exit;
        }

        $distance = $end_odometer - $start_odometer;
    }

    // -------------------------------------------------
    // UPDATE TRIP
    // -------------------------------------------------

    $sql = "
        UPDATE trips
        SET
            vehicle_id = ?,
            driver_id = ?,
            contract_id = ?,
            passenger_name = ?,
            start_location = ?,
            destination = ?,
            start_time = ?,
            end_time = ?,
            start_odometer = ?,
            end_odometer = ?,
            distance = ?,
            purpose = ?,
            status = ?
        WHERE id = ? AND company_id = $companyId
    ";

    $stmt = $conn->prepare($sql);

    $stmt->bind_param(
        "iiisssssdddssi",
        $vehicle_id,
        $driver_id,
        $contract_id,
        $passenger_name,
        $start_location,
        $destination,
        $start_time,
        $end_time,
        $start_odometer,
        $end_odometer,
        $distance,
        $purpose,
        $status,
        $trip_id
    );

    $stmt->execute();

    $stmt->close();

    // -------------------------------------------------
    // SUCCESS
    // -------------------------------------------------

    echo json_encode([
        "success" => true,
        "message" => "Trip updated successfully",
        "trip_id" => $trip_id
    ]);

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Server error",
        "error" => $e->getMessage()
    ]);
}

?>