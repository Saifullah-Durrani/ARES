# backend/main.py

import os
import io
import json
import base64
import numpy as np
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from keras.models import load_model
from PIL import Image
import requests
import tempfile
import traceback
import datetime

try:
    import cv2
except Exception as e:
    cv2 = None
    print("WARNING: OpenCV import failed.", e)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL1_PATH = os.path.abspath(os.path.join(BASE_DIR, "..", "models", "client1_model.keras"))
MODEL2_PATH = os.path.abspath(os.path.join(BASE_DIR, "..", "models", "client2_model.keras"))

ALERT_WEBHOOK = os.environ.get("ALERT_WEBHOOK", "http://localhost:3000/api/alert")

stealing_model = load_model(MODEL1_PATH)
vandalism_model = load_model(MODEL2_PATH)

THRESHOLD = 0.50
NORMAL_THRESHOLD = 0.40       # NEW: If both < 0.40 => normal
FRAMES_INTERVAL = 8


def prepare_two_class_preds(preds):
    preds = np.asarray(preds).ravel()
    if preds.size >= 2:
        a, b = preds[0], preds[1]
        s = a + b
        if s <= 0.0 or s > 1.5:
            ex = np.exp([a, b] - np.max([a, b]))
            probs = ex / ex.sum()
            return float(probs[0]), float(probs[1])
        else:
            return float(a), float(b)
    elif preds.size == 1:
        p = float(preds[0])
        return float(1.0 - p), float(p)
    else:
        return 0.0, 0.0


def preprocess_image(img, img_size=(64, 64)):
    if isinstance(img, Image.Image):
        img = img.convert("RGB")
        img = img.resize(img_size)
        arr = np.asarray(img).astype("float32") / 255.0
    else:
        try:
            rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        except:
            rgb = img
        resized = cv2.resize(rgb, img_size)
        arr = resized.astype("float32") / 255.0
    return np.expand_dims(arr, axis=0)


def encode_frame_b64(frame):
    try:
        _, buf = cv2.imencode(".jpg", frame)
        return "data:image/jpeg;base64," + base64.b64encode(buf).decode()
    except:
        return None


def send_alert(payload):
    try:
        resp = requests.post(ALERT_WEBHOOK, json=payload, timeout=5,
                             headers={"Content-Type": "application/json"})
        return (resp.ok, resp.status_code, resp.text)
    except Exception as e:
        traceback.print_exc()
        return (False, None, str(e))


@app.post("/predict/video")
async def predict_video(file: UploadFile = File(...)):
    if cv2 is None:
        return {"error": "OpenCV not available"}

    # Save temp video
    temp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp4")
    temp.write(await file.read())
    temp.close()

    cap = cv2.VideoCapture(temp.name)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25

    steal_scores = []
    vandal_scores = []
    frame_indices = []

    best_frame = None
    best_score = -1
    best_frame_index = -1

    idx = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if idx % FRAMES_INTERVAL == 0:
            arr = preprocess_image(frame)

            m1 = stealing_model.predict(arr, verbose=0)[0]
            m2 = vandalism_model.predict(arr, verbose=0)[0]

            m1_steal, m1_vandal = prepare_two_class_preds(m1)
            m2_steal, m2_vandal = prepare_two_class_preds(m2)

            stealing_prob = float((m1_steal + m2_steal) / 2.0)
            vandalism_prob = float((m1_vandal + m2_vandal) / 2.0)

            steal_scores.append(stealing_prob)
            vandal_scores.append(vandalism_prob)
            frame_indices.append(idx)

            frame_score = max(stealing_prob, vandalism_prob)

            if frame_score > best_score:
                best_score = frame_score
                best_frame = frame.copy()
                best_frame_index = idx

        idx += 1

    cap.release()
    os.remove(temp.name)

    if len(steal_scores) == 0:
        return {"error": "No frames processed"}

    stealing_final = float(np.mean(steal_scores))
    vandal_final = float(np.mean(vandal_scores))

    # -----------------------------
    # NEW: Normal Video Detection
    # -----------------------------
    if stealing_final < NORMAL_THRESHOLD and vandal_final < NORMAL_THRESHOLD:
        detected = "Normal"
        prob = float(1.0 - max(stealing_final, vandal_final))
    else:
        detected = "Stealing" if stealing_final >= vandal_final else "Vandalism"
        prob = max(stealing_final, vandal_final)

    # Snapshot encoding
    snapshot_b64 = encode_frame_b64(best_frame) if best_frame is not None else None
    snapshot_time = float(best_frame_index / (fps or 25))

    result = {
        "frames_analyzed": len(steal_scores),
        "total_frames_in_video": total_frames,
        "detected": detected,
        "prob": prob,
        "stealing_prob": stealing_final,
        "vandalism_prob": vandal_final,
        "snapshot_b64": snapshot_b64,
        "snapshot_frame": best_frame_index,
        "snapshot_time": snapshot_time,
        "timestamp": datetime.datetime.utcnow().isoformat()
    }

    # Only alert if crime is detected
    if detected != "Normal" and prob >= THRESHOLD:
        send_alert(result)

    return result


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
