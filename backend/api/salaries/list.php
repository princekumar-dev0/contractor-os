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
requireRoles(['admin', 'accountant'], $ctx);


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
            s.id,
            s.driver_id,
            d.name AS driver_name,
            s.month,
            s.basic_salary,
            s.overtime,
            s.advance,
            s.adjustment,
            s.net_salary,
            s.payment_status,
            s.paid_date,
            s.created_at
        FROM salaries s
        INNER JOIN drivers d
            ON s.driver_id = d.id AND d.company_id = $companyId
        WHERE s.company_id = $companyId
        ORDER BY s.month DESC, s.id DESC
    ";

    $result = $conn->query($sql);

    if (!$result) {
        throw new Exception(
            "Database query failed: " . $conn->error
        );
    }

    $salaries = [];

    while ($row = $result->fetch_assoc()) {

        $row['id'] = (int)$row['id'];
        $row['driver_id'] = (int)$row['driver_id'];

        $row['basic_salary'] = (float)$row['basic_salary'];
        $row['overtime'] = (float)$row['overtime'];
        $row['advance'] = (float)$row['advance'];
        $row['adjustment'] = (float)$row['adjustment'];
        $row['net_salary'] = (float)$row['net_salary'];

        $salaries[] = $row;
    }

    echo json_encode([
        "success" => true,
        "count" => count($salaries),
        "salaries" => $salaries
    ]);

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

?>