<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: DELETE, POST, OPTIONS");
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

    // -------------------------------------------------
    // GET TRIP ID
    // -------------------------------------------------

    $trip_id = 0;

    // Allow ?id=1
    if (isset($_GET['id'])) {
        $trip_id = (int)$_GET['id'];
    }

    // Also allow JSON body
    if ($trip_id <= 0) {

        $input = json_decode(
            file_get_contents("php://input"),
            true
        );

        if (is_array($input) && isset($input['id'])) {
            $trip_id = (int)$input['id'];
        }
    }

    // -------------------------------------------------
    // VALIDATE ID
    // -------------------------------------------------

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

    // -------------------------------------------------
    // DELETE TRIP
    // -------------------------------------------------

    $stmt = $conn->prepare(
        "DELETE FROM trips WHERE id = ? AND company_id = $companyId"
    );

    $stmt->bind_param("i", $trip_id);

    $stmt->execute();

    $stmt->close();

    // -------------------------------------------------
    // SUCCESS
    // -------------------------------------------------

    echo json_encode([
        "success" => true,
        "message" => "Trip deleted successfully",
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