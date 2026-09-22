<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: GET, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Only GET requests are allowed."]);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";

$id = (int)($_GET["id"] ?? 0);

if ($id <= 0) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Valid attendance ID is required."]);
    exit;
}

try {
    if ($ctx['role'] === 'driver') {
        $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
        assertDriverOwnedRecord($conn, 'driver_attendance', $id, $companyId, $driverId);
    }

    $stmt = $conn->prepare(
        "SELECT *
         FROM driver_attendance
         WHERE id = ? AND company_id = ?
         LIMIT 1"
    );

    if (!$stmt) {
        throw new Exception($conn->error);
    }

    $stmt->bind_param("ii", $id, $companyId);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode(["success" => false, "message" => ucfirst("attendance") . " not found."]);
        $stmt->close();
        $conn->close();
        exit;
    }

    $record = $result->fetch_assoc();

    echo json_encode([
        "success" => true,
        "company_id" => $companyId,
        "attendance" => $record
    ]);

    $stmt->close();
    $conn->close();

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Server error while fetching attendance.",
        "error" => $e->getMessage()
    ]);
}
?>
