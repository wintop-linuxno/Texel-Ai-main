<?php
// register.php - Регистрация пользователя
// Учебный проект Texel AI Nexus

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не разрешён']);
    exit;
}

require_once 'db.php';

$data = json_decode(file_get_contents('php://input'), true);

$email = isset($data['email']) ? trim($data['email']) : '';
$password = isset($data['password']) ? $data['password'] : '';

// Валидация
if (empty($email)) {
    http_response_code(400);
    echo json_encode(['error' => 'Email обязателен']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Некорректный email']);
    exit;
}

if (empty($password) || strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['error' => 'Пароль должен содержать минимум 6 символов']);
    exit;
}

// Хеширование пароля (для учебного проекта используем password_hash)
$passwordHash = password_hash($password, PASSWORD_DEFAULT);

try {
    // Проверка на существующего пользователя
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Этот email уже зарегистрирован']);
        exit;
    }
    
    // Регистрация нового пользователя
    $stmt = $pdo->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id, email, created_at');
    $stmt->execute([$email, $passwordHash]);
    $user = $stmt->fetch();
    
    echo json_encode([
        'success' => true,
        'message' => 'Регистрация успешна',
        'user' => [
            'id' => $user['id'],
            'email' => $user['email']
        ]
    ]);
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка базы данных: ' . $e->getMessage()]);
}
?>
