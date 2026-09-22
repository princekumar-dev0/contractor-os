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
requireRoles(['admin', 'manager'], $ctx);


require_once __DIR__ . "/../config/db.php";

try {

    // ============================================================
    // METHOD CHECK
    // ============================================================

    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only PUT method is allowed"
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
    // DRIVER ID
    // ============================================================

    $id = (int)(
        $data['id'] ?? 0
    );


    if ($id <= 0) {

        throw new Exception(
            "Valid driver ID is required"
        );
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
     * Store an empty optional license as NULL.
     *
     * This matches the current database structure:
     *
     * license_no varchar(100) DEFAULT NULL
     *
     * and avoids collisions with:
     *
     * UNIQUE(company_id, license_no)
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
            "Invalid status"
        );
    }


    // ============================================================
    // CHECK DRIVER BELONGS TO COMPANY
    // ============================================================

    $driverCheck = $conn->prepare(
        "
        SELECT id
        FROM drivers
        WHERE id = ?
          AND company_id = ?
        LIMIT 1
        "
    );


    if (!$driverCheck) {

        throw new Exception(
            "Failed to prepare driver check: " .
            $conn->error
        );
    }


    $driverCheck->bind_param(
        "ii",
        $id,
        $companyId
    );


    $driverCheck->execute();

    $driverResult =
        $driverCheck->get_result();


    if ($driverResult->num_rows === 0) {

        $driverCheck->close();

        throw new Exception(
            "Driver not found for this company"
        );
    }


    $driverCheck->close();


    // ============================================================
    // CHECK DUPLICATE LICENSE
    // ============================================================

    /*
     * Current database:
     *
     * UNIQUE(company_id, license_no)
     *
     * Exclude the driver currently being edited.
     */

    if ($license_no !== null) {

        $licenseCheck = $conn->prepare(
            "
            SELECT id
            FROM drivers
            WHERE license_no = ?
              AND company_id = ?
              AND id <> ?
            LIMIT 1
            "
        );


        if (!$licenseCheck) {

            throw new Exception(
                "Failed to prepare license check: " .
                $conn->error
            );
        }


        $licenseCheck->bind_param(
            "sii",
            $license_no,
            $companyId,
            $id
        );


        $licenseCheck->execute();

        $licenseResult =
            $licenseCheck->get_result();


        if ($licenseResult->num_rows > 0) {

            $licenseCheck->close();

            throw new Exception(
                "License number already exists"
            );
        }


        $licenseCheck->close();
    }


    // ============================================================
    // CHECK ASSIGNED VEHICLE
    // ============================================================

    /*
     * Current database uses:
     *
     * FOREIGN KEY
     * (company_id, assigned_vehicle_id)
     *
     * REFERENCES vehicles(company_id, id)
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
    // UPDATE DRIVER
    // ============================================================

    $sql = "
        UPDATE drivers
        SET
            name = ?,
            phone = ?,
            license_no = ?,
            license_expiry = ?,
            joining_date = ?,
            salary = ?,
            assigned_vehicle_id = ?,
            status = ?
        WHERE id = ?
          AND company_id = ?
    ";


    $stmt = $conn->prepare($sql);


    if (!$stmt) {

        throw new Exception(
            "Failed to prepare driver update: " .
            $conn->error
        );
    }


    $stmt->bind_param(
        "sssssdisii",
        $name,
        $phone,
        $license_no,
        $license_expiry,
        $joining_date,
        $salary,
        $assigned_vehicle_id,
        $status,
        $id,
        $companyId
    );


    // ============================================================
    // EXECUTE
    // ============================================================

    if (!$stmt->execute()) {

        throw new Exception(
            "Failed to update driver: " .
            $stmt->error
        );
    }


    // ============================================================
    // SUCCESS
    // ============================================================

    echo json_encode([

        "success" => true,

        "message" =>
            "Driver updated successfully"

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