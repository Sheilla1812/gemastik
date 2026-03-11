from flask import Flask, jsonify, Response
import cv2
import mediapipe as mp
import numpy as np
import threading
import time
import math

app = Flask(__name__)

# Variabel global buat simpan hasil evaluasi dan frame
latest_evaluation = {"error_detected": False, "message": ""}
latest_frame = None
processing_active = True

# Tambahkan CORS headers
@app.after_request
def add_cors_headers(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    return response
def calculate_angle(a, b, c):
    """
    Hitung sudut antara 3 titik.
    a, b, c adalah tuple (x, y)
    b adalah titik tengah (vertex)
    """
    ab = (a[0] - b[0], a[1] - b[1])
    cb = (c[0] - b[0], c[1] - b[1])

    dot_product = ab[0] * cb[0] + ab[1] * cb[1]
    ab_magnitude = math.sqrt(ab[0]**2 + ab[1]**2)
    cb_magnitude = math.sqrt(cb[0]**2 + cb[1]**2)

    if ab_magnitude * cb_magnitude == 0:
        return 0

    angle = math.degrees(math.acos(dot_product / (ab_magnitude * cb_magnitude)))
    return angle
# ======== KODE DETEKSI KAMU (tidak diubah, cuma dibungkus fungsi) ========
def run_pose_detection():
    global latest_evaluation, latest_frame, processing_active

    mp_pose = mp.solutions.pose
    pose = mp_pose.Pose()
    mp_drawing = mp.solutions.drawing_utils

    cap = cv2.VideoCapture(2)
    
    while processing_active:
        ret, frame = cap.read()
        if not ret:
            continue

        # Hilangkan mirror
        frame = cv2.flip(frame, 1)

        rgb_image = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = pose.process(rgb_image)

        # Simpan frame asli
        processed_frame = frame.copy()

        if results.pose_landmarks:
            mp_drawing.draw_landmarks(processed_frame, results.pose_landmarks, mp_pose.POSE_CONNECTIONS)
            landmarks = results.pose_landmarks.landmark
            height, width, _ = processed_frame.shape
            for lm in results.pose_landmarks.landmark:
                cx, cy = int(lm.x * width), int(lm.y * height)
                if 0 <= cx < width and 0 <= cy < height:
                    cv2.circle(processed_frame, (cx, cy), 3, (255, 0, 0), -1)

            # Ambil koordinat untuk siku kanan
            shoulder = (landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value].x * width,
                        landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value].y * height)
            elbow = (landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW.value].x * width,
                    landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW.value].y * height)
            wrist = (landmarks[mp_pose.PoseLandmark.RIGHT_WRIST.value].x * width,
                    landmarks[mp_pose.PoseLandmark.RIGHT_WRIST.value].y * height)

            # Hitung sudut
            angle = calculate_angle(shoulder, elbow, wrist)

            # Evaluasi
            evaluate = angle < 90

            # Tampilkan di layar
            # cv2.putText(processed_frame, f"Angle: {int(angle)} deg", (int(elbow[0]) + 10, int(elbow[1]) - 10),
                        # cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 2)
            # cv2.putText(processed_frame, f"Eval: {evaluate}", (50, 50),
                        # cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0) if evaluate else (0, 0, 255), 2)
            cv2.circle(processed_frame, (cx, cy), 3, (255, 0, 0), -1)
            


            # Simulasi deteksi error (contoh)
            latest_evaluation = {
                "error_detected": evaluate,
                "message": "Posisi tangan terlalu rendah"
            }

        # Simpan frame yang sudah diproses untuk streaming ke frontend
        latest_frame = processed_frame

        # Tampilkan di window OpenCV lokal
        cv2.imshow("3D Pose with Webcam (No Mirror)", processed_frame)

        if cv2.waitKey(1) & 0xFF == 27:
            break

    cap.release()
    cv2.destroyAllWindows()

# ======== ROUTE BUAT FRONTEND ========
@app.route("/evaluate")
def evaluate():
    return jsonify(latest_evaluation)

# Tambahkan route untuk streaming video
@app.route('/video_feed')
def video_feed():
    def generate():
        global latest_frame
        while processing_active:
            if latest_frame is not None:
                # Encode frame sebagai JPEG
                ret, buffer = cv2.imencode('.jpg', latest_frame)
                if ret:
                    frame_bytes = buffer.tobytes()
                    yield (b'--frame\r\n'
                          b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            time.sleep(0.033)  # ~30 FPS
    
    return Response(generate(),
                   mimetype='multipart/x-mixed-replace; boundary=frame')

# Tambahkan route untuk menghentikan pemrosesan
@app.route('/stop_processing')
def stop_processing():
    global processing_active
    processing_active = False
    return jsonify({"status": "stopped"})

if __name__ == "__main__":
    # Jalankan deteksi di thread terpisah
    t = threading.Thread(target=run_pose_detection)
    t.daemon = True
    t.start()

    # Jalankan server Flask
    app.run(host="0.0.0.0", port=5000)
