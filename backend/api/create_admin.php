<?php
if (PHP_SAPI !== "cli") { http_response_code(404); exit; }
require_once __DIR__ . "/config/db.php";

$name = "Admin";
$email = "admin@contractoros.com";
$password = "Admin@123";
$role = "admin";
$phone = "9876543210";
$status = "active";

$hashedPassword = password_hash(
    $password,
    PASSWORD_DEFAULT
);

$stmt = $conn->prepare("
    INSERT INTO users
    (name, email, password, role, phone, status)
    VALUES (?, ?, ?, ?, ?, ?)
");

$stmt->bind_param(
    "ssssss",
    $name,
    $email,
    $hashedPassword,
    $role,
    $phone,
    $status
);

if ($stmt->execute()) {

    echo "<h2>Admin created successfully</h2>";
    echo "<p>Email: admin@contractoros.com</p>";
    echo "<p>Password: Admin@123</p>";

} else {

    echo "<h2>Error</h2>";
    echo "<p>" . htmlspecialchars($stmt->error) . "</p>";
}

$stmt->close();
$conn->close();