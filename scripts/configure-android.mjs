/**
 * Idempotent Android project configurator for QURAN MAJID (Capacitor 9).
 * Runs after `npx cap sync android` in GitHub Actions or local builds.
 *
 * Environment variables (all optional):
 *   APP_NAME              Display name (default: "QURAN MAJID")
 *   APP_ID                Application ID (default: "com.mosaddaq.quranmajid")
 *   APP_VERSION_NAME      Semver string (default: "1.0.0")
 *   APP_VERSION_CODE      Integer version code (default: GITHUB_RUN_NUMBER or 1)
 *   ANDROID_MINIFY_ENABLED "true" | "false" (default: "true")
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MAIN_DIR = path.join(APP_DIR, 'src', 'main');
const RES_DIR = path.join(MAIN_DIR, 'res');

if (!fs.existsSync(ANDROID_DIR)) {
  console.error('Error: android/ directory not found. Run `npx cap add android` first.');
  process.exit(1);
}

const APP_NAME = process.env.APP_NAME || 'QURAN MAJID';
const APP_ID = process.env.APP_ID || 'com.mosaddaq.quranmajid';
const VERSION_NAME = (process.env.APP_VERSION_NAME || '1.0.0').replace(/^v/, '');
const rawCode = Number.parseInt(process.env.APP_VERSION_CODE || process.env.GITHUB_RUN_NUMBER || '1', 10);
const VERSION_CODE = Number.isFinite(rawCode) && rawCode > 0 ? rawCode : 1;
const BRAND_EMERALD = '#0B5D47';
const BRAND_EMERALD_DARK = '#074434';
const BRAND_GOLD = '#C29B46';

function writeXmlIfNeeded(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

// 1. Configure android/app/build.gradle (versioning, appId, env-driven signing)
function configureBuildGradle() {
  const gradlePath = path.join(APP_DIR, 'build.gradle');
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`Missing ${gradlePath}`);
  }
  let gradle = fs.readFileSync(gradlePath, 'utf8');

  gradle = gradle.replace(/namespace\s*=\s*"[^"]*"/, `namespace = "${APP_ID}"`);
  gradle = gradle.replace(/applicationId\s+"[^"]*"/, `applicationId "${APP_ID}"`);
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${VERSION_CODE}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${VERSION_NAME}"`);

  // Prevent AGP 9 NotShrinkingResources / R8 ProGuard issues on WebView-only builds
  // (opt-in with ANDROID_MINIFY_ENABLED=true if custom ProGuard rules are maintained)
  if (process.env.ANDROID_MINIFY_ENABLED !== 'true') {
    gradle = gradle.replace(/minifyEnabled\s+true/, 'minifyEnabled false');
  } else if (!gradle.includes('shrinkResources')) {
    gradle = gradle.replace(/minifyEnabled\s+true/, 'minifyEnabled true\n            shrinkResources true');
  }

  // Inject env-var-driven release signing block and safe lint config (idempotent)
  const signingMarker = '// QURAN_MAJID_RELEASE_SIGNING';
  if (!gradle.includes(signingMarker)) {
    const signingBlock = `${signingMarker}
    lint {
        checkReleaseBuilds false
        abortOnError false
    }
    signingConfigs {
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH") && file(System.getenv("ANDROID_KEYSTORE_PATH")).exists()) {
                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
    buildTypes {`;

    const buildTypesMatch = gradle.match(/buildTypes\s*\{\s*release\s*\{/);
    if (!buildTypesMatch) {
      throw new Error('Could not find `buildTypes { release {` block in android/app/build.gradle');
    }

    gradle = gradle.replace(
      /buildTypes\s*\{\s*release\s*\{/,
      `${signingBlock}
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH") && file(System.getenv("ANDROID_KEYSTORE_PATH")).exists()) {
                signingConfig signingConfigs.release
            }`
    );
  }

  fs.writeFileSync(gradlePath, gradle, 'utf8');

  // Suppress AGP strict check for Android 37.0 minor-version package naming
  // and ensure Gradle resolves JDK 21 from JAVA_HOME for Kotlin jvmToolchain(21)
  const propsPath = path.join(ANDROID_DIR, 'gradle.properties');
  if (fs.existsSync(propsPath)) {
    let props = fs.readFileSync(propsPath, 'utf8');
    let changed = false;
    if (!props.includes('android.suppressUnsupportedCompileSdk')) {
      props = `${props.trimEnd()}\nandroid.suppressUnsupportedCompileSdk=37,37.0\n`;
      changed = true;
    }
    if (!props.includes('org.gradle.java.installations.fromEnv')) {
      props = `${props.trimEnd()}\norg.gradle.java.installations.fromEnv=JAVA_HOME\n`;
      changed = true;
    }
    if (changed) {
      fs.writeFileSync(propsPath, props, 'utf8');
    }
  }

  console.log(`Configured build.gradle -> ${APP_ID} v${VERSION_NAME} (${VERSION_CODE})`);
}

// 2. Configure AndroidManifest.xml (permissions + HTTPS-only + RTL + hardware accel)
function configureManifest() {
  const manifestPath = path.join(MAIN_DIR, 'AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing ${manifestPath}`);
  }
  let xml = fs.readFileSync(manifestPath, 'utf8');

  // Inspect only the opening <application ...> tag and add missing attributes individually
  // (Capacitor 9's default template already declares android:supportsRtl="true").
  const appTagMatch = xml.match(/<application\b[^>]*>/);
  if (!appTagMatch) {
    throw new Error('Could not find <application> tag in AndroidManifest.xml');
  }
  const requiredAppAttrs = [
    ['android:usesCleartextTraffic', 'false'],
    ['android:hardwareAccelerated', 'true'],
    ['android:supportsRtl', 'true'],
  ];
  let updatedAppTag = appTagMatch[0];
  for (const [attr, value] of requiredAppAttrs) {
    const attrRegex = new RegExp(`\\b${attr}\\s*=\\s*"[^"]*"`);
    if (!attrRegex.test(updatedAppTag)) {
      updatedAppTag = updatedAppTag.replace('<application', `<application\n        ${attr}="${value}"`);
    }
  }
  if (updatedAppTag !== appTagMatch[0]) {
    xml = xml.replace(appTagMatch[0], updatedAppTag);
  }

  const requiredPermissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.WAKE_LOCK',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.VIBRATE',
  ];

  const missing = requiredPermissions.filter((perm) => !xml.includes(`android:name="${perm}"`));
  if (missing.length > 0) {
    const tags = missing.map((p) => `    <uses-permission android:name="${p}" />`).join('\n');
    xml = xml.replace('</manifest>', `${tags}\n</manifest>`);
  }

  // Mark GPS hardware as optional so devices without GPS can still install the APK
  if (!xml.includes('android.hardware.location.gps')) {
    xml = xml.replace(
      '</manifest>',
      '    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n</manifest>'
    );
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Configured AndroidManifest.xml permissions & security attributes.');
}

// 3. Configure brand colors & strings
function configureResources() {
  writeXmlIfNeeded(
    path.join(RES_DIR, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BRAND_EMERALD}</color>
</resources>
`
  );

  writeXmlIfNeeded(
    path.join(RES_DIR, 'values', 'colors.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">${BRAND_EMERALD}</color>
    <color name="colorPrimaryDark">${BRAND_EMERALD_DARK}</color>
    <color name="colorAccent">${BRAND_GOLD}</color>
    <color name="splash_background">${BRAND_EMERALD}</color>
</resources>
`
  );

  const escapeXml = (str) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, "\\'");

  const stringsPath = path.join(RES_DIR, 'values', 'strings.xml');
  if (fs.existsSync(stringsPath)) {
    let strings = fs.readFileSync(stringsPath, 'utf8');
    strings = strings.replace(
      /<string name="app_name">.*?<\/string>/,
      `<string name="app_name">${escapeXml(APP_NAME)}</string>`
    );
    strings = strings.replace(
      /<string name="title_activity_main">.*?<\/string>/,
      `<string name="title_activity_main">${escapeXml(APP_NAME)}</string>`
    );
    strings = strings.replace(
      /<string name="package_name">.*?<\/string>/,
      `<string name="package_name">${escapeXml(APP_ID)}</string>`
    );
    strings = strings.replace(
      /<string name="custom_url_scheme">.*?<\/string>/,
      `<string name="custom_url_scheme">${escapeXml(APP_ID)}</string>`
    );
    fs.writeFileSync(stringsPath, strings, 'utf8');
  }
  console.log('Configured Android colors, adaptive icon background, and strings.');
}

// 4. Generate crisp launcher icons & splash screen from public/ PNG assets
function hasCommand(cmd) {
  const res = spawnSync(cmd, ['-version'], { stdio: 'ignore' });
  return res.status === 0 || res.status === 1;
}

function resizePng(src, dest, size, { round = false } = {}) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  // Prefer ImageMagick v7 (`magick`) or v6 (`convert`), then Python Pillow, else copy
  if (hasCommand('magick')) {
    const args = round
      ? [src, '-resize', `${size}x${size}`, '(', '+clone', '-alpha', 'extract', '-draw', `fill black polygon 0,0 0,${size} ${size},${size} ${size},0 fill white circle ${size / 2},${size / 2} ${size / 2},0`, ')', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', dest]
      : [src, '-resize', `${size}x${size}`, dest];
    const r = spawnSync('magick', args, { stdio: 'ignore' });
    if (r.status === 0) return true;
  }
  if (hasCommand('convert')) {
    const args = round
      ? [src, '-resize', `${size}x${size}`, '(', '+clone', '-alpha', 'extract', '-draw', `fill black polygon 0,0 0,${size} ${size},${size} ${size},0 fill white circle ${size / 2},${size / 2} ${size / 2},0`, ')', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', dest]
      : [src, '-resize', `${size}x${size}`, dest];
    const r = spawnSync('convert', args, { stdio: 'ignore' });
    if (r.status === 0) return true;
  }
  const pyRes = spawnSync(
    'python3',
    [
      '-c',
      `import sys; from PIL import Image, ImageDraw
src, dest, size, is_round = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4] == '1'
im = Image.open(src).convert('RGBA').resize((size, size), Image.Resampling.LANCZOS)
if is_round:
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    im.putalpha(mask)
im.save(dest, 'PNG')`,
      src,
      dest,
      String(size),
      round ? '1' : '0',
    ],
    { stdio: 'ignore' }
  );
  if (pyRes.status === 0) return true;

  fs.copyFileSync(src, dest);
  return false;
}

function generateSplash(src, dest, width, height) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const iconSize = Math.round(Math.min(width, height) * 0.36);
  const pyRes = spawnSync(
    'python3',
    [
      '-c',
      `import sys; from PIL import Image
src, dest, w, h, s, bg = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
canvas = Image.new('RGBA', (w, h), bg)
icon = Image.open(src).convert('RGBA').resize((s, s), Image.Resampling.LANCZOS)
canvas.paste(icon, ((w - s) // 2, (h - s) // 2), icon)
canvas.save(dest, 'PNG')`,
      src,
      dest,
      String(width),
      String(height),
      String(iconSize),
      BRAND_EMERALD,
    ],
    { stdio: 'ignore' }
  );
  if (pyRes.status === 0) return true;

  if (hasCommand('convert')) {
    const r = spawnSync(
      'convert',
      ['-size', `${width}x${height}`, `xc:${BRAND_EMERALD}`, '(', src, '-resize', `${iconSize}x${iconSize}`, ')', '-gravity', 'center', '-composite', dest],
      { stdio: 'ignore' }
    );
    if (r.status === 0) return true;
  }
  return false;
}

function configureIconsAndSplash() {
  const iconSrc = path.join(ROOT, 'public', 'pwa-512x512.png');
  const maskableSrc = path.join(ROOT, 'public', 'pwa-maskable-512x512.png');
  if (!fs.existsSync(iconSrc)) {
    console.warn('Warning: public/pwa-512x512.png missing; skipping icon generation.');
    return;
  }
  const fgSrc = fs.existsSync(maskableSrc) ? maskableSrc : iconSrc;

  const densities = [
    { name: 'mdpi', icon: 48, fg: 108 },
    { name: 'hdpi', icon: 72, fg: 162 },
    { name: 'xhdpi', icon: 96, fg: 216 },
    { name: 'xxhdpi', icon: 144, fg: 324 },
    { name: 'xxxhdpi', icon: 192, fg: 432 },
  ];

  let resizedAll = true;
  for (const d of densities) {
    const dir = path.join(RES_DIR, `mipmap-${d.name}`);
    resizedAll = resizePng(iconSrc, path.join(dir, 'ic_launcher.png'), d.icon) && resizedAll;
    resizedAll = resizePng(iconSrc, path.join(dir, 'ic_launcher_round.png'), d.icon, { round: true }) && resizedAll;
    resizedAll = resizePng(fgSrc, path.join(dir, 'ic_launcher_foreground.png'), d.fg) && resizedAll;
  }

  // Generate adaptive icon XML definitions (API 26+)
  const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
  writeXmlIfNeeded(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveIconXml);
  writeXmlIfNeeded(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveIconXml);

  // Generate monochrome white vector notification icon (open Quran emblem)
  const notificationIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="1.8"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:pathData="M3,7.2C6.4,7.2 9.4,8.1 12,9.8C14.6,8.1 17.6,7.2 21,7.2L21,17.2C17.6,17.2 14.6,18.1 12,19.8C9.4,18.1 6.4,17.2 3,17.2Z" />
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FFFFFFFF"
        android:strokeWidth="1.6"
        android:strokeLineCap="round"
        android:pathData="M12,9.8L12,19.8" />
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,4.2a1.3,1.3 0 1,0 0,2.6a1.3,1.3 0 1,0 0,-2.6Z" />
</vector>
`;
  writeXmlIfNeeded(path.join(RES_DIR, 'drawable', 'ic_stat_quran_majid.xml'), notificationIconXml);

  // Generate crisp emerald launch splash screens
  const splashCreated = generateSplash(fgSrc, path.join(RES_DIR, 'drawable', 'splash.png'), 480, 320);
  generateSplash(fgSrc, path.join(RES_DIR, 'drawable-port-xxhdpi', 'splash.png'), 1080, 1920);
  generateSplash(fgSrc, path.join(RES_DIR, 'drawable-land-xxhdpi', 'splash.png'), 1920, 1080);

  console.log(
    `Configured adaptive launcher icons (${resizedAll ? 'resized cleanly' : 'copied source PNG fallback'})` +
      (splashCreated ? ' and emerald splash screens.' : '.')
  );
}

configureBuildGradle();
configureManifest();
configureResources();
configureIconsAndSplash();
