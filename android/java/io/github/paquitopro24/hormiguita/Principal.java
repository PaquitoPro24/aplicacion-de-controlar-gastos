package io.github.paquitopro24.hormiguita;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;

/**
 * La única pantalla: un WebView que muestra los archivos de la app, guardados dentro del APK en assets/www.
 * Aquí solo está lo que una página no puede hacer sola; js/instalar.js es la otra mitad.
 * Sin lambdas, porque dx no las traduce.
 */
public class Principal extends Activity {
    // Dirección que Android reserva para esto. No existe en internet. Si cambia, se pierden los datos guardados.
    private static final String SITIO = "https://appassets.androidplatform.net/";
    private static final int WEBVIEW_MINIMO = 105; // el primero que entiende :has() en CSS
    private static final int GUARDAR = 1, ELEGIR = 2;

    private FrameLayout marco;
    private WebView web;
    private ClipboardManager portapapeles;
    private String porGuardar;
    private ValueCallback<Uri[]> alElegir;
    private volatile String margenes = "0 0 0";

    @Override
    protected void onCreate(Bundle antes) {
        super.onCreate(antes);
        portapapeles = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        marco = new FrameLayout(this);
        web = new WebView(this);
        marco.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(marco);
        ocupaTodaLaPantalla();

        web.setBackgroundColor(getColor(R.color.sol));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(Math.min(s.getTextZoom(), 120)); // respeta la letra grande del teléfono, hasta donde cabe
        web.addJavascriptInterface(new Puente(), "HormiguitaAndroid");
        web.setWebViewClient(new Archivos());
        web.setWebChromeClient(new Selector());
        if (antes == null || web.restoreState(antes) == null) web.loadUrl(SITIO + "index.html");

        if (Build.VERSION.SDK_INT >= 33) Regreso.registra(this);
        if (antes == null) revisaWebView();
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { marco.removeAllViews(); web.destroy(); super.onDestroy(); }

    private void llama(String js) { web.evaluateJavascript(js, null); }

    // ---------- Archivos de la app ----------
    private class Archivos extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
            String url = pedido.getUrl().buildUpon().clearQuery().fragment(null).build().toString();
            if (url.startsWith(SITIO)) {
                String ruta = url.substring(SITIO.length());
                try {
                    InputStream datos = getAssets().open("www/" + (ruta.isEmpty() ? "index.html" : ruta));
                    String tipo = tipo(ruta);
                    return new WebResourceResponse(tipo, tipo.startsWith("text/") ? "utf-8" : null, datos);
                } catch (IOException e) { /* no está: se contesta 404 */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "No existe",
                    Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
            return !pedido.getUrl().toString().startsWith(SITIO); // nunca sale de la app
        }

        // Si a Android le falta memoria puede cerrar la página por dentro: se vuelve a abrir en vez de fallar.
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detalle) {
            recreate();
            return true;
        }
    }

    private static String tipo(String ruta) {
        if (ruta.endsWith(".js")) return "text/javascript";
        if (ruta.endsWith(".css")) return "text/css";
        if (ruta.endsWith(".svg")) return "image/svg+xml";
        if (ruta.endsWith(".png")) return "image/png";
        if (ruta.endsWith(".woff2")) return "font/woff2";
        return "text/html";
    }

    // ---------- Pantalla completa ----------
    // La página llega hasta los bordes y deja libres la barra de estado y la de navegación con --arriba y --abajo.
    @SuppressWarnings("deprecation")
    private void ocupaTodaLaPantalla() {
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else barrasAntiguas(false, false);

        marco.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                int arriba, abajo, lados, teclado;
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    arriba = b.top; abajo = b.bottom; lados = Math.max(b.left, b.right);
                    teclado = i.getInsets(WindowInsets.Type.ime()).bottom;
                } else {
                    arriba = i.getSystemWindowInsetTop(); abajo = i.getStableInsetBottom();
                    lados = Math.max(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetRight());
                    teclado = i.getSystemWindowInsetBottom() > abajo ? i.getSystemWindowInsetBottom() : 0;
                }
                marco.setPadding(0, 0, 0, teclado); // con el teclado abierto, la página se encoge
                float d = getResources().getDisplayMetrics().density;
                margenes = String.format(Locale.ROOT, "%.2f %.2f %.2f", arriba / d, teclado > 0 ? 0f : abajo / d, lados / d);
                llama("globalThis.H?.instalar?.margenes?.()");
                return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : i.consumeSystemWindowInsets(); // ya descontado: que el WebView no lo repita
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void barrasAntiguas(boolean arribaClara, boolean abajoClara) {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | (arribaClara ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0)
                | (abajoClara ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
    }

    // ---------- Botón Atrás ----------
    // La página decide: cerrar la hoja, volver un paso o ir a Inicio. Si ya no hay a dónde volver, se sale.
    private void regresa() {
        web.evaluateJavascript("Boolean(globalThis.H?.regresa?.())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String hecho) { if (!"true".equals(hecho)) moveTaskToBack(true); }
        });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { regresa(); } // Android 12 y anteriores

    // Aparte, porque estas clases no existen antes de Android 13.
    private static class Regreso {
        static void registra(final Principal p) {
            p.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() {
                @Override public void onBackInvoked() { p.regresa(); }
            });
        }
    }

