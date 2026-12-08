package com.yellowdark.bible;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FocusLock")
public class FocusLockPlugin extends Plugin {
    private static final String PREFS = "focus_lock";
    private static final String KEY = "enabled";

    @PluginMethod
    public void setEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", false);
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean(KEY, enabled != null && enabled).apply();
        call.resolve();
    }

    @PluginMethod
    public void isEnabled(PluginCall call) {
        boolean v = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, false);
        JSObject r = new JSObject();
        r.put("enabled", v);
        call.resolve(r);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void consumeUnlockTrigger(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences("focus_lock", Context.MODE_PRIVATE);
        boolean v = prefs.getBoolean("unlock_trigger", false);
        if (v) prefs.edit().putBoolean("unlock_trigger", false).apply();
        JSObject r = new JSObject();
        r.put("triggered", v);
        call.resolve(r);
    }
}
