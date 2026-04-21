#!/usr/bin/env python3
"""
Smart Attendance System - Face Recognition Service
====================================================
* Streams live webcam feed (with face boxes) to the browser via MJPEG
* Runs face recognition using DeepFace
* POSTs attendance records to the Node.js backend

Browser can view the stream at:  http://localhost:5001/video

WINDOWS SETUP (run once):
    pip install deepface opencv-python requests numpy python-dotenv tf-keras flask

RUN:
    python face_recognition_service.py

Controls (in terminal):
    Ctrl+C  - Stop the service
"""

# ── Dependency check ──────────────────────────────────────────────────────────
def _check_deps():
    missing = []
    for pkg, imp in [
        ("deepface",      "deepface"),
        ("opencv-python", "cv2"),
        ("requests",      "requests"),
        ("numpy",         "numpy"),
        ("flask",         "flask"),
    ]:
        try:
            __import__(imp)
        except ImportError:
            missing.append(pkg)

    if missing:
        print("\n" + "="*60)
        print("  MISSING PACKAGES")
        print("="*60)
        print(f"\n  Missing: {', '.join(missing)}\n")
        print("  Run:")
        print("  pip install deepface opencv-python requests numpy python-dotenv tf-keras flask")
        print("="*60 + "\n")
        raise SystemExit(1)

_check_deps()

# ── Imports ───────────────────────────────────────────────────────────────────
import cv2
import numpy as np
import requests
import os
import time
import sys
import tempfile
import threading
from datetime import datetime
from flask import Flask, Response
from flask_cors import CORS

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
from deepface import DeepFace

# ── Configuration ─────────────────────────────────────────────────────────────

BACKEND_URL      = os.getenv("BACKEND_URL",       "http://localhost:5000")
API_BASE         = f"{BACKEND_URL}/api"
CAMERA_INDEX     = int(os.getenv("CAMERA_INDEX",      "0"))
COOLDOWN_SECONDS = int(os.getenv("COOLDOWN_SECONDS",  "60"))
FRAME_WIDTH      = int(os.getenv("FRAME_WIDTH",       "1280"))
FRAME_HEIGHT     = int(os.getenv("FRAME_HEIGHT",      "720"))
STREAM_PORT      = int(os.getenv("STREAM_PORT",       "5001"))
MODEL_NAME       = os.getenv("DEEPFACE_MODEL",        "VGG-Face")
PROCESS_EVERY    = 10   # Run DeepFace every Nth frame

# ── Shared state (thread-safe via lock) ───────────────────────────────────────

lock                 = threading.Lock()
attendance_cooldown  = {}   # {student_id: timestamp}
known_students       = []   # [{student_id, name, department, image_path}]
latest_frame         = None # Most recent JPEG bytes for the MJPEG stream
TEMP_DIR             = tempfile.mkdtemp(prefix="smartattend_")

# ── Flask app for MJPEG stream ────────────────────────────────────────────────

app = Flask(__name__)
CORS(app)

@app.route("/")
def index():
    return """
    <html><body style="margin:0;background:#000">
      <img src="/video" style="width:100%;height:100vh;object-fit:contain"/>
    </body></html>
    """

@app.route("/video")
def video_feed():
    """MJPEG stream endpoint — embed as <img src='http://localhost:5001/video'>"""
    def generate():
        while True:
            with lock:
                frame = latest_frame
            if frame is not None:
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + frame + b"\r\n"
                )
            time.sleep(0.033)  # ~30 fps cap

    return Response(
        generate(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )

@app.route("/status")
def status():
    """Health check endpoint for the React dashboard."""
    with lock:
        count = len(known_students)
    return {"status": "running", "students_loaded": count, "model": MODEL_NAME}

# ── Helpers ───────────────────────────────────────────────────────────────────

def log(msg):
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


def load_students():
    global known_students
    log("🔄 Loading students from backend...")

    try:
        res = requests.get(f"{API_BASE}/students", timeout=10)
        res.raise_for_status()
        students = res.json().get("students", [])
    except requests.exceptions.ConnectionError:
        log(f"❌ Cannot connect to {BACKEND_URL} — start the Node.js backend first")
        return False
    except Exception as e:
        log(f"❌ Failed to fetch students: {e}")
        return False

    if not students:
        log("⚠  No students found — add students via the dashboard first")
        return False

    loaded = []
    for student in students:
        img_filename = student.get("image")
        if not img_filename:
            log(f"  ⚠  {student['name']} has no photo — skipping")
            continue
        try:
            img_url = f"{BACKEND_URL}/uploads/{img_filename}"
            img_res = requests.get(img_url, timeout=10)
            img_res.raise_for_status()

            ext        = os.path.splitext(img_filename)[1] or ".jpg"
            local_path = os.path.join(TEMP_DIR, f"{student['student_id']}{ext}")
            with open(local_path, "wb") as f:
                f.write(img_res.content)

            # Verify a face exists in the photo
            faces = DeepFace.extract_faces(
                img_path=local_path,
                detector_backend="opencv",
                enforce_detection=False,
            )
            if not faces or faces[0].get("confidence", 0) < 0.5:
                log(f"  ⚠  No clear face detected in photo for {student['name']}")
                continue

            loaded.append({
                "student_id": student["student_id"],
                "name":       student["name"],
                "department": student.get("department", ""),
                "image_path": local_path,
            })
            log(f"  ✅ {student['name']} ({student['student_id']})")

        except Exception as e:
            log(f"  ⚠  Could not load {student['name']}: {e}")

    with lock:
        known_students = loaded

    log(f"✅ {len(loaded)} / {len(students)} student(s) ready")
    return len(loaded) > 0


def post_attendance(student):
    payload = {
        "student_id": student["student_id"],
        "name":       student["name"],
        "timestamp":  datetime.now().isoformat(),
        "method":     "face_recognition",
    }
    try:
        res  = requests.post(f"{API_BASE}/attendance", json=payload, timeout=5)
        data = res.json()
        if data.get("duplicate"):
            log(f"  ℹ  {student['name']} already marked today")
        else:
            log(f"  📋 Marked present ✓  {student['name']}")
    except Exception as e:
        log(f"  ❌ Could not post attendance for {student['name']}: {e}")


def is_on_cooldown(student_id):
    last = attendance_cooldown.get(student_id)
    return last is not None and (time.time() - last) < COOLDOWN_SECONDS


def draw_box(frame, x, y, w, h, label, color=(0, 200, 100)):
    cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)
    cv2.rectangle(frame, (x, y + h - 32), (x + w, y + h), color, cv2.FILLED)
    cv2.putText(frame, label, (x + 6, y + h - 8),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 1)


