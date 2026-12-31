package com.vndxs.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Scanner;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF190F20);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                if ("m.youtube.com".equals(u.getHost())) {
                    startActivity(new Intent(MainActivity.this, PlayerActivity.class).setData(u));
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        checkUpdate();
    }

    private static String read(InputStream in) {
        Scanner sc = new Scanner(in, "UTF-8").useDelimiter("\\A");
        return sc.hasNext() ? sc.next() : "";
    }

    private void checkUpdate() {
        new Thread(new Runnable() {
            public void run() {
                try {
                    String repo = read(getAssets().open("repo.txt")).trim();
                    HttpURLConnection c = (HttpURLConnection) new URL("https://api.github.com/repos/" + repo + "/releases/latest").openConnection();
                    c.setConnectTimeout(10000);
                    c.setReadTimeout(10000);
                    JSONObject rel = new JSONObject(read(c.getInputStream()));
                    int latest = Integer.parseInt(rel.getString("tag_name").substring(1));
                    int mine = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                    if (latest <= mine) return;
                    final String url = rel.getJSONArray("assets").getJSONObject(0).getString("browser_download_url");
                    runOnUiThread(new Runnable() {
                        public void run() { offer(url); }
                    });
                } catch (Exception ignored) {
                    // no network or no release yet: keep using the installed version
                }
            }
        }).start();
    }

    private void offer(final String url) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this)
            .setTitle("يتوفر تحديث")
            .setMessage("نسخة جديدة من التطبيق جاهزة.")
            .setPositiveButton("تحديث", new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int w) {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                }
            })
            .setNegativeButton("لاحقاً", null)
            .show();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
