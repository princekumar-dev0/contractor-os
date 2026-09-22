<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: " . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../company_auth.php";
require_once __DIR__ . "/../config/db.php";

try {

    /*
    |--------------------------------------------------------------------------
    | AUTHENTICATION
    |--------------------------------------------------------------------------
    */

    $ctx = requireCompanyUser();
    $companyId = (int)$ctx["company_id"];
requireRoles(['admin', 'manager', 'accountant'], $ctx);



    /*
    |--------------------------------------------------------------------------
    | METHOD CHECK
    |--------------------------------------------------------------------------
    */

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {

        http_response_code(405);

        echo json_encode([
            "success" => false,
            "message" => "Only GET method is allowed"
        ]);

        exit;
    }


    /*
    |--------------------------------------------------------------------------
    | VEHICLES
    |--------------------------------------------------------------------------
    */

    $vehicleQuery = "
        SELECT COUNT(*) AS total
        FROM vehicles
        WHERE company_id = $companyId
    ";

    $vehicleResult = $conn->query($vehicleQuery);

    if (!$vehicleResult) {
        throw new Exception(
            "Vehicle query failed: " . $conn->error
        );
    }

    $vehicles = $vehicleResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | DRIVERS
    |--------------------------------------------------------------------------
    */

    $driverQuery = "
        SELECT
            COUNT(*) AS total,
            SUM(
                CASE
                    WHEN status = 'active'
                    THEN 1
                    ELSE 0
                END
            ) AS active
        FROM drivers
        WHERE company_id = $companyId
    ";

    $driverResult = $conn->query($driverQuery);

    if (!$driverResult) {
        throw new Exception(
            "Driver query failed: " . $conn->error
        );
    }

    $drivers = $driverResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | CONTRACTS
    |--------------------------------------------------------------------------
    */

    $contractQuery = "
        SELECT
            COUNT(*) AS total,
            SUM(
                CASE
                    WHEN status = 'active'
                    THEN 1
                    ELSE 0
                END
            ) AS active
        FROM contracts
        WHERE company_id = $companyId
    ";

    $contractResult = $conn->query($contractQuery);

    if (!$contractResult) {
        throw new Exception(
            "Contract query failed: " . $conn->error
        );
    }

    $contracts = $contractResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | TRIPS
    |--------------------------------------------------------------------------
    */

    $tripQuery = "
        SELECT
            COUNT(*) AS total,
            COALESCE(SUM(distance), 0) AS total_distance
        FROM trips
        WHERE company_id = $companyId
    ";

    $tripResult = $conn->query($tripQuery);

    if (!$tripResult) {
        throw new Exception(
            "Trip query failed: " . $conn->error
        );
    }

    $trips = $tripResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | FUEL RECORDS
    |--------------------------------------------------------------------------
    */

    $fuelQuery = "
        SELECT
            COUNT(*) AS total_records,
            COALESCE(SUM(litres), 0) AS total_litres,
            COALESCE(SUM(amount), 0) AS total_amount
        FROM fuel_records
        WHERE company_id = $companyId
    ";

    $fuelResult = $conn->query($fuelQuery);

    if (!$fuelResult) {
        throw new Exception(
            "Fuel query failed: " . $conn->error
        );
    }

    $fuel = $fuelResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | MAINTENANCE
    |--------------------------------------------------------------------------
    */

    $maintenanceQuery = "
        SELECT
            COUNT(*) AS total_records,
            COALESCE(SUM(cost), 0) AS total_cost
        FROM maintenance
        WHERE company_id = $companyId
    ";

    $maintenanceResult = $conn->query($maintenanceQuery);

    if (!$maintenanceResult) {
        throw new Exception(
            "Maintenance query failed: " . $conn->error
        );
    }

    $maintenance = $maintenanceResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | EXPENSES
    |--------------------------------------------------------------------------
    */

    $expenseQuery = "
        SELECT
            COUNT(*) AS total_records,

            COALESCE(
                SUM(amount),
                0
            ) AS total_amount,

            COALESCE(
                SUM(
                    CASE
                        WHEN status = 'pending'
                        THEN amount
                        ELSE 0
                    END
                ),
                0
            ) AS pending_amount,

            COALESCE(
                SUM(
                    CASE
                        WHEN status = 'approved'
                        THEN amount
                        ELSE 0
                    END
                ),
                0
            ) AS approved_amount

        FROM expenses
        WHERE company_id = $companyId
    ";

    $expenseResult = $conn->query($expenseQuery);

    if (!$expenseResult) {
        throw new Exception(
            "Expense query failed: " . $conn->error
        );
    }

    $expenses = $expenseResult->fetch_assoc();


    /*
    |--------------------------------------------------------------------------
    | FINAL RESPONSE
    |--------------------------------------------------------------------------
    */

    echo json_encode([

        "success" => true,

        "summary" => [

            /*
            |--------------------------------------------------------------------------
            | VEHICLES
            |--------------------------------------------------------------------------
            */

            "vehicles" => [
                "total" =>
                    (int)($vehicles["total"] ?? 0)
            ],


            /*
            |--------------------------------------------------------------------------
            | DRIVERS
            |--------------------------------------------------------------------------
            */

            "drivers" => [
                "total" =>
                    (int)($drivers["total"] ?? 0),

                "active" =>
                    (int)($drivers["active"] ?? 0)
            ],


            /*
            |--------------------------------------------------------------------------
            | CONTRACTS
            |--------------------------------------------------------------------------
            */

            "contracts" => [
                "total" =>
                    (int)($contracts["total"] ?? 0),

                "active" =>
                    (int)($contracts["active"] ?? 0)
            ],


            /*
            |--------------------------------------------------------------------------
            | TRIPS
            |--------------------------------------------------------------------------
            */

            "trips" => [
                "total" =>
                    (int)($trips["total"] ?? 0),

                "total_distance" =>
                    (float)($trips["total_distance"] ?? 0)
            ],


            /*
            |--------------------------------------------------------------------------
            | FUEL
            |--------------------------------------------------------------------------
            */

            "fuel" => [

                "total_records" =>
                    (int)(
                        $fuel["total_records"] ?? 0
                    ),

                "total_litres" =>
                    (float)(
                        $fuel["total_litres"] ?? 0
                    ),

                "total_amount" =>
                    (float)(
                        $fuel["total_amount"] ?? 0
                    )
            ],


            /*
            |--------------------------------------------------------------------------
            | MAINTENANCE
            |--------------------------------------------------------------------------
            */

            "maintenance" => [

                "total_records" =>
                    (int)(
                        $maintenance["total_records"] ?? 0
                    ),

                "total_cost" =>
                    (float)(
                        $maintenance["total_cost"] ?? 0
                    )
            ],


            /*
            |--------------------------------------------------------------------------
            | EXPENSES
            |--------------------------------------------------------------------------
            */

            "expenses" => [

                "total_records" =>
                    (int)(
                        $expenses["total_records"] ?? 0
                    ),

                "total_amount" =>
                    (float)(
                        $expenses["total_amount"] ?? 0
                    ),

                "pending_amount" =>
                    (float)(
                        $expenses["pending_amount"] ?? 0
                    ),

                "approved_amount" =>
                    (float)(
                        $expenses["approved_amount"] ?? 0
                    )
            ]

        ]
    ]);

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}