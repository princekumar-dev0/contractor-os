<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only POST method is allowed"
    ]);

    exit;
}

$data = json_decode(
    file_get_contents("php://input"),
    true
);

if (!is_array($data)) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data"
    ]);

    exit;
}

$driver_id = intval($data["driver_id"] ?? 0);

// A driver account may create attendance only for their own driver profile.
if ($ctx['role'] === 'driver') {
    $driver_id = getCurrentDriverId($conn, $companyId, $ctx['user']);
}

$attendance_date = trim($data["attendance_date"] ?? "");
$status = trim($data["status"] ?? "");

$check_in = !empty($data["check_in"])
    ? trim($data["check_in"])
    : null;

$check_out = !empty($data["check_out"])
    ? trim($data["check_out"])
    : null;

$remarks = trim($data["remarks"] ?? "");


/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

if ($driver_id <= 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Driver is required"
    ]);

    exit;
}

if ($attendance_date === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Attendance date is required"
    ]);

    exit;
}

$allowed_status = [
    "present",
    "absent",
    "leave"
];

if (!in_array($status, $allowed_status, true)) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid attendance status"
    ]);

    exit;
}


/*
|--------------------------------------------------------------------------
| Check driver
|--------------------------------------------------------------------------
*/

$driver = $conn->prepare(
    "SELECT id FROM drivers WHERE id = ? AND company_id = $companyId"
);

if (!$driver) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare driver query",
        "error" => $conn->error
    ]);

    exit;
}

$driver->bind_param(
    "i",
    $driver_id
);

$driver->execute();

$driverResult = $driver->get_result();

if ($driverResult->num_rows === 0) {

    $driver->close();
    $conn->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Driver not found"
    ]);

    exit;
}

$driver->close();


/*
|--------------------------------------------------------------------------
| Check duplicate attendance
|--------------------------------------------------------------------------
*/

$check = $conn->prepare(
    "SELECT id
     FROM driver_attendance
     WHERE company_id = ?
     AND driver_id = ?
     AND attendance_date = ?"
);

if (!$check) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare duplicate check",
        "error" => $conn->error
    ]);

    exit;
}

$check->bind_param(
    "iis",
    $companyId,
    $driver_id,
    $attendance_date
);

$check->execute();

$checkResult = $check->get_result();

if ($checkResult->num_rows > 0) {

    $check->close();
    $conn->close();

    http_response_code(409);

    echo json_encode([
        "success" => false,
        "message" => "Attendance already exists for this driver on this date"
    ]);

    exit;
}

$check->close();


/*
|--------------------------------------------------------------------------
| Insert attendance
|--------------------------------------------------------------------------
*/

$stmt = $conn->prepare(
    "INSERT INTO driver_attendance
    (
        company_id,
            driver_id,
        attendance_date,
        status,
        check_in,
        check_out,
        remarks
    )
    VALUES ($companyId, ?, ?, ?, ?, ?, ?)"
);

if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare insert query",
        "error" => $conn->error
    ]);

    exit;
}

$stmt->bind_param(
    "isssss",
    $driver_id,
    $attendance_date,
    $status,
    $check_in,
    $check_out,
    $remarks
);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Attendance marked successfully",
        "attendance_id" => $stmt->insert_id
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to mark attendance",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();

?>