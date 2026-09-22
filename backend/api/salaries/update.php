<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: PUT, OPTIONS");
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

    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only PUT method is allowed"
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

    $driver_id = isset($data['driver_id'])
        ? (int)$data['driver_id']
        : 0;

    $month = trim($data['month'] ?? '');

    $basic_salary = isset($data['basic_salary'])
        ? (float)$data['basic_salary']
        : 0;

    $overtime = isset($data['overtime'])
        ? (float)$data['overtime']
        : 0;

    $advance = isset($data['advance'])
        ? (float)$data['advance']
        : 0;

    $adjustment = isset($data['adjustment'])
        ? (float)$data['adjustment']
        : 0;

    $payment_status = $data['payment_status'] ?? 'pending';

    $paid_date = !empty($data['paid_date'])
        ? $data['paid_date']
        : null;


    if ($id <= 0) {
        throw new Exception("Salary ID is required");
    }

    if ($driver_id <= 0) {
        throw new Exception("Driver is required");
    }

    if ($month === '') {
        throw new Exception("Salary month is required");
    }

    if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
        throw new Exception("Month must be in YYYY-MM format");
    }

    if (!in_array($payment_status, ['pending', 'paid'])) {
        throw new Exception("Invalid payment status");
    }


    // ================= CHECK SALARY =================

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

    assertCompanyRecord($conn, 'drivers', $driver_id, $companyId);

    $duplicate = $conn->prepare("SELECT id FROM salaries WHERE company_id=? AND driver_id=? AND month=? AND id<>? LIMIT 1");
    $duplicate->bind_param('iisi', $companyId, $driver_id, $month, $id);
    $duplicate->execute();
    if ($duplicate->get_result()->num_rows > 0) { $duplicate->close(); throw new Exception('Salary record already exists for this driver and month'); }
    $duplicate->close();

    // ================= CALCULATE NET =================

    $net_salary =
        $basic_salary +
        $overtime +
        $adjustment -
        $advance;


    if ($payment_status === 'pending') {
        $paid_date = null;
    }


    // ================= UPDATE =================

    $sql = "
        UPDATE salaries
        SET
            driver_id = ?,
            month = ?,
            basic_salary = ?,
            overtime = ?,
            advance = ?,
            adjustment = ?,
            net_salary = ?,
            payment_status = ?,
            paid_date = ?
        WHERE id = ? AND company_id = $companyId
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception(
            "Database prepare failed: " . $conn->error
        );
    }

    $stmt->bind_param(
        "isddddsssi",
        $driver_id,
        $month,
        $basic_salary,
        $overtime,
        $advance,
        $adjustment,
        $net_salary,
        $payment_status,
        $paid_date,
        $id
    );

    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Salary updated successfully",
        "net_salary" => $net_salary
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