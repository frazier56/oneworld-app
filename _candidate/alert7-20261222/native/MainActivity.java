package ai.oneworldlabs.app;

import android.content.Intent;
import android.os.Bundle;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** lock1 (22 Dec 2026): fingerprint first. See OwLock. */
    private OwLock lock;

    OwLock lock() {
        if (lock == null) lock = new OwLock(this);
        return lock;
    }

    @Override
    public void onStart() {
        super.onStart();
        lock().onStart();
    }

    @Override
    public void onResume() {
        super.onResume();
        lock().onResume();
    }

    @Override
    public void onPause() {
        lock().onPause();
        super.onPause();
    }

    @Override
    public void onStop() {
        super.onStop();
        lock().onStop();
    }

    @Override
    public void onDestroy() {
        lock().onDestroy();
        super.onDestroy();
    }

    @Override
    public void startActivityForResult(Intent intent, int requestCode, Bundle options) {
        lock().launching(intent, requestCode);
        super.startActivityForResult(intent, requestCode, options);
    }

    /**
     * bio1 (22 Dec 2026): fingerprint sign-in. A WebView has no passkey support until the app asks for it.
     * With it, the live site's own fingerprint button works here. Nothing is stored by the app: the key stays
     * with the phone's password manager. Needs get_login_creds in the site's assetlinks.json and this app's
     * signing-certificate origin (android:apk-key-hash:...) in the passkey origins on the auth server.
     * Older WebViews without the feature are left as they are, and the site hides the button.
     */
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OwLockPlugin.class);
        registerPlugin(OwSettingsPlugin.class); // alert7: notification settings, pop-up status, silent pop-up channel
        super.onCreate(savedInstanceState);
        lock().onCreate(savedInstanceState);
        if (getBridge() == null || getBridge().getWebView() == null) return;
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_AUTHENTICATION)) {
            WebSettingsCompat.setWebAuthenticationSupport(
                getBridge().getWebView().getSettings(),
                WebSettingsCompat.WEB_AUTHENTICATION_SUPPORT_FOR_APP
            );
        }
    }
}
