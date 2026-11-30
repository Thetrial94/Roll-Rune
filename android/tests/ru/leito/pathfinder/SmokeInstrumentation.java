package ru.leito.pathfinder;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.webkit.ValueCallback;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Exercises the installed release app's real WebView and AssetManager, offline. */
public final class SmokeInstrumentation extends Instrumentation {
    private Activity activity;
    private WebView web;
    private int checks;
    private String expectedWebVersion;
    private final StringBuilder log = new StringBuilder();
    private final List<String> consoleErrors = Collections.synchronizedList(new ArrayList<String>());

    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        expectedWebVersion = arguments.getString("webVersion", "");
        start();
    }

    private void check(boolean passed, String label) {
        if (!passed) throw new AssertionError(label);
        checks++;
        log.append("PASS ").append(label).append('\n');
    }

    private Object js(final String script) throws Exception {
        final CountDownLatch complete = new CountDownLatch(1);
        final AtomicReference<String> result = new AtomicReference<String>();
        runOnMainSync(new Runnable() {
            @Override public void run() {
                web.evaluateJavascript(script, new ValueCallback<String>() {
                    @Override public void onReceiveValue(String value) {
                        result.set(value);
                        complete.countDown();
                    }
                });
            }
        });
        if (!complete.await(15, TimeUnit.SECONDS)) throw new AssertionError("JavaScript callback timed out");
        return new JSONTokener(result.get()).nextValue();
    }

    private Object waitJs(String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 45000;
        do {
            Object value = js(expression);
            if (value != JSONObject.NULL && !Boolean.FALSE.equals(value)) return value;
            SystemClock.sleep(150);
        } while (SystemClock.elapsedRealtime() < deadline);
        throw new AssertionError("Timed out waiting for: " + expression);
    }

    private Object async(String script) throws Exception {
        js("window.__apkSmoke=null;(async()=>{" + script + "})().then(value=>{window.__apkSmoke={value}})"
            + ".catch(error=>{window.__apkSmoke={error:String(error)}});null");
        JSONObject result = (JSONObject) waitJs("window.__apkSmoke");
        if (result.has("error")) throw new AssertionError(result.getString("error"));
        return result.get("value");
    }

    private void navigate(final String route) throws Exception {
        runOnMainSync(new Runnable() {
            @Override public void run() { web.loadUrl(AssetWebViewClient.BASE_URL + route); }
        });
        waitReady(route);
    }

    private void waitReady(String route) throws Exception {
        waitJs("location.pathname === " + JSONObject.quote("/" + route)
            + " && document.readyState==='complete' && document.body.innerText.trim().length>80");
        // The offline fetch adapter is mounted by React after the static document.
        waitJs("typeof window.fetch==='function' && !!document.querySelector('button')");
    }

    private void launch() throws Exception {
        Intent intent = new Intent(getTargetContext(), MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        activity = startActivitySync(intent);
        runOnMainSync(new Runnable() {
            @Override public void run() {
                web = (WebView) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
                web.setWebChromeClient(new WebChromeClient() {
                    @Override public boolean onConsoleMessage(ConsoleMessage message) {
                        if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                            consoleErrors.add(message.message());
                        }
                        return false;
                    }
                });
            }
        });
        waitReady("");
    }

    private void assetChecks() throws Exception {
        AssetWebViewClient client = new AssetWebViewClient(getTargetContext().getAssets());
        for (String route : new String[]{"/", "/character", "/inventory", "/licenses", "/OGL-1.0a.txt"}) {
            WebResourceResponse response = client.serve(route);
            check(response.getStatusCode() == 200, "asset route " + route);
            response.getData().close();
        }
        for (String path : new String[]{"/../AndroidManifest.xml", "/x/../../index.html", "/x\\index.html", "/a\u0000b"}) {
            check(client.serve(path).getStatusCode() == 400, "reject unsafe asset path");
        }
        WebResourceResponse absent = client.serve("/__missing__");
        check(absent.getStatusCode() == 404, "missing asset returns 404");
        absent.getData().close();
        check(client.shouldInterceptRequest(null, "http://" + AssetWebViewClient.HOST + "/") == null,
              "HTTP is not app origin");
        check(client.shouldInterceptRequest(null, "https://" + AssetWebViewClient.HOST + ".evil.test/") == null,
              "lookalike host is not app origin");
        check(client.shouldInterceptRequest(null, "https://" + AssetWebViewClient.HOST + ":444/") == null,
              "different port is not app origin");
        check(client.shouldOverrideUrlLoading(null, "javascript:alert(1)"), "block javascript navigation");
        check(client.shouldOverrideUrlLoading(null, "file:///etc/hosts"), "block file navigation");
        check(client.shouldOverrideUrlLoading(null, "intent://example"), "block arbitrary Android intents");
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            assetChecks();
            launch();
            waitJs("localStorage.getItem('pfc-seeded')==='1'");
            check(AssetWebViewClient.BASE_URL.equals(js("location.origin+'/'")), "secure app origin");
            check(expectedWebVersion.equals(async("return (await (await fetch('/version.json')).json()).web")),
                  "installed web version");
            // These are fetch calls from the app's own offline adapter, not native test storage.
            JSONObject created = (JSONObject) async("const r=await fetch('/api/notes',{method:'POST',"
                + "headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'APK smoke',"
                + "content:'persistent offline note'})});return {status:r.status,data:await r.json()}");
            check(created.getInt("status") >= 200 && created.getInt("status") < 300, "create note through offline API");
            check(created.getJSONObject("data").has("id"), "offline API returns persisted note id");
            String noteId = created.getJSONObject("data").getString("id");
            js("localStorage.setItem('apk-smoke-persistence','present');null");
            waitJs("!!document.querySelector('a[href=\"/characters\"]')");
            js("window.__apkSameDocument=true;document.querySelector('a[href=\"/characters\"]').click();null");
            waitReady("characters");
            waitJs("Array.from(document.querySelectorAll('h1')).some(h=>h.textContent.trim()==='Персонажи')");
            check(Boolean.TRUE.equals(js("window.__apkSameDocument===true")), "Next client navigation retains document and reads route payloads");
            for (String route : new String[]{"character", "characters", "inventory", "magic", "combat", "notes", "settings/server", "licenses"}) {
                navigate(route);
                check(Boolean.TRUE.equals(js("document.body.innerText.length>80")), "render route /" + route);
            }
            check("present".equals(js("localStorage.getItem('apk-smoke-persistence')")), "storage survives navigation");
            runOnMainSync(new Runnable() {
                @Override public void run() { activity.finish(); }
            });
            waitForIdleSync();
            launch();
            navigate("notes");
            check("present".equals(js("localStorage.getItem('apk-smoke-persistence')")), "storage survives activity restart");
            check(Boolean.TRUE.equals(async("const notes=await (await fetch('/api/notes')).json();"
                + "return notes.some(n=>n.id===" + JSONObject.quote(noteId) + "&&n.title==='APK smoke')")),
                "offline note survives activity restart");
            check(Boolean.TRUE.equals(async("return (await fetch('/api/notes?id=" + noteId
                + "',{method:'DELETE'})).ok")), "delete test note through offline API");
            js("localStorage.removeItem('apk-smoke-persistence');null");
            check(consoleErrors.isEmpty(), "no WebView JavaScript errors: " + consoleErrors.toString());
            result.putString("stream", "\n" + log + "\nRNR_ANDROID_SMOKE_OK checks=" + checks + "\n");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable failure) {
            result.putString("stream", "\n" + log + "\nRNR_ANDROID_SMOKE_FAILED " + failure + "\n"
                + android.util.Log.getStackTraceString(failure));
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
