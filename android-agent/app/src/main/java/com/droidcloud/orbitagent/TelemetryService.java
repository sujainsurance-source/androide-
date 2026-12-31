package com.droidcloud.orbitagent;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.IBinder;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class TelemetryService extends Service {
 private static final String CHANNEL="orbit_agent_monitor";
 private final Handler handler=new Handler(Looper.getMainLooper());
 private String deviceId="";
 private boolean active=false;
 private final Runnable reporter=new Runnable(){@Override public void run(){if(!active)return;new Thread(()->sendTelemetry()).start();handler.postDelayed(this,15000);}};
 @Override public void onCreate(){super.onCreate();NotificationManager nm=getSystemService(NotificationManager.class);if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Orbit Agent monitoring",NotificationManager.IMPORTANCE_LOW));}
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent!=null && intent.hasExtra("device_id"))deviceId=intent.getStringExtra("device_id");
  Notification notification=new Notification.Builder(this,CHANNEL).setContentTitle("Orbit Agent is monitoring").setContentText("Tap Stop in Orbit Agent to end telemetry sharing.").setSmallIcon(android.R.drawable.stat_notify_sync).setOngoing(true).build();
  if(Build.VERSION.SDK_INT>=29)startForeground(7,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);else startForeground(7,notification);
  if(!active){active=true;handler.post(reporter);}return START_NOT_STICKY;
 }
 private void sendTelemetry(){
  if(deviceId==null||deviceId.isEmpty()||BuildConfig.AGENT_TOKEN.equals("SET_PRIVATE_AGENT_TOKEN"))return;
  HttpURLConnection conn=null;
  try{
   WifiManager wifi=(WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE);
   ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
   Network network=cm.getActiveNetwork();NetworkCapabilities caps=network==null?null:cm.getNetworkCapabilities(network);
   boolean wifiConnected=caps!=null&&caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
   String networkType="offline";
   if(caps!=null){if(caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))networkType="wifi";else if(caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR))networkType="cellular";else if(caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))networkType="ethernet";else networkType="other";}
   String ssid=null;int rssi=-127;
   if(wifiConnected&&checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED){
    try{android.net.wifi.WifiInfo wi=wifi.getConnectionInfo();if(wi!=null){ssid=wi.getSSID();if(ssid!=null&&(ssid.equals("<unknown ssid>")||ssid.equals("0x")))ssid=null;if(ssid!=null&&ssid.length()>=2&&ssid.startsWith("\"")&&ssid.endsWith("\""))ssid=ssid.substring(1,ssid.length()-1);rssi=wi.getRssi();}}catch(SecurityException ignored){ssid=null;}
   }
   Intent battery=registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));int level=-1;boolean charging=false;
   if(battery!=null){int raw=battery.getIntExtra(BatteryManager.EXTRA_LEVEL,-1);int scale=battery.getIntExtra(BatteryManager.EXTRA_SCALE,100);if(raw>=0&&scale>0)level=Math.round(raw*100f/scale);int st=battery.getIntExtra(BatteryManager.EXTRA_STATUS,-1);charging=st==BatteryManager.BATTERY_STATUS_CHARGING||st==BatteryManager.BATTERY_STATUS_FULL;}
   JSONObject body=new JSONObject();body.put("observed_at",java.time.Instant.now().toString());body.put("network_type",networkType);body.put("wifi_enabled",wifi.isWifiEnabled());body.put("wifi_connected",wifiConnected);if(ssid!=null)body.put("wifi_ssid",ssid);if(rssi>=-127&&rssi<=0)body.put("wifi_rssi",rssi);if(level>=0)body.put("battery_level",level);body.put("charging",charging);body.put("device_model",Build.MANUFACTURER+" "+Build.MODEL);body.put("android_version",Build.VERSION.RELEASE);
   URL endpoint=new URL(BuildConfig.API_BASE_URL+"/agent/telemetry/"+deviceId);conn=(HttpURLConnection)endpoint.openConnection();conn.setRequestMethod("POST");conn.setConnectTimeout(10000);conn.setReadTimeout(10000);conn.setDoOutput(true);conn.setRequestProperty("Authorization","Bearer "+BuildConfig.AGENT_TOKEN);conn.setRequestProperty("Content-Type","application/json");byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);conn.setFixedLengthStreamingMode(bytes.length);try(OutputStream out=conn.getOutputStream()){out.write(bytes);}conn.getResponseCode();
  }catch(Exception ignored){/* Retry on next interval; never log secrets or Wi-Fi identifiers. */}finally{if(conn!=null)conn.disconnect();}
 }
 @Override public void onDestroy(){active=false;handler.removeCallbacks(reporter);super.onDestroy();}
 @Override public IBinder onBind(Intent intent){return null;}
}
