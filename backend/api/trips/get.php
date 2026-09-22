<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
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

    // Get trip ID from URL
    $trip_id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

    if ($trip_id <= 0) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Valid trip ID is required"
        ]);

        exit;
    }

    if ($ctx['role'] === 'driver') {
        $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
        assertDriverOwnedRecord($conn, 'trips', $trip_id, $companyId, $driverId);
    }

    /*
    |--------------------------------------------------------------------------
    | Get single trip
    |--------------------------------------------------------------------------
    */

    $sql = "
        SELECT
            t.id,
            t.vehicle_id,
            t.driver_id,
            t.contract_id,

            t.passenger_name,
            t.start_location,
            t.destination,

            t.start_time,
            t.end_time,

            t.start_odometer,
            t.end_odometer,
            t.distance,

            t.purpose,
            t.status,
            t.created_at,

            v.registration_no,
            v.make AS vehicle_make,
            v.model AS vehicle_model,

            d.name AS driver_name,

            c.contract_number,
            c.client_name

        FROM trips t

        LEFT JOIN vehicles v
            ON t.vehicle_id = v.id AND v.company_id = $companyId

        LEFT JOIN drivers d
            ON t.driver_id = d.id AND d.company_id = $companyId

        LEFT JOIN contracts c
            ON t.contract_id = c.id AND c.company_id = $companyId

        WHERE t.id = ? AND t.company_id = $companyId

        LIMIT 1
    ";

    $stmt = $conn->prepare($sql);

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

    $row = $result->fetch_assoc();

    $stmt->close();

    /*
    |--------------------------------------------------------------------------
    | Format response
    |--------------------------------------------------------------------------
    */

    $trip = [
        "id" => (int)$row["id"],

        "vehicle_id" => $row["vehicle_id"] !== null
            ? (int)$row["vehicle_id"]
            : null,

        "driver_id" => $row["driver_id"] !== null
            ? (int)$row["driver_id"]
            : null,

        "contract_id" => $row["contract_id"] !== null
            ? (int)$row["contract_id"]
            : null,

        "passenger_name" => $row["passenger_name"],
        "start_location" => $row["start_location"],
        "destination" => $row["destination"],

        "start_time" => $row["start_time"],
        "end_time" => $row["end_time"],

        "start_odometer" => $row["start_odometer"] !== null
            ? (float)$row["start_odometer"]
            : null,

        "end_odometer" => $row["end_odometer"] !== null
            ? (float)$row["end_odometer"]
            : null,

        "distance" => $row["distance"] !== null
            ? (float)$row["distance"]
            : null,

        "purpose" => $row["purpose"],
        "status" => $row["status"],
        "created_at" => $row["created_at"],

        "vehicle" => [
            "registration_no" => $row["registration_no"],
            "make" => $row["vehicle_make"],
            "model" => $row["vehicle_model"]
        ],

        "driver" => [
            "name" => $row["driver_name"]
        ],

        "contract" => [
            "contract_number" => $row["contract_number"],
            "client_name" => $row["client_name"]
        ]
    ];

    echo json_encode([
        "success" => true,
        "trip" => $trip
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