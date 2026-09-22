<?php
/**
 * ContractorOS shared authentication, tenant isolation and authorization.
 *
 * IMPORTANT:
 * - company_id always comes from the authenticated PHP session.
 * - The database connection is loaded at FILE SCOPE, not inside a function.
 *   Loading db.php inside requireCompanyUser() would make $conn local to that
 *   function and require_once would then prevent endpoint files from loading
 *   it again globally. That was the cause of the widespread invalid-JSON /
 *   HTTP 500 errors.
 */

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    session_start();
}

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: ' . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization, X-Requested-With');

if (!function_exists('cors')) {
    function cors(array $methods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']): void
    {
        header('Access-Control-Allow-Origin: ' . (getenv('CONTRACTOROS_FRONTEND_ORIGIN') ?: 'http://localhost:5173'));
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization, X-Requested-With');
        header('Access-Control-Allow-Methods: ' . implode(', ', $methods));

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            http_response_code(200);
            echo json_encode(['success' => true]);
            exit;
        }
    }
}

if (!function_exists('jsonResponse')) {
    function jsonResponse(array $payload, int $status = 200): void
    {
        http_response_code($status);
        echo json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );
        exit;
    }
}

if (!function_exists('readJsonBody')) {
    function readJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw ?: '', true);

        if (!is_array($data)) {
            jsonResponse([
                'success' => false,
                'message' => 'Invalid JSON request body.'
            ], 400);
        }

        return $data;
    }
}

/*
 * Load DB connection at global/file scope.
 * This makes $conn available to the endpoint after company_auth.php is loaded.
 */
require_once __DIR__ . '/config/db.php';

if (!function_exists('requireCompanyUser')) {
    function requireCompanyUser(): array
    {
        if (!isset($_SESSION['user']) || !is_array($_SESSION['user'])) {
            jsonResponse([
                'success' => false,
                'message' => 'Authentication required.'
            ], 401);
        }

        $user = $_SESSION['user'];
        $userId = (int)($user['id'] ?? 0);
        $companyId = isset($user['company_id']) && $user['company_id'] !== null
            ? (int)$user['company_id']
            : 0;
        $role = strtolower(trim((string)($user['role'] ?? '')));

        if ($userId <= 0) {
            jsonResponse([
                'success' => false,
                'message' => 'Invalid authenticated user.'
            ], 401);
        }

        if ($companyId <= 0) {
            jsonResponse([
                'success' => false,
                'message' => 'No company is associated with this account.'
            ], 403);
        }

        if (!in_array($role, ['admin', 'manager', 'accountant', 'driver'], true)) {
            jsonResponse([
                'success' => false,
                'message' => 'Your account has an invalid role.'
            ], 403);
        }

        /*
         * Re-check user/company status using the GLOBAL $conn.
         * No require/include is performed inside this function.
         */
        global $conn;

        if (!isset($conn) || !($conn instanceof mysqli)) {
            jsonResponse([
                'success' => false,
                'message' => 'Database connection is not available.'
            ], 500);
        }

        $statusStmt = $conn->prepare(
            'SELECT u.status AS user_status, c.status AS company_status
             FROM users u
             LEFT JOIN companies c ON c.id = u.company_id
             WHERE u.id = ? AND u.company_id = ?
             LIMIT 1'
        );

        if (!$statusStmt) {
            jsonResponse([
                'success' => false,
                'message' => 'Unable to verify account.'
            ], 500);
        }

        $statusStmt->bind_param('ii', $userId, $companyId);
        $statusStmt->execute();
        $statusRow = $statusStmt->get_result()->fetch_assoc();
        $statusStmt->close();

        if (!$statusRow || ($statusRow['user_status'] ?? '') !== 'active') {
            $_SESSION = [];
            jsonResponse([
                'success' => false,
                'message' => 'Your account is inactive.'
            ], 403);
        }

        if (($statusRow['company_status'] ?? '') !== 'active') {
            jsonResponse([
                'success' => false,
                'message' => 'This company account is not active.'
            ], 403);
        }

        $_SESSION['user_id'] = $userId;
        $_SESSION['company_id'] = $companyId;

        return [
            'id' => $userId,
            'role' => $role,
            'company_id' => $companyId,
            'user' => $user,
        ];
    }
}

