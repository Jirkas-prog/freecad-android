# Verification record

## 0.1.0-alpha.2 — English and Czech

Verified on **2026-11-03 and 2026-11-04** using synthetic CAD documents only.
The engine is FreeCAD 1.1.3, with FusionFlow **0.21.0** and the original Czech
translation catalogs from FreeCAD 1.1.3. The completed native language and restart
checks used Android 15 x86_64, **8 GB emulator RAM**, 1600 × 1000, and Chromium
SystemWebView **158.0.8113.0**. These are emulator results, not physical tablet tests.

- Four browser cases verified explicit EN/CZ selection, device-language fallback,
  fixed loader and dialog labels, capability errors, literal input/model names,
  and a 150,000-byte chunked export with every byte and the filename preserved.
  All 11 generated inline scripts passed parsing.
- The native chooser remembered Czech. Selecting it kept the original English
  CAD session open; a session marker, document names and all **59,643 bytes** of
  the saved fixture stayed unchanged. Normal Close/reopen loaded Czech across the
  native host, loader, FusionFlow and FreeCAD menus (including Soubor and Upravit).
  The saved fixture remained byte-identical after restart.
- With the application in Czech, the real Android document picker exported and
  reselected the fixture through `ACTION_CREATE_DOCUMENT` and
  `ACTION_OPEN_DOCUMENT`. Its literal filename and every file byte were preserved.
  This checks the native file bridge; the geometry test separately opens FCStd
  files inside the CAD interpreter.
- The nine CAD regression checks passed in English and Czech. Selective cuts,
  rollback, face extrusion, an offset construction plane, attached sketch,
  section edges, save/reopen and the history panel were checked. Both runs produced
  the same volumes: approximately **500, 1200, 500 and 50.26548246 mm³**.
- All **27** unmodified upstream translation sources reproduced the packaged
  catalogs byte-for-byte with Qt lrelease 6.8.3. The staged sources and catalogs
  match their pinned SHA-256 hashes, including their original whitespace.
- Debug and release runtime assets match exactly. The engine WASM and data hashes
  are unchanged. The APK contains 389 unchanged add-on files, two existing Android
  bootstrap stubs, the Android startup script and 27 checked Czech catalogs.
- Debug/release builds and release lint passed (**0 errors, 5 warnings**). Warnings
  concern the required WebView APIs, JavaScript, the existing feature annotation
  and optional Play language splitting; both EN/CZ resources are bundled together.
- The release APK passed APK Signature Scheme v3 verification with the same
  RSA-3072 certificate as the previous release. It requests no Internet or broad
  storage permission. Signing material is excluded from the source and APK.
- The signed APK installed successfully; the installed package hash matches the
  release artifact. After selecting Czech and a cold restart, the real CAD
  File/Open command imported the exported fixture through Android's picker.
  All **50 objects** and the four expected solid volumes were preserved.
