package com.vndxs.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Shows the unmodified YouTube watch page. */
public class PlayerActivity extends Activity {
    private WebView web;
    private WebChromeClient chrome;
    private FrameLayout root;
    private View full;
    private WebChromeClient.CustomViewCallback fullCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                // stay on web pages; ignore intent:// and vnd.youtube: links
                return !"https".equals(r.getUrl().getScheme());
            }
        });
        web.setWebChromeClient(chrome = new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                full = view;
                fullCallback = callback;
                root.addView(view);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }

            @Override
            public void onHideCustomView() {
                if (full == null) return;
                root.removeView(full);
                full = null;
                getWindow().getDecorView().setSystemUiVisibility(0);
                fullCallback.onCustomViewHidden();
            }
        });
        root.addView(web);
        setContentView(root);
        web.loadUrl(getIntent().getDataString());
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

    @Override
    public void onBackPressed() {
        if (full != null) chrome.onHideCustomView();
        else super.onBackPressed();
    }
}
