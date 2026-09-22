<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: DELETE, OPTIONS");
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

if ($_SERVER["REQUEST_METHOD"] !== "DELETE") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only DELETE method is allowed"
    ]);

    exit;
}

$id = intval($_GET["id"] ?? 0);

if ($id <= 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Valid attendance ID is required"
    ]);

    exit;
}

if ($ctx['role'] === 'driver') {
    $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    assertDriverOwnedRecord($conn, 'driver_attendance', $id, $companyId, $driverId);
}

$stmt = $conn->prepare(
    "DELETE FROM driver_attendance
     WHERE id = ? AND company_id = $companyId"
);

$stmt->bind_param(
    "i",
    $id
);

if ($stmt->execute()) {

    if ($stmt->affected_rows > 0) {

        echo json_encode([
            "success" => true,
            "message" => "Attendance deleted successfully"
        ]);

    } else {

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Attendance record not found"
        ]);
    }

} else {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to delete attendance",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();

?>