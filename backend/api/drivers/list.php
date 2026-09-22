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
// AUTHENTICATION CHECK
// ============================================================

if (
    !isset($_SESSION["user_id"]) ||
    !isset($_SESSION["company_id"])
) {

    http_response_code(401);

    echo json_encode([
        "success" => false,
        "message" => "User is not authenticated."
    ]);

    exit;
}


// ============================================================
// GET LOGGED-IN COMPANY
// ============================================================

$company_id = $_SESSION["company_id"];


// ============================================================
// DATABASE
// ============================================================

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";


try {

    // ========================================================
    // FETCH ONLY THIS COMPANY'S DRIVERS
    // ========================================================

    $sql = "
        SELECT
            id,
            name,
            phone,
            license_no,
            license_expiry,
            joining_date,
            salary,
            assigned_vehicle_id,
            status,
            created_at
        FROM drivers
        WHERE company_id = ?
        ORDER BY id DESC
    ";


    if ($ctx['role'] === 'driver') {
        $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
        $sql = str_replace('WHERE company_id = ?', 'WHERE company_id = ? AND id = ' . $driverId, $sql);
    }

    $stmt = $conn->prepare($sql);


    if (!$stmt) {

        throw new Exception(
            "Failed to prepare driver query: " .
            $conn->error
        );

    }


    $stmt->bind_param(
        "i",
        $company_id
    );


    $stmt->execute();


    $result = $stmt->get_result();


    $drivers = [];


    // ========================================================
    // BUILD DRIVER ARRAY
    // ========================================================

    while ($row = $result->fetch_assoc()) {

        $drivers[] = [

            "id" =>
                (int) $row["id"],

            "name" =>
                $row["name"],

            "phone" =>
                $row["phone"],

            "license_no" =>
                $row["license_no"],

            "license_expiry" =>
                $row["license_expiry"],

            "joining_date" =>
                $row["joining_date"],

            "salary" =>
                $row["salary"],

            "assigned_vehicle_id" =>
                $row["assigned_vehicle_id"] !== null
                    ? (int) $row["assigned_vehicle_id"]
                    : null,

            "status" =>
                $row["status"],

            "created_at" =>
                $row["created_at"]

        ];

    }


    // ========================================================
    // RESPONSE
    // ========================================================

    echo json_encode([

        "success" => true,

        "count" =>
            count($drivers),

        "company_id" =>
            (int) $company_id,

        "drivers" =>
            $drivers

    ]);


    $stmt->close();


} catch (Throwable $e) {

    error_log(
        "Drivers List Error: " .
        $e->getMessage()
    );


    http_response_code(500);


    echo json_encode([

        "success" => false,

        "message" =>
            "Server error while fetching drivers.",

        "error" =>
            $e->getMessage()

    ]);

}


// ============================================================
// CLOSE DATABASE
// ============================================================

if (
    isset($conn) &&
    $conn instanceof mysqli
) {

    $conn->close();

}

?>