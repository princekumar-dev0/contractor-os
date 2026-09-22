<?php

header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Methods: PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");


if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}


require_once __DIR__ . "/../company_auth.php";

$ctx = requireCompanyUser();

$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager'], $ctx);



require_once __DIR__ . "/../config/db.php";


if ($_SERVER["REQUEST_METHOD"] !== "PUT") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only PUT method is allowed"
    ]);

    exit;
}


$data = json_decode(
    file_get_contents("php://input"),
    true
);


if (!is_array($data)) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON data"
    ]);

    exit;
}


$id = intval($data["id"] ?? 0);


if ($id <= 0) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Valid vehicle ID is required"
    ]);

    exit;
}


/*
|--------------------------------------------------------------------------
| Vehicle Data
|--------------------------------------------------------------------------
*/

$registration_no =
    trim($data["registration_no"] ?? "");

$model =
    trim($data["model"] ?? "");

$make =
    trim($data["make"] ?? "");

$year =
    intval($data["year"] ?? 0);

$vehicle_type =
    trim($data["vehicle_type"] ?? "");

$current_odometer =
    floatval($data["current_odometer"] ?? 0);

$status =
    trim($data["status"] ?? "active");

$contract_id =
    !empty($data["contract_id"])
        ? intval($data["contract_id"])
        : null;


/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

if ($registration_no === "") {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Registration number is required"
    ]);

    exit;
}


$allowedStatuses = [
    "active",
    "maintenance",
    "inactive"
];


if (!in_array($status, $allowedStatuses, true)) {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Invalid vehicle status"
    ]);

    exit;
}


/*
|--------------------------------------------------------------------------
| Verify Contract Belongs To Company
|--------------------------------------------------------------------------
*/

if ($contract_id !== null && $contract_id > 0) {

    assertCompanyRecord(
        $conn,
        "contracts",
        $contract_id,
        $companyId
    );

}


/*
|--------------------------------------------------------------------------
| Update Vehicle
|--------------------------------------------------------------------------
*/

$sql = "
    UPDATE vehicles
    SET
        registration_no = ?,
        model = ?,
        make = ?,
        year = ?,
        vehicle_type = ?,
        current_odometer = ?,
        status = ?,
        contract_id = ?
    WHERE id = ?
      AND company_id = ?
";


$stmt = $conn->prepare($sql);


if (!$stmt) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to prepare update query",
        "error" => $conn->error
    ]);

    exit;
}


/*
|--------------------------------------------------------------------------
| IMPORTANT:
| s s s i s d s i i i
|--------------------------------------------------------------------------
*/

$stmt->bind_param(
    "sssisdsiii",
    $registration_no,
    $model,
    $make,
    $year,
    $vehicle_type,
    $current_odometer,
    $status,
    $contract_id,
    $id,
    $companyId
);


if (!$stmt->execute()) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to update vehicle",
        "error" => $stmt->error
    ]);

    $stmt->close();
    $conn->close();

    exit;
}


/*
|--------------------------------------------------------------------------
| Check Whether Vehicle Exists
|--------------------------------------------------------------------------
*/

if ($stmt->affected_rows === 0) {

    /*
     * affected_rows can be 0 when the submitted values
     * are identical to existing values.
     *
     * Therefore verify that the vehicle belongs to this company.
     */

    $checkSql = "
        SELECT id
        FROM vehicles
        WHERE id = ?
          AND company_id = ?
        LIMIT 1
    ";

    $checkStmt = $conn->prepare($checkSql);

    $checkStmt->bind_param(
        "ii",
        $id,
        $companyId
    );

    $checkStmt->execute();

    $result = $checkStmt->get_result();

    if ($result->num_rows === 0) {

        $checkStmt->close();
        $stmt->close();
        $conn->close();

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Vehicle not found for this company"
        ]);

        exit;
    }

    $checkStmt->close();
}


/*
|--------------------------------------------------------------------------
| Return Updated Vehicle
|--------------------------------------------------------------------------
*/

$getSql = "
    SELECT
        id,
        company_id,
        registration_no,
        model,
        make,
        year,
        vehicle_type,
        current_odometer,
        status,
        contract_id,
        created_at
    FROM vehicles
    WHERE id = ?
      AND company_id = ?
    LIMIT 1
";


$getStmt = $conn->prepare($getSql);

$getStmt->bind_param(
    "ii",
    $id,
    $companyId
);

$getStmt->execute();

$result = $getStmt->get_result();

$vehicle = $result->fetch_assoc();


/*
|--------------------------------------------------------------------------
| Success Response
|--------------------------------------------------------------------------
*/

echo json_encode([
    "success" => true,
    "message" => "Vehicle updated successfully",
    "vehicle" => $vehicle
]);


$getStmt->close();
$stmt->close();
$conn->close();

?>