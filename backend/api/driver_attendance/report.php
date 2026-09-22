<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'driver'], $ctx);


require_once __DIR__ . "/../config/db.php";

$driverFilter = '';
if ($ctx['role'] === 'driver') {
    $driverId = getCurrentDriverId($conn, $companyId, $ctx['user']);
    $driverFilter = ' AND da.driver_id = ' . $driverId;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET method is allowed"
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| GET PARAMETERS
|--------------------------------------------------------------------------
*/

$driver_id = intval($_GET["driver_id"] ?? 0);
$from_date = trim($_GET["from_date"] ?? "");
$to_date = trim($_GET["to_date"] ?? "");

/*
|--------------------------------------------------------------------------
| BASE QUERY
|--------------------------------------------------------------------------
*/

$sql = "
    SELECT
        da.id,
        da.driver_id,
        d.name AS driver_name,
        da.attendance_date,
        da.status,
        da.remarks,
        da.created_at
    FROM driver_attendance da
    INNER JOIN drivers d
        ON d.id = da.driver_id AND d.company_id = $companyId
    WHERE da.company_id = $companyId$driverFilter
";

$params = [];
$types = "";

/*
|--------------------------------------------------------------------------
| DRIVER FILTER
|--------------------------------------------------------------------------
*/

if ($driver_id > 0) {
    $sql .= " AND da.driver_id = ?";
    $params[] = $driver_id;
    $types .= "i";
}

/*
|--------------------------------------------------------------------------
| FROM DATE
|--------------------------------------------------------------------------
*/

if ($from_date !== "") {
    $sql .= " AND da.attendance_date >= ?";
    $params[] = $from_date;
    $types .= "s";
}

/*
|--------------------------------------------------------------------------
| TO DATE
|--------------------------------------------------------------------------
*/

if ($to_date !== "") {
    $sql .= " AND da.attendance_date <= ?";
    $params[] = $to_date;
    $types .= "s";
}

$sql .= "
    ORDER BY da.attendance_date DESC, da.id DESC
";

/*
|--------------------------------------------------------------------------
| PREPARE
|--------------------------------------------------------------------------
*/

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare report query",
        "error" => $conn->error
    ]);

    exit;
}

/*
|--------------------------------------------------------------------------
| BIND PARAMETERS
|--------------------------------------------------------------------------
*/

if (!empty($params)) {
    $stmt->bind_param(
        $types,
        ...$params
    );
}

/*
|--------------------------------------------------------------------------
| EXECUTE
|--------------------------------------------------------------------------
*/

if (!$stmt->execute()) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to execute report query",
        "error" => $stmt->error
    ]);

    $stmt->close();
    $conn->close();

    exit;
}

$result = $stmt->get_result();

/*
|--------------------------------------------------------------------------
| BUILD RECORDS
|--------------------------------------------------------------------------
*/

$records = [];

$total = 0;
$present = 0;
$absent = 0;
$leave = 0;

while ($row = $result->fetch_assoc()) {

    $records[] = $row;

    $total++;

    if ($row["status"] === "present") {
        $present++;
    }

    if ($row["status"] === "absent") {
        $absent++;
    }

    if ($row["status"] === "leave") {
        $leave++;
    }
}

/*
|--------------------------------------------------------------------------
| PERCENTAGE
|--------------------------------------------------------------------------
*/

$percentage = $total > 0
    ? round(($present / $total) * 100)
    : 0;

/*
|--------------------------------------------------------------------------
| RESPONSE
|--------------------------------------------------------------------------
*/

echo json_encode([
    "success" => true,

    "summary" => [
        "total" => $total,
        "present" => $present,
        "absent" => $absent,
        "leave" => $leave,
        "percentage" => $percentage
    ],

    "count" => count($records),

    "attendance" => $records
]);

$stmt->close();
$conn->close();

?>