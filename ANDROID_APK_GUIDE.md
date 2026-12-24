# Android APK Automation Guide — QURAN MAJID

This repository uses **Capacitor 9** (requires **Node.js 24+** and **JDK 21**) and **GitHub Actions** (`.github/workflows/build-apk.yml`) to automatically build installable Android `.apk` files from the Vite web app.

## 1. Quick Start (Debug APK — zero setup)

1. Push this repository to GitHub (branch `main` or `master`).
2. Open **Actions → Build Android APK**.
3. The workflow runs automatically on every push, or click **Run workflow** to pick `debug`, `release`, or `both`.
4. Download the compiled APK from **Artifacts** (`quran-majid-apks-v...`).
5. Transfer to your Android phone and install (`Allow unknown apps` when prompted).

> **Note:** Debug APKs are immediately installable for testing without configuring any keystore secrets.

## 2. Production Release Signing (Optional)

To build a **signed Release APK** automatically, add these 4 secrets in **GitHub → Settings → Secrets and variables → Actions**:

| Secret Name | Value |
| :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded `.jks` keystore file |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias name |
| `ANDROID_KEY_PASSWORD` | Key password |

### Generate a release keystore locally

```bash
keytool -genkeypair -v \
  -keystore quran-majid-release.jks \
  -alias quranmajid \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Encode it for `ANDROID_KEYSTORE_BASE64`:

- **Linux / macOS:**
  ```bash
  base64 -w 0 quran-majid-release.jks
  # (on macOS use: base64 -i quran-majid-release.jks | tr -d '\n')
  ```
- **Windows (PowerShell):**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("quran-majid-release.jks"))
  ```

Never commit `.jks` or `.keystore` files to Git (already excluded in `.gitignore`).

## 3. Automated GitHub Releases

Push a version tag to build both Debug and Release APKs and attach them + `SHA256SUMS.txt` directly to a GitHub Release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## 4. What Gets Configured Automatically

`scripts/configure-android.mjs` runs after `npx cap sync android` and applies:
- App ID: `com.mosaddaq.quranmajid` and display name `QURAN MAJID`
- Dynamic `versionName` and `versionCode` (from tag/input and `GITHUB_RUN_NUMBER`)
- Emerald (`#0B5D47`) & Gold (`#C29B46`) launcher colors, adaptive icons across all densities, and splash screens
- Required permissions (`INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, optional GPS location)
- HTTPS-only security (`usesCleartextTraffic="false"`) and hardware acceleration
- Environment-driven release signing (never hardcoded)
