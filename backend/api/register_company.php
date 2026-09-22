<?php

ini_set('session.use_strict_mode', '1');
session_start();

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");


/*
|--------------------------------------------------------------------------
| OPTIONS
|--------------------------------------------------------------------------
*/

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {

    http_response_code(200);

    echo json_encode([
        "success" => true
    ]);

    exit;
}


require_once __DIR__ . "/config/db.php";


try {

    /*
    |--------------------------------------------------------------------------
    | METHOD
    |--------------------------------------------------------------------------
    */

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only POST requests are allowed."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | INPUT
    |--------------------------------------------------------------------------
    */

    $input = json_decode(
        file_get_contents("php://input"),
        true
    );


    if (!is_array($input)) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid request data."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | COMPANY DATA
    |--------------------------------------------------------------------------
    */

    $companyName =
        trim($input["company_name"] ?? "");

    $companyEmail =
        trim($input["company_email"] ?? "");

    $companyPhone =
        trim($input["company_phone"] ?? "");

    $companyAddress =
        trim($input["company_address"] ?? "");


    /*
    |--------------------------------------------------------------------------
    | OWNER DATA
    |--------------------------------------------------------------------------
    */

    $ownerName =
        trim($input["owner_name"] ?? "");

    $ownerEmail =
        trim($input["owner_email"] ?? "");

    $ownerPassword =
        $input["owner_password"] ?? "";

    $ownerPhone =
        trim($input["owner_phone"] ?? "");


    /*
    |--------------------------------------------------------------------------
    | VALIDATION
    |--------------------------------------------------------------------------
    */

    if (
        $companyName === "" ||
        $companyEmail === "" ||
        $ownerName === "" ||
        $ownerEmail === "" ||
        $ownerPassword === ""
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" =>
                "Company name, company email, owner name, owner email and password are required."
        ]);

        exit;
    }


    if (
        !filter_var(
            $companyEmail,
            FILTER_VALIDATE_EMAIL
        )
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" =>
                "Invalid company email."
        ]);

        exit;
    }


    if (
        !filter_var(
            $ownerEmail,
            FILTER_VALIDATE_EMAIL
        )
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" =>
                "Invalid owner email."
        ]);

        exit;
    }


    if (
        strlen($ownerPassword) < 6
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" =>
                "Owner password must be at least 6 characters."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | CHECK COMPANY EMAIL
    |--------------------------------------------------------------------------
    */

    $stmt = $conn->prepare("
        SELECT id
        FROM companies
        WHERE email = ?
        LIMIT 1
    ");


    $stmt->bind_param(
        "s",
        $companyEmail
    );


    $stmt->execute();


    $result =
        $stmt->get_result();


    if ($result->num_rows > 0) {

        $stmt->close();

        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" =>
                "A company with this email already exists."
        ]);

        exit;
    }


    $stmt->close();


    /*
    |--------------------------------------------------------------------------
    | CHECK OWNER EMAIL
    |--------------------------------------------------------------------------
    */

    $stmt = $conn->prepare("
        SELECT id
        FROM users
        WHERE email = ?
        LIMIT 1
    ");


    $stmt->bind_param(
        "s",
        $ownerEmail
    );


    $stmt->execute();


    $result =
        $stmt->get_result();


    if ($result->num_rows > 0) {

        $stmt->close();

        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" =>
                "An account with this owner email already exists."
        ]);

        exit;
    }


    $stmt->close();


    /*
    |--------------------------------------------------------------------------
    | TRANSACTION
    |--------------------------------------------------------------------------
    */

    $conn->begin_transaction();


    /*
    |--------------------------------------------------------------------------
    | CREATE COMPANY
    |--------------------------------------------------------------------------
    */

    $stmt = $conn->prepare("
        INSERT INTO companies
        (
            name,
            email,
            phone,
            address,
            status
        )
        VALUES
        (
            ?,
            ?,
            ?,
            ?,
            'active'
        )
    ");


    $stmt->bind_param(
        "ssss",
        $companyName,
        $companyEmail,
        $companyPhone,
        $companyAddress
    );


    $stmt->execute();


    $companyId =
        $conn->insert_id;


    $stmt->close();


    /*
    |--------------------------------------------------------------------------
    | HASH OWNER PASSWORD
    |--------------------------------------------------------------------------
    */

    $hashedPassword =
        password_hash(
            $ownerPassword,
            PASSWORD_DEFAULT
        );


    /*
    |--------------------------------------------------------------------------
    | CREATE COMPANY OWNER
    |--------------------------------------------------------------------------
    */

    $ownerRole = "admin";

    $status = "active";


    $stmt = $conn->prepare("
        INSERT INTO users
        (
            company_id,
            name,
            email,
            password,
            role,
            phone,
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
            ?
        )
    ");


    $stmt->bind_param(
        "issssss",
        $companyId,
        $ownerName,
        $ownerEmail,
        $hashedPassword,
        $ownerRole,
        $ownerPhone,
        $status
    );


    $stmt->execute();


    $ownerId =
        $conn->insert_id;


    $stmt->close();


    /*
    |--------------------------------------------------------------------------
    | COMMIT
    |--------------------------------------------------------------------------
    */

    $conn->commit();


    /*
    |--------------------------------------------------------------------------
    | SUCCESS
    |--------------------------------------------------------------------------
    */

    echo json_encode([

        "success" => true,

        "message" =>
            "Company registered successfully.",

        "company" => [

            "id" =>
                (int) $companyId,

            "name" =>
                $companyName,

            "email" =>
                $companyEmail

        ],

        "owner" => [

            "id" =>
                (int) $ownerId,

            "name" =>
                $ownerName,

            "email" =>
                $ownerEmail,

            "role" =>
                "admin"

        ]

    ]);


} catch (Throwable $e) {

    /*
    |--------------------------------------------------------------------------
    | ROLLBACK
    |--------------------------------------------------------------------------
    */

    if (
        $conn->connect_errno === 0
    ) {

        try {

            $conn->rollback();

        } catch (Throwable $rollbackError) {

        }

    }


    error_log(
        "Company Registration Error: " .
        $e->getMessage()
    );


    http_response_code(500);

    echo json_encode([

        "success" => false,

        "message" =>
            "Unable to register company."

    ]);

}

?>