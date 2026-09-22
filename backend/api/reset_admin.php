<?php
if (PHP_SAPI !== "cli") { http_response_code(404); exit; }
require_once __DIR__ . "/config/db.php";

$email = "admin@contractoros.com";
$newPassword = "Admin@123";

$hashedPassword = password_hash(
    $newPassword,
    PASSWORD_DEFAULT
);

$stmt = $conn->prepare("
    UPDATE users
    SET password = ?,
        role = 'admin',
        status = 'active'
    WHERE email = ?
");

$stmt->bind_param(
    "ss",
    $hashedPassword,
    $email
);

if ($stmt->execute()) {

    if ($stmt->affected_rows > 0) {

        echo "<h2>Admin password reset successfully!</h2>";
        echo "<p>Email: admin@contractoros.com</p>";
        echo "<p>Password: Admin@123</p>";

    } else {

        echo "<h2>No changes made.</h2>";
        echo "<p>Check whether the email exists.</p>";

    }

} else {

    echo "<h2>Error</h2>";
    echo htmlspecialchars($stmt->error);

}

$stmt->close();
$conn->close();