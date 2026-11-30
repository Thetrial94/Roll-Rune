package ru.leito.pathfinder;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Раздаёт статический сайт из assets/www по адресу https://appassets.androidplatform.net/,
 * чтобы у страницы был настоящий origin: работают localStorage, fetch и маршрутизация Next.js.
 */
public class AssetWebViewClient extends WebViewClient {

    public static final String HOST = "appassets.androidplatform.net";
    public static final String BASE_URL = "https://" + HOST + "/";

    private static final String ASSET_ROOT = "www";

    private final AssetManager assets;

    public AssetWebViewClient(AssetManager assets) {
        this.assets = assets;
    }

    private static boolean isAppUri(Uri uri) {
        return uri != null && "https".equalsIgnoreCase(uri.getScheme()) &&
            HOST.equalsIgnoreCase(uri.getHost()) && uri.getUserInfo() == null &&
            (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private static String mimeFor(String path) {
        int dot = path.lastIndexOf('.');
        String ext = dot >= 0 ? path.substring(dot + 1).toLowerCase() : "";
        if (ext.equals("html") || ext.equals("htm")) return "text/html";
        if (ext.equals("js") || ext.equals("mjs")) return "application/javascript";
        if (ext.equals("css")) return "text/css";
        if (ext.equals("json")) return "application/json";
        if (ext.equals("svg")) return "image/svg+xml";
        if (ext.equals("png")) return "image/png";
        if (ext.equals("jpg") || ext.equals("jpeg")) return "image/jpeg";
        if (ext.equals("gif")) return "image/gif";
        if (ext.equals("webp")) return "image/webp";
        if (ext.equals("ico")) return "image/x-icon";
        if (ext.equals("woff2")) return "font/woff2";
        if (ext.equals("woff")) return "font/woff";
        if (ext.equals("ttf")) return "font/ttf";
        if (ext.equals("txt")) return "text/plain";
        if (ext.equals("map")) return "application/json";
        return "application/octet-stream";
    }

    private InputStream openAsset(String relativePath) {
        try {
            return assets.open(ASSET_ROOT + "/" + relativePath, AssetManager.ACCESS_STREAMING);
        } catch (IOException e) {
            return null;
        }
    }

    private static Map<String, String> headers() {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Cache-Control", "no-cache");
        return h;
    }

    /** Ищет файл: точный путь, путь + ".html", путь + "/index.html". */
    WebResourceResponse serve(String rawPath) {
        String path = rawPath == null ? "" : rawPath;
        // AssetManager must never receive traversal or Windows-style paths.
        if (path.indexOf('\\') >= 0 || path.indexOf('\0') >= 0 ||
            ("/" + path + "/").contains("/../") ||
            ("/" + path + "/").contains("/./")) {
            return new WebResourceResponse("text/plain", "utf-8", 400, "Bad Request",
                headers(), new ByteArrayInputStream(new byte[0]));
        }
        if (path.startsWith("/")) {
            path = path.substring(1);
        }
        while (path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        if (path.length() == 0) {
            path = "index";
        }

        String[] candidates = new String[] {
            path,
            path + ".html",
            path + "/index.html"
        };

        for (int i = 0; i < candidates.length; i++) {
            String candidate = candidates[i];
            InputStream stream = openAsset(candidate);
            if (stream != null) {
                String mime = mimeFor(candidate);
                if (candidate.endsWith("/") || candidate.indexOf('.') < 0) {
                    mime = "text/html";
                }
                return new WebResourceResponse(
                    mime, "utf-8", 200, "OK", headers(), stream);
            }
        }

        InputStream notFound = openAsset("404.html");
        if (notFound != null) {
            return new WebResourceResponse(
                "text/html", "utf-8", 404, "Not Found", headers(), notFound);
        }

        byte[] empty = new byte[0];
        return new WebResourceResponse(
            "text/plain", "utf-8", 404, "Not Found", headers(),
            new ByteArrayInputStream(empty));
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (isAppUri(uri)) {
            return serve(uri.getPath());
        }
        return null;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
        if (url != null) {
            Uri uri = Uri.parse(url);
            if (isAppUri(uri)) {
                return serve(uri.getPath());
            }
        }
        return null;
    }

    // @Override для API 24+ (сигнатура отсутствует в android.jar 23)
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        return handleExternal(view, uri);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, String url) {
        return handleExternal(view, url == null ? null : Uri.parse(url));
    }

    /** Внешние ссылки открываем в браузере, внутренние — в самом приложении. */
    private boolean handleExternal(WebView view, Uri uri) {
        if (uri == null) {
            return false;
        }
        if (isAppUri(uri)) {
            return false;
        }
        // Do not dispatch javascript:, file: or arbitrary Android intents.
        String scheme = uri.getScheme();
        if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme) &&
            !"mailto".equalsIgnoreCase(scheme) && !"tel".equalsIgnoreCase(scheme)) {
            return true;
        }
        try {
            android.content.Intent intent =
                new android.content.Intent(android.content.Intent.ACTION_VIEW, uri);
            intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            view.getContext().startActivity(intent);
        } catch (Exception e) {
            // Нет приложения для этой ссылки — просто игнорируем.
        }
        return true;
    }
}
