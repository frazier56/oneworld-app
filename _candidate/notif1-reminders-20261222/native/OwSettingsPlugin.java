package ai.oneworldlabs.app;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** notif1: opens this app's own notification settings. Register in MainActivity.onCreate: registerPlugin(OwSettingsPlugin.class); NOT compiled or tested. */
@CapacitorPlugin(name = "OwSettings")
public class OwSettingsPlugin extends Plugin {
    @PluginMethod
    public void openNotifications(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        // Android 7 has no per-app notification screen: open the app's details screen instead
        Intent d = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); }
        catch (Exception e) { try { getContext().startActivity(d); call.resolve(); } catch (Exception e2) { call.reject("unavailable"); } }
    }
}
