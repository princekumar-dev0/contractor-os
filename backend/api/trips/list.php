<?php

session_start();

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");

// ============================================================
// OPTIONS / PREFLIGHT
// ============================================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {

    http_response_code(200);

    echo json_encode([
        "success" => true
    ]);

    exit;
}

// ============================================================
// METHOD CHECK
// ============================================================

if ($_SERVER["REQUEST_METHOD"] !== "GET") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET requests are allowed."
    ]);

    exit;
}

// ============================================================
// DATABASE
// ============================================================

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";

// ============================================================
// MAIN
// ============================================================

try {

    // Check database connection
    if (!isset($conn) || !($conn instanceof mysqli)) {

        throw new Exception(
            "Database connection not available."
        );
    }

    if ($conn->connect_error) {

        throw new Exception(
            "Database connection failed: " .
            $conn->connect_error
        );
    }

    $driverFilter = '';
    if ($ctx['role'] === 'driver') {
        $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
        $driverFilter = ' AND t.driver_id = ' . $driverId;
    }

    // ========================================================
    // FETCH TRIPS
    // ========================================================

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

            v.registration_no AS vehicle_registration_no,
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

        WHERE t.company_id = $companyId$driverFilter
        ORDER BY t.id DESC
    ";

    // ========================================================
    // PREPARE QUERY
    // ========================================================

    $stmt = $conn->prepare($sql);

    if (!$stmt) {

        throw new Exception(
            "Failed to prepare trips query: " .
            $conn->error
        );
    }

    // ========================================================
    // EXECUTE QUERY
    // ========================================================

    if (!$stmt->execute()) {

        throw new Exception(
            "Failed to execute trips query: " .
            $stmt->error
        );
    }

    // ========================================================
    // GET RESULT
    // ========================================================

    $result = $stmt->get_result();

    if (!$result) {

        throw new Exception(
            "Failed to get trips result."
        );
    }

    $trips = [];

    // ========================================================
    // FETCH ROWS
    // ========================================================

    while ($row = $result->fetch_assoc()) {

        $trips[] = [

            "id" => (int) $row["id"],

            "vehicle_id" =>
                (int) $row["vehicle_id"],

            "driver_id" =>
                (int) $row["driver_id"],

            "contract_id" =>
                $row["contract_id"] !== null
                    ? (int) $row["contract_id"]
                    : null,

            "passenger_name" =>
                $row["passenger_name"],

            "start_location" =>
                $row["start_location"],

            "destination" =>
                $row["destination"],

            "start_time" =>
                $row["start_time"],

            "end_time" =>
                $row["end_time"],

            "start_odometer" =>
                $row["start_odometer"],

            "end_odometer" =>
                $row["end_odometer"],

            "distance" =>
                $row["distance"],

            "purpose" =>
                $row["purpose"],

            "status" =>
                $row["status"],

            "created_at" =>
                $row["created_at"],

            "vehicle_registration_no" =>
                $row["vehicle_registration_no"],

            "driver_name" =>
                $row["driver_name"],

            "contract_number" =>
                $row["contract_number"],

            "client_name" =>
                $row["client_name"]
        ];
    }

    // ========================================================
    // CLOSE STATEMENT
    // ========================================================

    $stmt->close();

    // ========================================================
    // SUCCESS RESPONSE
    // ========================================================

    echo json_encode([

        "success" => true,

        "count" => count($trips),

        "trips" => $trips

    ]);

} catch (Throwable $e) {

    // ========================================================
    // ERROR
    // ========================================================

    error_log(
        "Trips List Error: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([

        "success" => false,

        "message" =>
            "Server error while fetching trips.",

        "error" =>
            $e->getMessage()

    ]);
}

// ============================================================
// CLOSE DATABASE
// ============================================================

if (isset($conn) && $conn instanceof mysqli) {

    $conn->close();
}

?>