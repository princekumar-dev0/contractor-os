<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin'], $ctx);

require_once __DIR__ . "/../config/db.php";

$result = $conn->query("DESCRIBE drivers");

if (!$result) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Unable to read drivers table",
        "error" => $conn->error
    ]);

    exit;
}

$columns = [];

while ($row = $result->fetch_assoc()) {
    $columns[] = $row;
}

echo json_encode([
    "success" => true,
    "table" => "drivers",
    "columns" => $columns
]);

$conn->close();

?>