- The release package is not debuggable (`run-as` rejects it), and its compiled
  host requests `setWebContentsDebuggingEnabled(false)`. This **userdebug** Android
  image still exposes CDP: [Chromium deliberately keeps debugging enabled on Android
  debug builds](https://github.com/chromium/chromium/blob/main/android_webview/glue/java/src/com/android/webview/chromium/SharedStatics.java).
  These emulator tests do not verify debugging isolation on a stock Android image.

The signed APK also rendered the restored model and full interface in both English
and Czech using **host OpenGL with emulator Vulkan disabled**. SwiftShader runs
returned a blank WebView in both this APK and the unchanged public alpha.1 APK;
software GPU rendering is therefore not a validated configuration. No application
code or APK bytes changed between these graphics-driver checks.

Machine-readable results and the APK checksum are in
[language-smoke.json](language-smoke.json). A 4 GB emulator run experienced an Android
framework restart during repeated startup tests; that memory size is not a verified
supported configuration. Existing physical-device and large-model limitations below
still apply.

### Repeating language checks

Prepare the runtime and install the debug APK in a dedicated disposable emulator.
Install Playwright and Acorn for the browser test:

```sh
npm install --no-save playwright acorn
node tools/test_language.cjs
node tools/test_runtime.cjs http://127.0.0.1:9224
node tools/test_android_language.cjs /path/to/adb emulator-5592 your-test-avd-name
node tools/test_android_files.cjs /path/to/adb emulator-5592 your-test-avd-name
```

Forward the debug WebView socket as described below before the CAD test. The native
runners require the exact AVD name and reject physical device serials. The file-picker
runner expects an English Android system UI; the app itself may be Czech. Run only
against the synthetic test session. Release builds request disabled WebView debugging;
the Android debug-image override described above also applies to them.

## 0.1.0-alpha.1 — earlier verification

The following record belongs to the preceding release and retains its original
input, installation and recovery evidence.


Test date: 2026-10-20. All test models were generated specifically for this project;
no user CAD document or personal FreeCAD profile is included.

### Runtime

| Component | Tested version |
| --- | --- |
| FreeCAD | 1.1.3, engine build 20261009 |
| FusionFlow | 0.20.0 |
| Android | API 35 / Android 15, x86_64 emulator, 1600 × 1000 |
| WebView | Chromium SystemWebView 158.0.8113.0 |
| Host library | AndroidX WebKit 1.18.0-rc01 (initial geometry run used alpha01) |
| Isolation | `crossOriginIsolated === true`, SharedArrayBuffer and JSPI available |

No physical Galaxy Tab S9, ARM64 tablet, S Pen or DeX device was available for this
verification. The development WebView provider was installed **only in the test
emulator**; it is not included in the release APK.

### Completed checks

- FreeCAD and the FusionFlow ribbon, grouped browser and history started inside
  the Android APK with packaged engine assets.
- The CAD model regression in `tests/model_smoke.py` passed in the Android
  interpreter: selective multi-body cut, excluded body unchanged, transaction
  rollback, extrusion from a solid face, associative offset plane, sketch attached
  to that plane, extrusion, section-edge computation, native save/reopen and a
  visible history panel.
- Resulting volumes were approximately **500, 1200, 500 and 50.26548246 mm³**.
  Every checked solid remained valid after saving and reopening.
- Export through `ACTION_CREATE_DOCUMENT` wrote a `.FCStd` file into Android
  Downloads. The resulting archive contained 135 entries and valid Document.xml.
- Import through `ACTION_OPEN_DOCUMENT` reopened that exported file as a second
  FreeCAD document with all **50 objects**.
- Native Android screenshots confirmed that the 3D scene and FusionFlow widgets
  were rendered. CDP screenshots alone were insufficient: the accelerated WebView
  sometimes returned a black capture despite correct on-device rendering.
- An Android-injected one-finger swipe changed the view's camera quaternion in
  Touch mode. Switching through the DESIGN input actions set Mouse mode correctly;
  the measured rotations are in [input-smoke.json](input-smoke.json).
- After a force-stop and restart, the recovery model reopened with all 50 objects
  and volumes 500, 1200, 500 and 50.265482 mm³; the Mouse input preference survived.
  See [restart-smoke.json](restart-smoke.json).
- Release/debug runtime assets matched. Android lint completed with no errors;
  remaining warnings concern the intentionally enabled JavaScript/shared-memory
  APIs and a feature annotation. Both required WebView features are checked.
- The release APK passed `apksigner verify` with an RSA-3072 certificate and APK
  Signature Scheme v3. It installed successfully in the test emulator. Its
  manifest requests no Internet or storage permissions.
- The signed release opened the full FusionFlow interface and imported the
  exported `TabletSmoke.FCStd` through Android's document picker. WebView remote
  debugging was disabled in the release build settings; see the Android debug-image
  override described above.

Release signing certificate SHA-256:
`a6560c8f9a2d5cfb1613f377ca263fe6728406679d6482d7e006b0f312701051`.
The private key is not part of this repository or the release.

The machine-readable geometry results are in
[model-smoke.json](model-smoke.json). The 3D screenshot is from the emulator, not
from a physical Samsung tablet.

### Repeating the CAD test

Build/install a **debug APK in a dedicated test emulator**, enable its supported
WebView provider and wait for FusionFlow to start. Find the app's
`webview_devtools_remote_<PID>` socket and forward it with ADB:

```sh
adb -s <test-device> forward tcp:9224 localabstract:webview_devtools_remote_<PID>
npm install --no-save playwright
node tools/test_runtime.cjs http://127.0.0.1:9224
```

The runner creates a synthetic model and writes results under `build/qa`. It must
not be attached to a user's active CAD session. Release APKs do not enable WebView
debugging themselves. A successful script verifies geometry and selected UI state; it does
not certify all possible gestures, dialogs, workbenches or long-term stability.

### Remaining verification work

- Physical ARM64 hardware and stock-provider compatibility across Android versions.
- S Pen/palm rejection, accessibility, keyboard layouts and DeX window resizing.
- Long sessions, large models and memory-pressure recovery.
- A wider UI regression suite for sketch editing, analysis visuals and third-party
  workbenches. The section check above tests section geometry, not all section-view
  rendering controls.
