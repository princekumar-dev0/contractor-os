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
requireRoles(['admin', 'accountant'], $ctx);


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

    $id = isset($_GET['id'])
        ? (int)$_GET['id']
        : 0;

    if ($id <= 0) {
        throw new Exception("Salary ID is required");
    }


    $check = $conn->prepare(
        "SELECT id FROM salaries WHERE id = ? AND company_id = $companyId LIMIT 1"
    );

    $check->bind_param("i", $id);
    $check->execute();

    $result = $check->get_result();

    if ($result->num_rows === 0) {
        throw new Exception("Salary record not found");
    }

    $check->close();


    $stmt = $conn->prepare(
        "DELETE FROM salaries WHERE id = ? AND company_id = $companyId"
    );

    $stmt->bind_param("i", $id);

    $stmt->execute();


    echo json_encode([
        "success" => true,
        "message" => "Salary deleted successfully"
    ]);

    $stmt->close();

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

?>