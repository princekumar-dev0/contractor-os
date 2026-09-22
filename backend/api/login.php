<?php

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => false,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);
    ini_set('session.use_strict_mode', '1');
session_start();
}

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


/*
|--------------------------------------------------------------------------
| DATABASE
|--------------------------------------------------------------------------
*/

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


    $email = trim(
        $input["email"] ?? ""
    );

    $email = strtolower($email);

    $password =
        $input["password"] ?? "";


    /*
    |--------------------------------------------------------------------------
    | VALIDATION
    |--------------------------------------------------------------------------
    */

    if (
        $email === "" ||
        $password === ""
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Email and password are required."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | FIND USER
    |--------------------------------------------------------------------------
    */

    $stmt = $conn->prepare("
        SELECT
            id,
            company_id,
            name,
            email,
            password,
            role,
            phone,
            status
        FROM users
        WHERE email = ?
        LIMIT 1
    ");


    if (!$stmt) {

        throw new Exception(
            "Failed to prepare login query."
        );
    }


    $stmt->bind_param(
        "s",
        $email
    );


    $stmt->execute();


    $result =
        $stmt->get_result();


    /*
    |--------------------------------------------------------------------------
    | USER NOT FOUND
    |--------------------------------------------------------------------------
    */

    if ($result->num_rows === 0) {

        $stmt->close();

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | USER
    |--------------------------------------------------------------------------
    */

    $user =
        $result->fetch_assoc();


    $stmt->close();


    /*
    |--------------------------------------------------------------------------
    | ACCOUNT STATUS
    |--------------------------------------------------------------------------
    */

    if ($user["status"] !== "active") {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" =>
                "Your account is inactive. Please contact administrator."
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | PASSWORD
    |--------------------------------------------------------------------------
    */

    if (
        !password_verify(
            $password,
            $user["password"]
        )
    ) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password."
        ]);

        exit;
    }


    // A company account can log in only while its tenant is active.
    if ($user["company_id"] !== null) {
        $companyStmt = $conn->prepare("SELECT status FROM companies WHERE id = ? LIMIT 1");
        $companyIdCheck = (int)$user["company_id"];
        $companyStmt->bind_param("i", $companyIdCheck);
        $companyStmt->execute();
        $company = $companyStmt->get_result()->fetch_assoc();
        $companyStmt->close();
        if (!$company || $company["status"] !== "active") {
            http_response_code(403);
            echo json_encode(["success"=>false,"message"=>"This company account is not active."]);
            exit;
        }
    }

    $user["role"] = strtolower(trim((string)$user["role"]));

    /*
    |--------------------------------------------------------------------------
    | REGENERATE SESSION
    |--------------------------------------------------------------------------
    */

    session_regenerate_id(true);


    /*
    |--------------------------------------------------------------------------
    | SESSION USER
    |--------------------------------------------------------------------------
    |
    | company_id can be NULL.
    |
    | NULL = ContractorOS platform admin
    |
    | number = company user
    |
    */

    $_SESSION["user"] = [

        "id" =>
            (int) $user["id"],

        "name" =>
            $user["name"],

        "email" =>
            $user["email"],

        "role" =>
            $user["role"],

        "phone" =>
            $user["phone"],

        "status" =>
            $user["status"],

        "company_id" =>
            $user["company_id"] !== null
                ? (int) $user["company_id"]
                : null

    ];


    /*
    |--------------------------------------------------------------------------
    | COMPANY SESSION
    |--------------------------------------------------------------------------
    */

    $_SESSION["company_id"] =
        $user["company_id"] !== null
            ? (int) $user["company_id"]
            : null;


    /*
    |--------------------------------------------------------------------------
    | LOGIN SUCCESS
    |--------------------------------------------------------------------------
    */

    echo json_encode([

        "success" => true,

        "message" =>
            "Login successful.",

        "user" =>
            $_SESSION["user"]

    ]);


} catch (Throwable $e) {

    error_log(
        "Login Error: " .
        $e->getMessage()
    );


    http_response_code(500);

    echo json_encode([

        "success" => false,

        "message" =>
            "Server error. Please try again later."

    ]);

}

?>