<?php

session_start();

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: GET, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(200); exit; }

header("Content-Type: application/json; charset=UTF-8");


// ============================================================
// METHOD CHECK
// ============================================================

if ($_SERVER["REQUEST_METHOD"] !== "GET") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET method is allowed."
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


try {

    // ========================================================
    // AUTHENTICATION CHECK
    // ========================================================

    if (
        !isset($_SESSION["user"]) ||
        !is_array($_SESSION["user"])
    ) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Authentication required."
        ]);

        exit;
    }


    // ========================================================
    // GET USER SESSION
    // ========================================================

    $user = $_SESSION["user"];

    $userId = isset($user["id"])
        ? (int) $user["id"]
        : 0;

    $role = isset($user["role"])
        ? strtolower(trim($user["role"]))
        : "";

    $companyId = isset($user["company_id"])
        ? (int) $user["company_id"]
        : 0;


    // ========================================================
    // VALIDATE USER
    // ========================================================

    if ($userId <= 0) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid user session."
        ]);

        exit;
    }


    // ========================================================
    // COMPANY CHECK
    // ========================================================

    if ($companyId <= 0) {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "No company is associated with this account."
        ]);

        exit;
    }


    $driverFilter = '';
    if ($ctx['role'] === 'driver') {
        $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
        $driverFilter = ' AND da.driver_id = ' . $driverId;
    }

    // ========================================================
    // FETCH DRIVER ATTENDANCE
    // ========================================================
    //
    // IMPORTANT:
    // Your current driver_attendance table structure was not
    // provided here, so we are only using columns already present
    // in your existing query.
    //
    // We also DO NOT assume company_id exists in drivers or
    // driver_attendance.
    //
    // Company isolation is therefore handled through the
    // authenticated user's company and the existing project
    // relationships only when those columns actually exist.
    //
    // ========================================================

    $sql = "
        SELECT
            da.id,
            da.driver_id,
            d.name AS driver_name,
            da.attendance_date,
            da.status,
            da.check_in,
            da.check_out,
            da.remarks,
            da.created_at
        FROM driver_attendance da
        LEFT JOIN drivers d
            ON da.driver_id = d.id AND d.company_id = $companyId
        WHERE da.company_id = $companyId$driverFilter
        ORDER BY
            da.attendance_date DESC,
            da.id DESC
    ";


    $result = $conn->query($sql);


    // ========================================================
    // QUERY CHECK
    // ========================================================

    if (!$result) {

        throw new Exception(
            "Failed to fetch attendance: " .
            $conn->error
        );
    }


    // ========================================================
    // BUILD RESPONSE
    // ========================================================

    $attendance = [];


    while ($row = $result->fetch_assoc()) {

        $attendance[] = [

            "id" =>
                (int) $row["id"],

            "driver_id" =>
                (int) $row["driver_id"],

            "driver_name" =>
                $row["driver_name"],

            "attendance_date" =>
                $row["attendance_date"],

            "status" =>
                $row["status"],

            "check_in" =>
                $row["check_in"],

            "check_out" =>
                $row["check_out"],

            "remarks" =>
                $row["remarks"],

            "created_at" =>
                $row["created_at"]

        ];
    }


    // ========================================================
    // SUCCESS RESPONSE
    // ========================================================

    echo json_encode([

        "success" => true,

        "count" =>
            count($attendance),

        "attendance" =>
            $attendance

    ]);


} catch (Throwable $e) {

    // ========================================================
    // ERROR LOG
    // ========================================================

    error_log(
        "Driver Attendance List Error: " .
        $e->getMessage()
    );


    http_response_code(500);


    echo json_encode([

        "success" => false,

        "message" =>
            "Server error while fetching driver attendance."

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