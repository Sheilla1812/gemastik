<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$date = $_GET['date'] ?? date('Y-m-d');
$file = 'progress_' . $date . '.json';

if (file_exists($file)) {
    $content = file_get_contents($file);
    $lines = explode("\n", trim($content));
    $progress = [];
    
    foreach ($lines as $line) {
        if (!empty($line)) {
            $progress[] = json_decode($line, true);
        }
    }
    
    echo json_encode([
        'success' => true,
        'data' => $progress,
        'total' => count($progress)
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Data tidak ditemukan untuk tanggal ' . $date
    ]);
}
?>
