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
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    // ============================================================
    // METHOD CHECK
    // ============================================================

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only POST method is allowed"
        ]);

        exit;
    }


    // ============================================================
    // READ JSON
    // ============================================================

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


    // ============================================================
    // DRIVER DATA
    // ============================================================

    $name = trim(
        $data['name'] ?? ''
    );

    $phone = trim(
        $data['phone'] ?? ''
    );

    $license_no = trim(
        $data['license_no'] ?? ''
    );

    /*
     * IMPORTANT:
     * The database allows license_no to be NULL.
     *
     * Since license_no is part of:
     *
     * (company_id, license_no)
     *
     * unique key, an empty string would cause multiple
     * drivers without licenses to conflict.
     *
     * Therefore blank license numbers are stored as NULL.
     */

    $license_no = (
        $license_no === ''
    )
        ? null
        : $license_no;


    $license_expiry = !empty(
        $data['license_expiry']
    )
        ? $data['license_expiry']
        : null;


    $joining_date = !empty(
        $data['joining_date']
    )
        ? $data['joining_date']
        : null;


    $salary = isset(
        $data['salary']
    )
        ? (float)$data['salary']
        : 0;


    $assigned_vehicle_id = !empty(
        $data['assigned_vehicle_id']
    )
        ? (int)$data['assigned_vehicle_id']
        : null;


    $status = $data['status'] ?? 'active';


    // ============================================================
    // VALIDATION
    // ============================================================

    if ($name === '') {

        throw new Exception(
            "Driver name is required"
        );
    }


    $allowed_status = [
        'active',
        'inactive',
        'on_leave'
    ];


    if (!in_array(
        $status,
        $allowed_status,
        true
    )) {

        throw new Exception(
            "Invalid driver status"
        );
    }


    // ============================================================
    // CHECK DUPLICATE LICENSE
    // ============================================================

    if ($license_no !== null) {

        $check = $conn->prepare(
            "
            SELECT id
            FROM drivers
            WHERE license_no = ?
              AND company_id = ?
            LIMIT 1
            "
        );

        if (!$check) {

            throw new Exception(
                "Failed to prepare license check: " .
                $conn->error
            );
        }


        $check->bind_param(
            "si",
            $license_no,
            $companyId
        );


        $check->execute();

        $result = $check->get_result();


        if ($result->num_rows > 0) {

            $check->close();

            throw new Exception(
                "License number already exists"
            );
        }


        $check->close();
    }


    // ============================================================
    // CHECK ASSIGNED VEHICLE
    // ============================================================

    /*
     * Current database has:
     *
     * FOREIGN KEY (company_id, assigned_vehicle_id)
     * REFERENCES vehicles(company_id, id)
     *
     * Therefore the vehicle must belong to the same company.
     */

    if ($assigned_vehicle_id !== null) {

        assertCompanyRecord(
            $conn,
            "vehicles",
            $assigned_vehicle_id,
            $companyId
        );
    }


    // ============================================================
    // INSERT DRIVER
    // ============================================================

    $sql = "
        INSERT INTO drivers
        (
            company_id,
            name,
            phone,
            license_no,
            license_expiry,
            joining_date,
            salary,
            assigned_vehicle_id,
            status
        )
        VALUES
        (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
        )
    ";


    $stmt = $conn->prepare($sql);


    if (!$stmt) {

        throw new Exception(
            "Failed to prepare driver insert: " .
            $conn->error
        );
    }


    $stmt->bind_param(
        "isssssdis",
        $companyId,
        $name,
        $phone,
        $license_no,
        $license_expiry,
        $joining_date,
        $salary,
        $assigned_vehicle_id,
        $status
    );


    // ============================================================
    // EXECUTE
    // ============================================================

    if (!$stmt->execute()) {

        throw new Exception(
            "Failed to create driver: " .
            $stmt->error
        );
    }


    // ============================================================
    // SUCCESS
    // ============================================================

    echo json_encode([

        "success" => true,

        "message" =>
            "Driver created successfully",

        "driver_id" =>
            $stmt->insert_id

    ]);


    $stmt->close();
    $conn->close();


} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([

        "success" => false,

        "message" =>
            $e->getMessage()

    ]);

}

?>