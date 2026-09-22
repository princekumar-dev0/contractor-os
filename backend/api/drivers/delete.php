<?php

header("Content-Type: application/json; charset=UTF-8");

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";
try {

    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only DELETE method is allowed"
        ]);

        exit;
    }

    $data = json_decode(file_get_contents("php://input"), true);

    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        throw new Exception("Valid driver ID is required");
    }

    $stmt = $conn->prepare(
        "UPDATE drivers SET status = 'inactive', assigned_vehicle_id = NULL WHERE id = ? AND company_id = $companyId"
    );

    $stmt->bind_param("i", $id);
    $stmt->execute();

    if ($stmt->affected_rows === 0) {
        throw new Exception("Driver not found");
    }

    echo json_encode([
        "success" => true,
        "message" => "Driver marked inactive successfully. Historical attendance, trips and salary records were preserved."
    ]);

    $stmt->close();

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}