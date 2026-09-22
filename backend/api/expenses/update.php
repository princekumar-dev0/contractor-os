<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: PUT, POST, OPTIONS");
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
        $_SERVER['REQUEST_METHOD'] !== 'PUT' &&
        $_SERVER['REQUEST_METHOD'] !== 'POST'
    ) {
        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only PUT or POST method is allowed"
        ]);

        exit;
    }

    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) {
        throw new Exception("Invalid JSON data");
    }

    $id = isset($data['id'])
        ? (int)$data['id']
        : 0;

    if ($id <= 0) {
        throw new Exception("Valid expense ID is required");
    }

    $vehicle_id = !empty($data['vehicle_id'])
        ? (int)$data['vehicle_id']
        : null;

    $contract_id = !empty($data['contract_id'])
        ? (int)$data['contract_id']
        : null;

    $category = trim($data['category'] ?? '');

    $amount = isset($data['amount'])
        ? (float)$data['amount']
        : 0;

    $expense_date = trim($data['expense_date'] ?? '');

    $description = trim($data['description'] ?? '');

    $receipt = trim($data['receipt'] ?? '');

    $status = $data['status'] ?? 'pending';

    $approved_by = ($status ?? 'pending') === 'approved' ? (int)$ctx['id'] : null;


    /* Validation */

    if ($category === '') {
        throw new Exception("Expense category is required");
    }

    if ($amount <= 0) {
        throw new Exception("Expense amount must be greater than 0");
    }

    if ($expense_date === '') {
        throw new Exception("Expense date is required");
    }

    $allowed_status = [
        'pending',
        'approved',
        'rejected'
    ];

    if (!in_array($status, $allowed_status)) {
        throw new Exception("Invalid expense status");
    }


    /* Check expense exists */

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


    /* Update expense */
    if ($vehicle_id !== null && (int)$vehicle_id > 0) {
    assertCompanyRecord($conn, 'vehicles', (int)$vehicle_id, $companyId);
    }
    if ($contract_id !== null && (int)$contract_id > 0) {
    assertCompanyRecord($conn, 'contracts', (int)$contract_id, $companyId);
    }



    $sql = "
        UPDATE expenses
        SET
            vehicle_id = ?,
            contract_id = ?,
            category = ?,
            amount = ?,
            expense_date = ?,
            description = ?,
            receipt = ?,
            status = ?,
            approved_by = ?
        WHERE id = ? AND company_id = $companyId
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception($conn->error);
    }

    $stmt->bind_param(
        "iisdssssii",
        $vehicle_id,
        $contract_id,
        $category,
        $amount,
        $expense_date,
        $description,
        $receipt,
        $status,
        $approved_by,
        $id
    );

    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Expense updated successfully",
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