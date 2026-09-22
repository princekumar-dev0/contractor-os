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
requireRoles(['admin', 'manager', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";

$driverFilter = '';
$summaryDriverId = null;
if ($ctx['role'] === 'driver') {
    $summaryDriverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    $driverFilter = ' AND driver_id = ' . $summaryDriverId;
}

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
| Total Drivers
|--------------------------------------------------------------------------
*/

$totalQuery = $conn->query(
    "SELECT COUNT(*) AS total
     FROM drivers
     WHERE company_id = $companyId$driverFilter"
);

if (!$totalQuery) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to count drivers",
        "error" => $conn->error
    ]);

    exit;
}

$totalRow = $totalQuery->fetch_assoc();

$totalDrivers = (int) $totalRow["total"];


/*
|--------------------------------------------------------------------------
| Today's Attendance
|--------------------------------------------------------------------------
*/

$today = date("Y-m-d");

$attendanceQuery = $conn->prepare(
    "SELECT
        SUM(status = 'present') AS present,
        SUM(status = 'absent') AS absent,
        SUM(status = 'leave') AS leave_count
     FROM driver_attendance
     WHERE attendance_date = ?
     AND company_id = $companyId$driverFilter"
);

if (!$attendanceQuery) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare attendance query",
        "error" => $conn->error
    ]);

    exit;
}

$attendanceQuery->bind_param(
    "s",
    $today
);

$attendanceQuery->execute();

$attendanceResult = $attendanceQuery->get_result();

$attendanceRow = $attendanceResult->fetch_assoc();

$present = (int) ($attendanceRow["present"] ?? 0);
$absent = (int) ($attendanceRow["absent"] ?? 0);
$leave = (int) ($attendanceRow["leave_count"] ?? 0);

$attendanceQuery->close();


/*
|--------------------------------------------------------------------------
| Attendance Percentage
|--------------------------------------------------------------------------
*/

$marked = $present + $absent + $leave;

$attendancePercentage = 0;

if ($totalDrivers > 0) {

    $attendancePercentage =
        round(($present / $totalDrivers) * 100, 2);
}


/*
|--------------------------------------------------------------------------
| Response
|--------------------------------------------------------------------------
*/

echo json_encode([
    "success" => true,
    "date" => $today,

    "summary" => [
        "total_drivers" => $totalDrivers,
        "present" => $present,
        "absent" => $absent,
        "leave" => $leave,
        "marked" => $marked,
        "attendance_percentage" => $attendancePercentage
    ]
]);

$conn->close();

?>