# ── Camera + recognition thread ───────────────────────────────────────────────

def camera_loop():
    global latest_frame

    log(f"📷 Opening webcam (index {CAMERA_INDEX})...")
    # cap = cv2.VideoCapture(CAMERA_INDEX)
    cap = cv2.VideoCapture("http://10.113.243.137:4747/video")

    if not cap.isOpened():
        log("❌ Could not open webcam — try CAMERA_INDEX=1 in .env")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH,  FRAME_WIDTH)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, FRAME_HEIGHT)

    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )

    log("🎥 Webcam stream running")
    log(f"   View in browser:  http://localhost:{STREAM_PORT}/video")
    log("─" * 60)

    frame_count = 0
    last_labels = {}   # {(x,y,w,h): label}

    while True:
        ret, frame = cap.read()
        if not ret:
            log("❌ Camera frame grab failed")
            break

        frame_count += 1
        gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80)
        )

        # ── Run DeepFace recognition every Nth frame ──────────────────────────
        if frame_count % PROCESS_EVERY == 0:
            with lock:
                students_snapshot = list(known_students)

            if students_snapshot:
                new_labels = {}
                for (x, y, w, h) in faces:
                    margin = 20
                    x1 = max(0, x - margin);  y1 = max(0, y - margin)
                    x2 = min(frame.shape[1], x + w + margin)
                    y2 = min(frame.shape[0], y + h + margin)
                    crop = frame[y1:y2, x1:x2]
                    if crop.size == 0:
                        continue

                    crop_path = os.path.join(TEMP_DIR, "_crop.jpg")
                    cv2.imwrite(crop_path, crop)

                    matched = None
                    for student in students_snapshot:
                        try:
                            result = DeepFace.verify(
                                img1_path=crop_path,
                                img2_path=student["image_path"],
                                model_name=MODEL_NAME,
                                detector_backend="skip",
                                enforce_detection=False,
                                silent=True,
                            )
                            if result.get("verified"):
                                matched = student
                                break
                        except Exception:
                            continue

                    if matched:
                        new_labels[(x, y, w, h)] = matched["name"]
                        sid = matched["student_id"]
                        with lock:
                            on_cd = is_on_cooldown(sid)
                        if not on_cd:
                            with lock:
                                attendance_cooldown[sid] = time.time()
                            post_attendance(matched)
                    else:
                        new_labels[(x, y, w, h)] = "Unknown"

                last_labels = new_labels

        # ── Draw boxes on every frame ─────────────────────────────────────────
        for (x, y, w, h) in faces:
            label     = "Detecting..."
            best_dist = 9999
            for (lx, ly, lw, lh), lname in last_labels.items():
                dist = abs(lx - x) + abs(ly - y)
                if dist < best_dist:
                    best_dist = dist
                    label     = lname
            color = (0, 200, 100) if label not in ("Unknown", "Detecting...") else (30, 30, 220)
            draw_box(frame, x, y, w, h, label, color)

        # ── HUD overlay ───────────────────────────────────────────────────────
        ts = datetime.now().strftime("%Y-%m-%d  %H:%M:%S")
        cv2.putText(frame, f"SmartAttend  |  {ts}",
                    (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        with lock:
            n = len(known_students)
        cv2.putText(frame, f"Students: {n}  |  Stream: localhost:{STREAM_PORT}/video",
                    (10, 58), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)

        # ── Encode frame as JPEG and share with Flask thread ──────────────────
        _, jpeg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        with lock:
            latest_frame = jpeg.tobytes()

    cap.release()
    log("📷 Camera stopped.")


# ── Entry point ───────────────────────────────────────────────────────────────

def run():
    log("🚀 Smart Attendance — Face Recognition + Stream Service")
    log(f"   Model: {MODEL_NAME}  |  Backend: {BACKEND_URL}")
    log(f"   Stream will be available at: http://localhost:{STREAM_PORT}/video")
    log("─" * 60)

    # Load students
    load_students()

    # Start camera loop in a background thread
    cam_thread = threading.Thread(target=camera_loop, daemon=True)
    cam_thread.start()

    # Start Flask stream server (blocks here — Ctrl+C to stop)
    log(f"🌐 Starting stream server on port {STREAM_PORT}...")
    try:
        app.run(
            host="0.0.0.0",
            port=STREAM_PORT,
            threaded=True,
            use_reloader=False,   # Must be False when running in a thread
            debug=False,
        )
    except KeyboardInterrupt:
        log("👋 Shutting down...")
        sys.exit(0)


if __name__ == "__main__":
    run()
