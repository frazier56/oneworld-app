package ai.oneworldlabs.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** notif1 + alert7 (22 Dec 2026): opens this app's own notification settings, says whether an alert may pop up over other apps,
 *  and makes the one kind of channel the push plugin cannot: pops up, without a sound. Needs no permission. */
@CapacitorPlugin(name = "OwSettings")
public class OwSettingsPlugin extends Plugin {

    private NotificationManager nm() {
        return (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
    }

    private NotificationChannel channel(String id) {
        return id == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O ? null : nm().getNotificationChannel(id);
    }

    /** {id?}: with a known channel id opens that alert type's own screen (pop-up, sound); otherwise the app's notification screen. */
    @PluginMethod
    public void openNotifications(PluginCall call) {
        String pkg = getContext().getPackageName();
        String id = call.getString("id");
        Intent app = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
        Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", pkg, null));
        if (channel(id) != null) {
            Intent one = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
                .putExtra(Settings.EXTRA_CHANNEL_ID, id);
            if (go(one)) { call.resolve(); return; }
        }
        // Android 7 has no per-app notification screen: open the app's details screen instead
        if (go(app) || go(details)) call.resolve();
        else call.reject("unavailable");
    }

    private boolean go(Intent i) {
        try {
            getContext().startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** {id} -> {enabled, exists, popup?}. popup is left out when the phone cannot say. */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        boolean enabled = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        r.put("enabled", enabled);
        NotificationChannel c = channel(call.getString("id"));
        r.put("exists", c != null);
        if (c != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            r.put("popup", enabled && c.getImportance() >= NotificationManager.IMPORTANCE_HIGH);
        }
        call.resolve(r);
    }

    /** {id, name, description, vibrate}: pops up on screen, no sound. */
    @PluginMethod
    public void silentChannel(PluginCall call) {
        String id = call.getString("id");
        if (id == null || !id.startsWith("ow_silent")) { call.reject("bad id"); return; }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel c = new NotificationChannel(id, call.getString("name", "Alerts"), NotificationManager.IMPORTANCE_HIGH);
            c.setDescription(call.getString("description", ""));
            c.setSound(null, null);
            boolean v = Boolean.TRUE.equals(call.getBoolean("vibrate", true));
            if (v) c.setVibrationPattern(new long[] { 0, 700, 250, 700, 250, 700 });
            c.enableVibration(v);
            c.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            nm().createNotificationChannel(c);
        }
        call.resolve();
    }
}
