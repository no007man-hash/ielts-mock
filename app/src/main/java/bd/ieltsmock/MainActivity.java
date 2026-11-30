package bd.ieltsmock;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private WebView web;
    private TextToSpeech tts;
    private volatile int state = 0; // 0 starting, 1 ready, -1 failed
    private final List<Voice> voices = new ArrayList<>();
    private static final float[] PITCH = {1.0f, 1.18f, 0.86f, 1.06f};

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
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

    private class Bridge {
        @JavascriptInterface public int status() { return state; }
        @JavascriptInterface public int voiceCount() { return voices.size(); }
        @JavascriptInterface public void speak(String text, int voice, String id) {
            if (state != 1) { done(id, false); return; }
            try {
                if (voices.size() > 1) tts.setVoice(voices.get(Math.abs(voice) % Math.min(voices.size(), 4)));
                tts.setPitch(PITCH[Math.abs(voice) % PITCH.length]);
                tts.setSpeechRate(0.95f);
                Bundle b = new Bundle();
                int r = tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, id);
                if (r != TextToSpeech.SUCCESS) done(id, false);
            } catch (Exception e) { done(id, false); }
        }
        @JavascriptInterface public String getItem(String k) { return prefs().getString(k, null); }
        @JavascriptInterface public void setItem(String k, String v) { prefs().edit().putString(k, v).apply(); }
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
        super.onDestroy();
    }
}
