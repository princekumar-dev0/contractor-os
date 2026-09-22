<?php

session_start();

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");


// ============================================================
// OPTIONS / PREFLIGHT
// ============================================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {

    http_response_code(200);

    echo json_encode([
        "success" => true
    ]);

    exit;
}


// ============================================================
// METHOD CHECK
// ============================================================

if ($_SERVER["REQUEST_METHOD"] !== "GET") {

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Only GET requests are allowed."
    ]);

    exit;
}


// ============================================================
// DATABASE
// ============================================================

require_once __DIR__ . "/../company_auth.php";
$ctx = requireCompanyUser();
$companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant'], $ctx);


require_once __DIR__ . "/../config/db.php";


try {

    // ========================================================
    // AUTHENTICATION CHECK
    // ========================================================

    if (
        !isset($_SESSION["user"]) ||
        !is_array($_SESSION["user"])
    ) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Authentication required."
        ]);

        exit;
    }


    // ========================================================
    // GET USER
    // ========================================================

    $user = $_SESSION["user"];


    $userId = isset($user["id"])
        ? (int) $user["id"]
        : 0;


    $role = isset($user["role"])
        ? strtolower(trim($user["role"]))
        : "";


    $companyId = $user["company_id"] ?? null;


    // ========================================================
    // VALIDATE USER
    // ========================================================

    if ($userId <= 0) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid user session."
        ]);

        exit;
    }


    // ========================================================
    // COMPANY CHECK
    // ========================================================

    if ($companyId === null || (int) $companyId <= 0) {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "No company is associated with this account."
        ]);

        exit;
    }


    $companyId = (int) $companyId;


    // ========================================================
    // ROLE CHECK
    // ========================================================

    $allowedRoles = [
        "admin",
        "manager",
        "accountant"
    ];


    if (!in_array($role, $allowedRoles, true)) {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "You do not have permission to view contracts."
        ]);

        exit;
    }


    // ========================================================
    // FETCH CONTRACTS
    // ========================================================
    //
    // company_id is VERY IMPORTANT.
    //
    // It prevents Company 2 from seeing Company 1's contracts.
    //
    // ========================================================

    $sql = "
        SELECT
            id,
            company_id,
            contract_number,
            client_name,
            contract_type,
            start_date,
            end_date,
            vehicle_count,
            rate_type,
            rate,
            fuel_condition,
            description,
            status,
            created_at
        FROM contracts
        WHERE company_id = ?
        ORDER BY id DESC
    ";


    $stmt = $conn->prepare($sql);


    if (!$stmt) {

        throw new Exception(
            "Failed to prepare contracts query: " .
            $conn->error
        );
    }


    $stmt->bind_param(
        "i",
        $companyId
    );


    if (!$stmt->execute()) {

        throw new Exception(
            "Failed to execute contracts query: " .
            $stmt->error
        );
    }


    $result = $stmt->get_result();


    $contracts = [];


    while ($row = $result->fetch_assoc()) {

        $contracts[] = [

            "id" =>
                (int) $row["id"],

            "company_id" =>
                (int) $row["company_id"],

            "contract_number" =>
                $row["contract_number"],

            "client_name" =>
                $row["client_name"],

            "contract_type" =>
                $row["contract_type"],

            "start_date" =>
                $row["start_date"],

            "end_date" =>
                $row["end_date"],

            "vehicle_count" =>
                $row["vehicle_count"],

            "rate_type" =>
                $row["rate_type"],

            "rate" =>
                $row["rate"],

            "fuel_condition" =>
                $row["fuel_condition"],

            "description" =>
                $row["description"],

            "status" =>
                $row["status"],

            "created_at" =>
                $row["created_at"]

        ];
    }


    $stmt->close();


    // ========================================================
    // SUCCESS
    // ========================================================

    echo json_encode([

        "success" => true,

        "count" =>
            count($contracts),

        "contracts" =>
            $contracts

    ]);


} catch (Throwable $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Server error while fetching contracts.",
        "error" => $e->getMessage(),
        "file" => $e->getFile(),
        "line" => $e->getLine()
    ]);
}


if (isset($conn) && $conn instanceof mysqli) {

    $conn->close();
}

?>