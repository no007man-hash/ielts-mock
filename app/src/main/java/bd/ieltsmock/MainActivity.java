package bd.ieltsmock;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.Manifest;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import org.json.JSONObject;
import java.util.ArrayList;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import org.json.JSONArray;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

import java.util.List;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private WebView web;
    private TextToSpeech tts;
    private volatile int state = 0; // 0 starting, 1 ready, -1 failed
    private final List<Voice> voices = new ArrayList<>();
    private final List<Voice> male = new ArrayList<>(), female = new ArrayList<>();
    private SpeechRecognizer stt;
    private String lastPartial = "";
    private volatile String sttLang = "en-IN";
    private PermissionRequest pendingWebPerm;
    private static final int REQ_MIC_WEB = 7702;
    private volatile boolean listening = false;
    private static final int REQ_MIC = 7;
    private static final float[] PITCH = {1.0f, 1.18f, 0.86f, 1.06f};

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean audio = false;
                    for (String r : req.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audio = true;
                    if (!audio) { req.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else {
                        pendingWebPerm = req;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC_WEB);
                    }
                });
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String u = req.getUrl().toString();
                if (!u.startsWith(AUDIO_BASE)) return null;
                File f = audioFile(u.substring(AUDIO_BASE.length()).split("\\?")[0]);
                if (f == null || !f.isFile()) return null;
                try {
                    long len = f.length(), start = 0, end = len - 1;
                    String range = req.getRequestHeaders() == null ? null : req.getRequestHeaders().get("Range");
                    if (range == null && req.getRequestHeaders() != null) range = req.getRequestHeaders().get("range");
                    Map<String, String> h = new HashMap<>();
                    h.put("Accept-Ranges", "bytes");
                    h.put("Access-Control-Allow-Origin", "*");
                    if (range != null && range.startsWith("bytes=")) {
                        String[] r = range.substring(6).split("-", -1);
                        if (!r[0].isEmpty()) start = Long.parseLong(r[0].trim());
                        if (r.length > 1 && !r[1].isEmpty()) end = Math.min(Long.parseLong(r[1].trim()), len - 1);
                        if (start > end) start = 0;
                        RandomAccessFile raf = new RandomAccessFile(f, "r");
                        byte[] buf = new byte[(int) (end - start + 1)];
                        raf.seek(start); raf.readFully(buf); raf.close();
                        h.put("Content-Range", "bytes " + start + "-" + end + "/" + len);
                        h.put("Content-Length", String.valueOf(buf.length));
                        return new WebResourceResponse("audio/mpeg", null, 206, "Partial Content", h, new java.io.ByteArrayInputStream(buf));
                    }
                    h.put("Content-Length", String.valueOf(len));
                    return new WebResourceResponse("audio/mpeg", null, 200, "OK", h, new FileInputStream(f));
                } catch (Exception e) { return null; }
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidTTS");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        tts = new TextToSpeech(this, this);
    }

    @Override
    public void onInit(int status) {
        if (status != TextToSpeech.SUCCESS) { state = -1; return; }
        int r = tts.setLanguage(Locale.UK);
        if (r < 0) r = tts.setLanguage(Locale.US);
        if (r < 0) r = tts.setLanguage(Locale.ENGLISH);
        if (r < 0) { state = -1; return; }
        try {
            Set<Voice> all = tts.getVoices();
            if (all != null) {
                List<Voice> gb = new ArrayList<>(), other = new ArrayList<>();
                for (Voice v : all) {
                    if (v.getLocale() == null || !"en".equals(v.getLocale().getLanguage())) continue;
                    if (v.isNetworkConnectionRequired()) continue;
                    Set<String> f = v.getFeatures();
                    if (f != null && f.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    if ("GB".equals(v.getLocale().getCountry())) gb.add(v); else other.add(v);
                }
                voices.addAll(gb);
                voices.addAll(other);
                for (Voice v : voices) {
                    String n = v.getName().toLowerCase(Locale.ROOT);
                    if (n.matches(".*(gbb|gbd|rjs|iol|iom|tpd|male|-m-|_m_|#male).*") && !n.contains("female")) male.add(v);
                    else if (n.matches(".*(gba|gbc|gbg|sfg|iob|iog|tpc|tpf|female|-f-|_f_|#female).*")) female.add(v);
                }
            }
        } catch (Exception ignored) { }
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { done(id, true); }
            @Override public void onError(String id) { done(id, false); }
            @Override public void onStop(String id, boolean interrupted) { done(id, false); }
        });
        state = 1;
    }

    private void done(final String id, final boolean ok) {
        runOnUiThread(() -> web.evaluateJavascript("window.__ttsDone&&window.__ttsDone('" + id.replace("'", "") + "'," + ok + ")", null));
    }

    private static final String AUDIO_BASE = "https://no007man-hash.github.io/ielts-mock/audio/";
    private volatile boolean dlRunning = false;
    private static final String NOTICE_URL = "https://raw.githubusercontent.com/no007man-hash/ielts-mock/main/notice.json";

    private File audioFile(String rel) {
        if (rel == null || rel.contains("..") || !rel.matches("[A-Za-z0-9_/.-]+\\.mp3")) return null;
        return new File(new File(getFilesDir(), "audio"), rel);
    }

    private void js(final String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private class Bridge {
        @JavascriptInterface public int appVersionCode() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public String appVersionName() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void openUrl(final String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))); } catch (Exception ignored) { } });
        }
        @JavascriptInterface public void fetchNotice() {
            new Thread(() -> {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(NOTICE_URL + "?t=" + System.currentTimeMillis()).openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(15000); c.setUseCaches(false);
                    if (c.getResponseCode() != 200) { c.disconnect(); return; }
                    InputStream in = c.getInputStream(); java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0 && bo.size() < 20000) bo.write(b, 0, n); in.close(); c.disconnect();
                    js("window.__notice&&window.__notice(" + JSONObject.quote(bo.toString("UTF-8")) + ")");
                } catch (Exception ignored) { }
            }).start();
        }
        @JavascriptInterface public void checkUpdate() {
            new Thread(() -> {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL("https://api.github.com/repos/no007man-hash/ielts-mock/releases/latest").openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(15000);
                    c.setRequestProperty("Accept", "application/vnd.github+json");
                    if (c.getResponseCode() != 200) { c.disconnect(); return; }
                    InputStream in = c.getInputStream(); java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) bo.write(b, 0, n); in.close(); c.disconnect();
                    JSONObject rel = new JSONObject(bo.toString("UTF-8"));
                    String tag = rel.optString("tag_name", "");
                    final String notes = JSONObject.quote(rel.optString("body", ""));
                    if (!tag.matches("v1\\.\\d+")) return;
                    final int code = Integer.parseInt(tag.substring(3));
                    js("window.__update&&window.__update(" + code + ",'" + tag + "'," + notes + ")");
                } catch (Exception ignored) { }
            }).start();
        }
        @JavascriptInterface public int audioCount(String list) {
            int k = 0;
            try { JSONArray a = new JSONArray(list); for (int i = 0; i < a.length(); i++) { File f = audioFile(a.getString(i)); if (f != null && f.isFile()) k++; } } catch (Exception ignored) { }
            return k;
        }
        @JavascriptInterface public void audioDownload(final String list) {
            if (dlRunning) return;
            dlRunning = true;
            new Thread(() -> {
                int done = 0, fail = 0, total = 0;
                try {
                    JSONArray a = new JSONArray(list); total = a.length();
                    for (int i = 0; i < total; i++) {
                        String rel = a.getString(i); File f = audioFile(rel);
                        if (f != null && !f.isFile()) {
                            try {
                                f.getParentFile().mkdirs();
                                HttpURLConnection c = (HttpURLConnection) new URL(AUDIO_BASE + rel).openConnection();
                                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                                if (c.getResponseCode() != 200) { fail++; c.disconnect(); }
                                else {
                                    File tmp = new File(f.getPath() + ".part");
                                    InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(tmp);
                                    byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n);
                                    out.close(); in.close(); c.disconnect();
                                    if (!tmp.renameTo(f)) { tmp.delete(); fail++; }
                                }
                            } catch (Exception e) { fail++; }
                        }
                        done++;
                        js("window.__dlProg&&window.__dlProg(" + done + "," + total + "," + fail + ",false)");
                    }
                } catch (Exception ignored) { }
                dlRunning = false;
                js("window.__dlProg&&window.__dlProg(" + done + "," + total + "," + fail + ",true)");
            }).start();
        }
        @JavascriptInterface public int status() { return state; }
        @JavascriptInterface public int voiceCount() { return voices.size(); }
        @JavascriptInterface public void speak(String text, int voice, String id) {
            if (state != 1) { done(id, false); return; }
            try {
                int g = Math.abs(voice) / 10, k = Math.abs(voice) % 10;
                List<Voice> pool = g == 1 ? male : female;
                float pitch = 1.0f;
                if (pool.isEmpty()) {
                    pool = voices;
                    pitch = g == 1 ? 0.88f : 1.08f;
                }
                if (!pool.isEmpty()) {
                    if (k >= pool.size()) pitch = g == 1 ? 0.92f : 1.06f;
                    tts.setVoice(pool.get(k % pool.size()));
                }
                tts.setPitch(pitch);
                tts.setSpeechRate(0.9f);
                Bundle b = new Bundle();
                int r = tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, id);
                if (r != TextToSpeech.SUCCESS) done(id, false);
            } catch (Exception e) { done(id, false); }
        }
        @JavascriptInterface public String getItem(String k) { return prefs().getString(k, null); }
        @JavascriptInterface public void setItem(String k, String v) { prefs().edit().putString(k, v).apply(); }
        @JavascriptInterface public boolean sttAvailable() { return SpeechRecognizer.isRecognitionAvailable(MainActivity.this); }
        @JavascriptInterface public void sttSetLang(String l) { if (l != null && l.matches("en-(IN|GB|US)")) sttLang = l; }
        @JavascriptInterface public void sttStart() { runOnUiThread(MainActivity.this::startListening); }
        @JavascriptInterface public void sttStop() { runOnUiThread(MainActivity.this::stopListening); }
        @JavascriptInterface public void stop() { try { tts.stop(); } catch (Exception ignored) { } }
        @JavascriptInterface public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void openSettings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); }
                catch (Exception e) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); } catch (Exception ignored) { }
                }
            });
        }
    }

    private void js(String fn, String a, String b) {
        final String code = "window." + fn + "&&window." + fn + "(" + JSONObject.quote(a) + (b == null ? "" : "," + JSONObject.quote(b)) + ")";
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    private void startListening() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { js("__sttState", "idle", "unavailable"); return; }
        try { if (tts != null) tts.stop(); } catch (Exception ignored) { }
        listening = true;
        js("__sttState", "listening", "");
        listenOnce();
    }

    private void listenOnce() {
        if (!listening) return;
        if (stt == null) {
            stt = SpeechRecognizer.createSpeechRecognizer(this);
            stt.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onEvent(int t, Bundle b) { }
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && !r.isEmpty() && r.get(0) != null && !r.get(0).trim().isEmpty()) { lastPartial = r.get(0); js("__sttPartial", r.get(0), null); }
                }
                @Override public void onResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String best = (r != null && !r.isEmpty() && r.get(0) != null && !r.get(0).trim().isEmpty()) ? r.get(0) : lastPartial;
                    lastPartial = "";
                    if (best != null && !best.trim().isEmpty()) js("__sttFinal", best, null);
                    restart();
                }
                @Override public void onError(int e) {
                    if (lastPartial != null && !lastPartial.trim().isEmpty()) { js("__sttFinal", lastPartial, null); lastPartial = ""; }
                    if (e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == SpeechRecognizer.ERROR_CLIENT) { try { stt.destroy(); } catch (Exception ignored) { } stt = null; }
                    if (e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { listening = false; js("__sttState", "idle", "denied"); return; }
                    if (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) { listening = false; js("__sttState", "idle", "network"); return; }
                    restart();
                }
            });
        }
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, sttLang);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, sttLang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 15000L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4000L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 4000L);
        try { stt.startListening(i); } catch (Exception ex) { listening = false; js("__sttState", "idle", "error"); }
    }

    private void restart() {
        if (!listening) { js("__sttState", "idle", "stopped"); return; }
        web.postDelayed(this::listenOnce, 100);
    }

    private void stopListening() {
        listening = false;
        if (lastPartial != null && !lastPartial.trim().isEmpty()) {
            js("__sttFinal", lastPartial, null); lastPartial = "";
            try { if (stt != null) stt.cancel(); } catch (Exception ignored) { }
        } else {
            try { if (stt != null) stt.stopListening(); } catch (Exception ignored) { }
        }
        js("__sttState", "idle", "stopped");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == REQ_MIC) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) startListening();
            else js("__sttState", "idle", "denied");
        }
        if (code == REQ_MIC_WEB && pendingWebPerm != null) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) pendingWebPerm.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else pendingWebPerm.deny();
            pendingWebPerm = null;
        }
    }

    private SharedPreferences prefs() { return getSharedPreferences("ielts", MODE_PRIVATE); }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__back?window.__back():'exit'", v -> {
            if (v == null || v.contains("exit")) MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (stt != null) stt.destroy();
        super.onDestroy();
    }
}