if (!function_exists('requireRoles')) {
    function requireRoles(array $allowedRoles, ?array $ctx = null): array
    {
        $ctx = $ctx ?? requireCompanyUser();
        $role = strtolower(trim((string)($ctx['role'] ?? '')));

        $normalized = array_map(
            static fn($r) => strtolower(trim((string)$r)),
            $allowedRoles
        );

        if (!in_array($role, $normalized, true)) {
            jsonResponse([
                'success' => false,
                'message' => 'You are not authorized to perform this action.'
            ], 403);
        }

        return $ctx;
    }
}

if (!function_exists('requireAnyRole')) {
    function requireAnyRole(array $allowedRoles): array
    {
        return requireRoles($allowedRoles);
    }
}

if (!function_exists('getCurrentDriverId')) {
    function getCurrentDriverId(mysqli $conn, int $companyId, array $user): int
    {
        $phone = trim((string)($user['phone'] ?? ''));

        if ($phone === '') {
            jsonResponse([
                'success' => false,
                'message' => 'This driver account has no phone number linked to a driver.'
            ], 403);
        }

        $stmt = $conn->prepare(
            'SELECT id
             FROM drivers
             WHERE company_id = ? AND phone = ?
             LIMIT 2'
        );

        if (!$stmt) {
            jsonResponse([
                'success' => false,
                'message' => 'Unable to resolve driver account.'
            ], 500);
        }

        $stmt->bind_param('is', $companyId, $phone);
        $stmt->execute();
        $rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        $stmt->close();

        if (count($rows) === 0) {
            jsonResponse([
                'success' => false,
                'message' => 'No driver profile is linked to this account.'
            ], 403);
        }

        if (count($rows) > 1) {
            jsonResponse([
                'success' => false,
                'message' => 'Multiple driver profiles use this phone number. Ask an administrator to correct the profiles.'
            ], 409);
        }

        return (int)$rows[0]['id'];
    }
}

if (!function_exists('assertCompanyRecord')) {
    function assertCompanyRecord(mysqli $conn, string $table, int $id, int $companyId): void
    {
        $allowedTables = [
            'companies',
            'contracts',
            'drivers',
            'driver_attendance',
            'expenses',
            'fuel_records',
            'maintenance',
            'salaries',
            'trips',
            'vehicles',
            'users'
        ];

        if (!in_array($table, $allowedTables, true) || $id <= 0 || $companyId <= 0) {
            throw new InvalidArgumentException('Invalid company record.');
        }

        $stmt = $conn->prepare(
            "SELECT id FROM {$table} WHERE id = ? AND company_id = ? LIMIT 1"
        );

        if (!$stmt) {
            throw new RuntimeException($conn->error);
        }

        $stmt->bind_param('ii', $id, $companyId);
        $stmt->execute();
        $found = $stmt->get_result()->num_rows > 0;
        $stmt->close();

        if (!$found) {
            throw new RuntimeException(
                "Selected {$table} record does not belong to this company."
            );
        }
    }
}

if (!function_exists('assertDriverOwnedRecord')) {
    function assertDriverOwnedRecord(
        mysqli $conn,
        string $table,
        int $id,
        int $companyId,
        int $driverId
    ): void {
        $allowed = ['trips', 'driver_attendance'];

        if (!in_array($table, $allowed, true) || $id <= 0) {
            jsonResponse([
                'success' => false,
                'message' => 'Invalid driver record.'
            ], 400);
        }

        $stmt = $conn->prepare(
            "SELECT id FROM {$table}
             WHERE id = ? AND company_id = ? AND driver_id = ?
             LIMIT 1"
        );

        if (!$stmt) {
            jsonResponse([
                'success' => false,
                'message' => 'Unable to verify record ownership.'
            ], 500);
        }

        $stmt->bind_param('iii', $id, $companyId, $driverId);
        $stmt->execute();
        $ok = $stmt->get_result()->num_rows > 0;
        $stmt->close();

        if (!$ok) {
            jsonResponse([
                'success' => false,
                'message' => 'This record does not belong to your driver profile.'
            ], 403);
        }
    }
}

if (!function_exists('validateEnum')) {
    function validateEnum(string $value, array $allowed, string $field): string
    {
        if (!in_array($value, $allowed, true)) {
            jsonResponse([
                'success' => false,
                'message' => "Invalid {$field}. Allowed values: " . implode(', ', $allowed) . '.'
            ], 400);
        }

        return $value;
    }
}

if (!function_exists('validDate')) {
    function validDate(?string $date): bool
    {
        if ($date === null || $date === '') {
            return false;
        }

        $d = DateTime::createFromFormat('Y-m-d', $date);
        return $d !== false && $d->format('Y-m-d') === $date;
    }
}
?>
