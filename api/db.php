<?php
// db.php - Подключение к базе данных PostgreSQL
// Учебный проект Texel AI Nexus

$host = 'localhost';
$dbname = 'school_project';
$username = 'postgres';
$password = ' '; // Пароль - пробел, как указано

try {
    $pdo = new PDO(
        "pgsql:host=$host;dbname=$dbname",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка подключения к базе данных: ' . $e->getMessage()]);
    exit;
}
?>
