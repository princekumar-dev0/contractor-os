<?php

header("Content-Type: application/json; charset=UTF-8");

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only GET method is allowed"
        ]);

        exit;
    }

    $sql = "
        SELECT
            id,
            vehicle_id,
            date,
            odometer,
            litres,
            amount,
            fuel_station,
            receipt,
            notes,
            created_at
        FROM fuel_records
        WHERE company_id = $companyId
        ORDER BY date DESC, id DESC
    ";

    $result = $conn->query($sql);

    if (!$result) {
        throw new Exception(
            "Failed to fetch fuel records: " . $conn->error
        );
    }

    $fuel_records = [];

    while ($row = $result->fetch_assoc()) {
        $fuel_records[] = $row;
    }

    echo json_encode([
        "success" => true,
        "count" => count($fuel_records),
        "fuel_records" => $fuel_records
    ]);

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

?>