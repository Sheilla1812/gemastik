import cv2
import mediapipe as mp
import pyrealsense2 as rs
import numpy as np

# Initialize MediaPipe Pose
mp_pose = mp.solutions.pose
pose = mp_pose.Pose()
mp_drawing = mp.solutions.drawing_utils

# Initialize RealSense pipeline
pipeline = rs.pipeline()
config = rs.config()
config.enable_stream(rs.stream.depth, 640, 480, rs.format.z16, 30)
config.enable_stream(rs.stream.color, 640, 480, rs.format.bgr8, 30)
pipeline.start(config)

try:
    while True:
        # Get frames from RealSense
        frames = pipeline.wait_for_frames()
        color_frame = frames.get_color_frame()
        depth_frame = frames.get_depth_frame()

        if not color_frame or not depth_frame:
            continue

        # Convert color frame to numpy array
        color_image = np.asanyarray(color_frame.get_data())

        # Detect pose with MediaPipe
        rgb_image = cv2.cvtColor(color_image, cv2.COLOR_BGR2RGB)
        results = pose.process(rgb_image)
        top_view = np.ones((480, 640, 3), dtype=np.uint8) * 255  # blank white canvas
        if results.pose_landmarks:
            mp_drawing.draw_landmarks(color_image, results.pose_landmarks, mp_pose.POSE_CONNECTIONS)

            height, width, _ = color_image.shape
            keypoints_3d = []

            for lm in results.pose_landmarks.landmark:
                cx, cy = int(lm.x * width), int(lm.y * height)
                if 0 <= cx < width and 0 <= cy < height:
                    depth = depth_frame.get_distance(cx, cy)
                    if depth <= 0 or depth > 5.0:  # filter out invalid or too far
                        continue

                    keypoints_3d.append((cx, cy, depth))

                    # --- 2D Projection for Top View (X-Z) ---
                    scale = 100
                    px = int(cx * 500 / width)
                    pz = int(depth * scale)
                    if 0 <= px < 500 and 0 <= pz < 500:
                        cv2.circle(top_view, (px, 500 - pz), 4, (0, 0, 255), -1)

                    # --- Draw on Original ---
                    cv2.putText(color_image, f"{depth:.2f}m", (cx, cy - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
                    cv2.circle(color_image, (cx, cy), 3, (255, 0, 0), -1)
                    
        # Draw pose on color image
        # if results.pose_landmarks:
        #     mp_drawing.draw_landmarks(color_image, results.pose_landmarks, mp_pose.POSE_CONNECTIONS)

        #     # Extract 3D pose (x, y, depth)
        #     height, width, _ = color_image.shape
        #     keypoints_3d = []
        #     for lm in results.pose_landmarks.landmark:
        #         cx, cy = int(lm.x * width), int(lm.y * height)
        #         if 0 <= cx < width and 0 <= cy < height:
        #             depth = depth_frame.get_distance(cx, cy)
        #             keypoints_3d.append((cx, cy, depth))
        #             cv2.putText(color_image, f"Z: {depth:.2f}m", (cx, cy - 10),
        #                         cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
        #             cv2.circle(color_image, (cx, cy), 3, (255, 0, 0), -1)

        # Show image
        cv2.imshow("3D Pose with RealSense", color_image)
        cv2.imshow("Top-Down 3D Pose (X vs Z)", top_view)

        if cv2.waitKey(1) & 0xFF == 27:  # ESC to quit
            break

finally:
    pipeline.stop()
    cv2.destroyAllWindows()
