<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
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

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only POST method is allowed"
        ]);

        exit;
    }

    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) {
        throw new Exception("Invalid JSON data");
    }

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


    // ================= VALIDATION =================

    if ($driver_id <= 0) {
        throw new Exception("Driver is required");
    }

    if ($month === '') {
        throw new Exception("Salary month is required");
    }

    if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
        throw new Exception("Month must be in YYYY-MM format");
    }

    $allowed_status = ['pending', 'paid'];

    if (!in_array($payment_status, $allowed_status)) {
        throw new Exception("Invalid payment status");
    }


    // ================= CHECK DRIVER =================

    $driverCheck = $conn->prepare(
        "SELECT id FROM drivers WHERE id = ? AND company_id = $companyId LIMIT 1"
    );

    $driverCheck->bind_param("i", $driver_id);
    $driverCheck->execute();

    $driverResult = $driverCheck->get_result();

    if ($driverResult->num_rows === 0) {
        throw new Exception("Selected driver does not exist");
    }

    $driverCheck->close();


    // ================= CHECK DUPLICATE =================

    $duplicateCheck = $conn->prepare(
        "SELECT id
         FROM salaries
         WHERE company_id = ?
         AND driver_id = ?
         AND month = ?
         LIMIT 1"
    );

    $duplicateCheck->bind_param(
        "iis",
        $companyId,
        $driver_id,
        $month
    );

    $duplicateCheck->execute();

    $duplicateResult = $duplicateCheck->get_result();

    if ($duplicateResult->num_rows > 0) {
        throw new Exception(
            "Salary record already exists for this driver and month"
        );
    }

    $duplicateCheck->close();


    // ================= CALCULATE NET SALARY =================

    $net_salary =
        $basic_salary +
        $overtime +
        $adjustment -
        $advance;


    // ================= PAID DATE =================

    if ($payment_status === 'pending') {
        $paid_date = null;
    }


    // ================= INSERT =================

    $sql = "
        INSERT INTO salaries
        (
            company_id,
            driver_id,
            month,
            basic_salary,
            overtime,
            advance,
            adjustment,
            net_salary,
            payment_status,
            paid_date
        )
        VALUES ($companyId, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception(
            "Database prepare failed: " . $conn->error
        );
    }

    $stmt->bind_param(
        "isddddsss",
        $driver_id,
        $month,
        $basic_salary,
        $overtime,
        $advance,
        $adjustment,
        $net_salary,
        $payment_status,
        $paid_date
    );

    $stmt->execute();


    echo json_encode([
        "success" => true,
        "message" => "Salary created successfully",
        "salary_id" => $stmt->insert_id,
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