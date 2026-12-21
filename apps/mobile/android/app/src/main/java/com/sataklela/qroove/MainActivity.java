package com.sataklela.qroove;

import android.app.UiModeManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * A link shared from another app (Spotify, YouTube, ...) becomes an ordinary room-style link to
     * the site's /share page, so it takes the same path as /e/ links (Capacitor's appUrlOpen ->
     * native.ts). The text goes in the fragment, which never reaches the server (ADR 0033).
     */
    private Intent shareAsView(Intent in) {
        if (in == null || !Intent.ACTION_SEND.equals(in.getAction())) return null;
        String text = in.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.trim().isEmpty()) return null;
        if (text.length() > 2000) text = text.substring(0, 2000);
        Uri uri = new Uri.Builder()
            .scheme("https")
            .authority(getString(R.string.site_host))
            .path("/share")
            .encodedFragment("t=" + Uri.encode(text))
            .build();
        Intent view = new Intent(Intent.ACTION_VIEW, uri);
        view.setPackage(getPackageName());
        return view;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        Intent view = shareAsView(intent);
        super.onNewIntent(view != null ? view : intent);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        Intent view = shareAsView(getIntent());
        if (view != null) setIntent(view);
        super.onCreate(savedInstanceState);
        // On Android TV / projectors the site switches to its 10-foot, remote-control layout. The web
        // code (apps/web/src/shared/native.ts isTv) looks for the LeanbackShell marker in the user agent.
        UiModeManager ui = (UiModeManager) getSystemService(UI_MODE_SERVICE);
        if (ui != null && ui.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) {
            WebSettings s = getBridge().getWebView().getSettings();
            s.setUserAgentString(s.getUserAgentString() + " LeanbackShell");
        }
    }
}
