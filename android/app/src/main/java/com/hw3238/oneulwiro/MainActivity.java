package com.hw3238.oneulwiro;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * 오늘의 위로 벽 — Capacitor 브리지 액티비티.
 * 따뜻한 크림 배경에 맞춰 WebView 배경과 상태바를 고정한다.
 */
public class MainActivity extends BridgeActivity {

    private static final String CREAM = "#FDF4E6";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.parseColor(CREAM));
        getWindow().setNavigationBarColor(Color.parseColor(CREAM));

        WebView webView = bridge.getWebView();
        webView.setBackgroundColor(Color.parseColor(CREAM));
        WebSettings settings = webView.getSettings();
        settings.setAllowFileAccess(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptEnabled(true);
    }
}
