<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if ($input) {
        $dance = $input['dance'] ?? '';
        $errors = $input['errors'] ?? 0;
        $screenshots = $input['screenshots'] ?? 0;
        $timestamp = date('Y-m-d H:i:s');
        
        // In real implementation, save to database
        $progress_data = [
            'dance' => $dance,
            'errors' => $errors,
            'screenshots' => $screenshots,
            'timestamp' => $timestamp,
            'status' => 'success'
        ];
        
        // Save to file (in real app, use database)
        $file = 'progress_' . date('Y-m-d') . '.json';
        file_put_contents($file, json_encode($progress_data) . "\n", FILE_APPEND);
        
        echo json_encode([
            'success' => true,
            'message' => 'Progress berhasil disimpan',
            'data' => $progress_data
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Data tidak valid'
        ]);
    }
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Method tidak diizinkan'
    ]);
}
?>
