# backend/send_frame.py
import requests
import sys
import cv2


BACKEND = 'http://127.0.0.1:8000/predict/both' # change if deployed


def send_image_file(path):
with open(path, 'rb') as f:
r = requests.post(BACKEND, files={'file': f})
print(r.status_code, r.text)


if __name__ == '__main__':
if len(sys.argv) > 1:
send_image_file(sys.argv[1])
else:
# capture webcam single frame
cap = cv2.VideoCapture(0)
ret, frame = cap.read()
cap.release()
if not ret:
print('No webcam frame')
else:
_, buf = cv2.imencode('.jpg', frame)
r = requests.post(BACKEND, files={'file': ('frame.jpg', buf.tobytes(), 'image/jpeg')})
print(r.status_code, r.text)