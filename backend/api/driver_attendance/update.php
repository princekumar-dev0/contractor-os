<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: PUT, OPTIONS");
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

$currentDriverId = null;
if ($ctx['role'] === 'driver') {
    $currentDriverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
}

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only PUT method is allowed"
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

$id = intval($data["id"] ?? 0);
$driver_id = intval($data["driver_id"] ?? 0);

// A driver account may update attendance only for their own driver profile.
if ($ctx['role'] === 'driver') {
    $driver_id = getCurrentDriverId($conn, $companyId, $ctx['user']);
}

if ($currentDriverId !== null) $driver_id = $currentDriverId;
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

if ($id <= 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Attendance ID is required"
    ]);

    exit;
}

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
| Check attendance exists
|--------------------------------------------------------------------------
*/

if ($currentDriverId !== null) {
    assertDriverOwnedRecord($conn, 'driver_attendance', $id, $companyId, $currentDriverId);
}

$check = $conn->prepare(
    "SELECT id
     FROM driver_attendance
     WHERE id = ? AND company_id = $companyId"
);

$check->bind_param(
    "i",
    $id
);

$check->execute();

$result = $check->get_result();

if ($result->num_rows === 0) {

    $check->close();
    $conn->close();

    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Attendance record not found"
    ]);

    exit;
}

$check->close();


/*
|--------------------------------------------------------------------------
| Update attendance
|--------------------------------------------------------------------------
*/

$stmt = $conn->prepare(
    "UPDATE driver_attendance
     SET
        driver_id = ?,
        attendance_date = ?,
        status = ?,
        check_in = ?,
        check_out = ?,
        remarks = ?
     WHERE id = ? AND company_id = $companyId"
);

if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare update query",
        "error" => $conn->error
    ]);

    exit;
}

$stmt->bind_param(
    "isssssi",
    $driver_id,
    $attendance_date,
    $status,
    $check_in,
    $check_out,
    $remarks,
    $id
);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Attendance updated successfully"
    ]);

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to update attendance",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();

?>