# In the Frame — Local Vision & Recognition Demo

An offline-capable, 11-scene interactive browser application demonstrating image pixels, supervised labelling, similarity grouping, and live camera-based object & face recognition.

---

## Highlights

- **100% Local Inference:** Local Python on loopback (`http://localhost:8765`) processes JPEG frames from the browser — zero cloud uploads and no internet required after setup.
- **Face Pipeline:** `YuNet` detects faces and 5 landmarks; `OpenCV FaceRecognizerSF` (`alignCrop` + `feature`) extracts aligned `SFace` embeddings compared via cosine similarity, with an explicit `Unsure` threshold.
- **Object Pipeline:** Lightweight local feature extractor combining HSV histograms and gradient orientations across four image regions for whole-frame nearest-neighbour prediction.
- **Session-Only Privacy:** Prepared reference sets stay in `localStorage` on the local machine; temporary participant vectors live in memory only and clear on **End session** or reload.

---

## Test on a second laptop

1. **Download & extract:** From GitHub select **Code → Download ZIP** (or clone `main`) and extract the entire ZIP before opening any launcher. Install 64-bit Python 3.11 with its Windows `py` launcher.
2. **Run `Setup_Workshop.bat`:** With internet connected, double-click `Setup_Workshop.bat`. It creates `.venv/`, installs pinned OpenCV and NumPy (`requirements.txt`), and downloads/verifies ~37 MiB of ONNX model weights (`setup.py`). Setup prints `Ready` when finished.
3. **Run `Start_Workshop.bat`:** Double-click `Start_Workshop.bat` (keep the command window open). Open `http://localhost:8765` in Chrome or Edge and allow camera access.
4. **Prepare reference data:** Open **Prepare**. In object mode, name a class (e.g. `Water bottle`), capture multiple distinct examples, and repeat for a second object. Switch to **faces** and capture several examples each for two consenting test people.
5. **Test live recognition:** Navigate using `ArrowRight`/`ArrowLeft`, `PageDown`/`PageUp`, or the scene menu. Enrol two temporary participants, jump to the final live test, and test them in **reverse order**, leaving the frame between turns. Also test an unfamiliar person (`Unsure`), two people in frame, and an empty frame.
6. **Verify reset & offline mode:** Click **End session** and confirm temporary captures are cleared while prepared examples remain in **Prepare**. Disconnect from the internet, relaunch `Start_Workshop.bat`, and repeat live testing.
7. **Display check:** Test `Windows + P` → **Duplicate**, full screen, pointer navigation, pixel inspection, label toggling, grouping animation, and fresh-view comparison at `1366×768` and `1920×1080`.

---

## Model Manifest & Licences

Upstream source: https://github.com/opencv/opencv_zoo (`setup.py` verifies SHA-256 checksums before saving).

| Model | Purpose | Licence | SHA-256 |
| --- | --- | --- | --- |
| `face_detection_yunet_2023mar.onnx` | Face & 5-landmark detection | MIT | `8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4` |
| `face_recognition_sface_2021dec.onnx` | Aligned face embedding extraction | Apache-2.0 | `0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79` |

Application code is licensed under the [MIT License](LICENSE). Font notice is in [assets/font-license.txt](assets/font-license.txt).
