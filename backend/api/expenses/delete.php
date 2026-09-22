<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: DELETE, POST, OPTIONS");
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

    if (
        $_SERVER['REQUEST_METHOD'] !== 'DELETE' &&
        $_SERVER['REQUEST_METHOD'] !== 'POST'
    ) {
        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only DELETE or POST method is allowed"
        ]);

        exit;
    }

    $data = json_decode(file_get_contents("php://input"), true);

    $id = isset($data['id'])
        ? (int)$data['id']
        : 0;

    if ($id <= 0) {
        throw new Exception("Valid expense ID is required");
    }

    $check = $conn->prepare(
        "SELECT id FROM expenses WHERE id = ? AND company_id = $companyId LIMIT 1"
    );

    if (!$check) {
        throw new Exception($conn->error);
    }

    $check->bind_param("i", $id);
    $check->execute();

    $result = $check->get_result();

    if ($result->num_rows === 0) {
        $check->close();

        throw new Exception("Expense record not found");
    }

    $check->close();

    $stmt = $conn->prepare(
        "DELETE FROM expenses WHERE id = ? AND company_id = $companyId"
    );

    if (!$stmt) {
        throw new Exception($conn->error);
    }

    $stmt->bind_param("i", $id);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Expense deleted successfully",
        "expense_id" => $id
    ]);

    $stmt->close();

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}