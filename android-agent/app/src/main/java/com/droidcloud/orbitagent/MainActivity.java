package com.droidcloud.orbitagent;
import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
 private EditText deviceId;
 private TextView status;
 private static final int PERMISSIONS = 41;
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  LinearLayout root = new LinearLayout(this);
  root.setOrientation(LinearLayout.VERTICAL); root.setPadding(28,48,28,28); root.setGravity(Gravity.CENTER_HORIZONTAL); root.setBackgroundColor(0xff101326);
  TextView title = new TextView(this); title.setText("◈ ORBIT AGENT"); title.setTextColor(0xffc5baff); title.setTextSize(24); title.setGravity(Gravity.CENTER); root.addView(title,new LinearLayout.LayoutParams(-1,-2));
  TextView info = new TextView(this); info.setText("Pair this phone with your Orbit OS device profile. Telemetry is sent only while you start the agent."); info.setTextColor(0xffdddded); info.setTextSize(14); info.setPadding(0,24,0,20); root.addView(info);
  deviceId = new EditText(this); deviceId.setSingleLine(true); deviceId.setHint("Paste Supabase device UUID"); deviceId.setTextColor(0xffffffff); deviceId.setHintTextColor(0xff9b9bb0); deviceId.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff9989ff)); deviceId.setText(getPreferences(0).getString("device_id","")); root.addView(deviceId,new LinearLayout.LayoutParams(-1,-2));
  Button start = new Button(this); start.setText("Start real-time monitoring"); root.addView(start,new LinearLayout.LayoutParams(-1,-2));
  Button stop = new Button(this); stop.setText("Stop monitoring"); root.addView(stop,new LinearLayout.LayoutParams(-1,-2));
  status = new TextView(this); status.setTextColor(0xffb7b4d5); status.setTextSize(12); status.setPadding(0,20,0,0); root.addView(status);
  TextView privacy = new TextView(this); privacy.setTextColor(0xff9998ad); privacy.setTextSize(11); privacy.setPadding(0,28,0,0); privacy.setText("Owner-controlled monitoring. Wi-Fi SSID visibility depends on Android location permission and Location services. Stop the agent any time to stop uploads."); root.addView(privacy);
  setContentView(root);
  start.setOnClickListener(v -> startAgent());
  stop.setOnClickListener(v -> { stopService(new Intent(this,TelemetryService.class)); status.setText("Monitoring stopped. No more telemetry will be sent."); });
 }
 private void startAgent() {
  String id=deviceId.getText().toString().trim();
  if(id.isEmpty()){status.setText("Enter the device UUID from Orbit OS first.");return;}
  getPreferences(0).edit().putString("device_id",id).apply();
  if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION},PERMISSIONS);status.setText("Grant location permission to allow Android to reveal Wi-Fi details.");return;}
  if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},PERMISSIONS+1);status.setText("Allow notifications, then tap Start again.");return;}
  Intent service=new Intent(this,TelemetryService.class).putExtra("device_id",id);
  if(Build.VERSION.SDK_INT>=26)startForegroundService(service);else startService(service);
  status.setText("Agent started. Monitoring is active while the persistent notification is visible.");
 }
 @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results){super.onRequestPermissionsResult(requestCode,permissions,results);if(requestCode==PERMISSIONS && results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED)status.setText("Permission granted. Tap Start to begin monitoring.");}
}