    // ---------- Lo que la página le pide al teléfono ----------
    private class Puente {
        /** Espacio que ocupan las barras del teléfono: arriba, abajo y a los lados. */
        @JavascriptInterface public String margenes() { return margenes; }

        /** Con fondo claro, los íconos de esa barra van oscuros. */
        @JavascriptInterface public void barras(final boolean arribaClara, final boolean abajoClara) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (Build.VERSION.SDK_INT < 30) { barrasAntiguas(arribaClara, abajoClara); return; }
                    int arriba = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, abajo = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance((arribaClara ? arriba : 0) | (abajoClara ? abajo : 0), arriba | abajo);
                }
            });
        }

        @JavascriptInterface public String pega() {
            ClipData c = portapapeles.getPrimaryClip();
            return c == null || c.getItemCount() == 0 ? "" : String.valueOf(c.getItemAt(0).coerceToText(Principal.this));
        }

        @JavascriptInterface public boolean copia(String texto) {
            try { portapapeles.setPrimaryClip(ClipData.newPlainText("Hormiguita", texto)); return true; }
            catch (RuntimeException e) { return false; } // demasiado grande para el portapapeles
        }

        /** Pregunta dónde guardar un archivo. El resultado llega a H.instalar.guardado. */
        @JavascriptInterface public void guarda(final String nombre, final String texto, final String tipo) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    porGuardar = texto;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo).putExtra(Intent.EXTRA_TITLE, nombre);
                    if (!abre(i, GUARDAR)) llama("H.instalar.guardado(false)");
                }
            });
        }
    }

    private class Selector extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> respuesta, FileChooserParams p) {
            if (alElegir != null) alElegir.onReceiveValue(null);
            alElegir = respuesta;
            // Cualquier tipo: muchas apps no reconocen un .json y lo dejarían en gris.
            if (abre(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ELEGIR)) return true;
            alElegir = null;
            return false;
        }
    }

    @SuppressWarnings("deprecation")
    private boolean abre(Intent i, int cual) {
        try { startActivityForResult(i, cual); return true; } catch (ActivityNotFoundException e) { return false; }
    }

    @Override
    protected void onActivityResult(int cual, int resultado, Intent datos) {
        Uri uri = resultado == RESULT_OK && datos != null ? datos.getData() : null;
        if (cual == ELEGIR && alElegir != null) {
            alElegir.onReceiveValue(uri == null ? null : new Uri[] { uri });
            alElegir = null;
        }
        if (cual == GUARDAR && uri != null) llama("H.instalar.guardado(" + escribe(uri) + ")");
        if (cual == GUARDAR) porGuardar = null;
    }

    private boolean escribe(Uri uri) {
        if (porGuardar == null) return false; // Android cerró la app mientras se elegía el lugar
        try (OutputStream sale = getContentResolver().openOutputStream(uri, "wt")) {
            sale.write(porGuardar.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | RuntimeException e) { return false; }
    }

    // ---------- Teléfonos sin actualizar ----------
    private void revisaWebView() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return;
        try { if (Integer.parseInt(p.versionName.split("\\.")[0]) >= WEBVIEW_MINIMO) return; } catch (NumberFormatException e) { return; }
        new AlertDialog.Builder(this).setTitle("Falta una actualización")
                .setMessage("Para que Hormiguita se vea bien, actualiza “Android System WebView” y “Chrome” en Google Play, y vuelve a abrirla.")
                .setPositiveButton("Entendido", null).show();
    }
}
