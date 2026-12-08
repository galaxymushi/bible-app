package com.yellowdark.bible;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class UnlockReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_USER_PRESENT.equals(action)
                && !"android.intent.action.SCREEN_ON".equals(action)) return;

        SharedPreferences prefs = context.getSharedPreferences("focus_lock", Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean("enabled", false);
        if (!enabled) return;

        prefs.edit().putBoolean("unlock_trigger", true).apply();

        Intent launch = new Intent(context, MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                | Intent.FLAG_ACTIVITY_SINGLE_TOP
                | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        launch.putExtra("unlock_trigger", true);
        try {
            context.startActivity(launch);
        } catch (Exception e) {
            // Background start may be blocked on Android 10+; ignore.
        }
    }
}
