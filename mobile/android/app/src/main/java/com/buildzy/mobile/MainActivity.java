package com.buildzy.mobile;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.graphics.Color;
import android.view.ViewGroup;
import android.widget.*;
import android.text.InputType;
import androidx.browser.customtabs.CustomTabsIntent;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.content.ClipboardManager;
import android.content.ClipData;
import java.net.URL;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private EditText store;
    private TextView message;
    private String pairingCode="";
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(23,37,84));
        getWindow().setNavigationBarColor(Color.rgb(23,37,84));
        ScrollView scroll=new ScrollView(this);
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(24),dp(56),dp(24),dp(32));scroll.addView(panel);
        TextView title=new TextView(this);title.setText(BuildConfig.MERCHANT?"Buildzy Merchant":"Buildzy Shopping");
        title.setTextSize(30);title.setTextColor(Color.rgb(23,37,84));panel.addView(title);
        TextView description=new TextView(this);description.setText(BuildConfig.MERCHANT?"Manage your live store securely.":"Enter the store link name supplied by your merchant.");
        description.setTextSize(17);description.setPadding(0,dp(16),0,dp(16));panel.addView(description);
        if(!BuildConfig.MERCHANT){
            store=new EditText(this);store.setSingleLine(true);store.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
            store.setHint("Store name / slug");store.setText(getPreferences(MODE_PRIVATE).getString("store",""));panel.addView(store);
        }
        Button open=new Button(this);open.setText(BuildConfig.MERCHANT?"Open merchant workspace":"Open store");panel.addView(open,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,dp(56)));open.setOnClickListener(v->launch(false));
        Button browser=new Button(this);browser.setText("Open in device browser");panel.addView(browser);browser.setOnClickListener(v->launch(true));
        Button pair=new Button(this);pair.setText("Enable native notifications / get pairing code");panel.addView(pair);pair.setOnClickListener(v->beginPair());
        Button copy=new Button(this);copy.setText("Copy pairing code");panel.addView(copy);copy.setOnClickListener(v->{if(pairingCode.isEmpty())return;((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Buildzy pairing code",pairingCode));Toast.makeText(this,"Code copied",Toast.LENGTH_SHORT).show();});
        message=new TextView(this);message.setText("Live connection required. Sign-in and payment stay in your secure browser session.");message.setPadding(0,dp(12),0,0);panel.addView(message);
        setContentView(scroll);
    }
    private void beginPair(){
        if(BuildConfig.FCM_APP_ID.isEmpty()||BuildConfig.FCM_PROJECT.isEmpty()||BuildConfig.FCM_SENDER.isEmpty()||BuildConfig.FCM_API_KEY.isEmpty()){message.setText("Native notification provider is not configured in this build.");return;}
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},81);return;}
        pairDevice();
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants){super.onRequestPermissionsResult(requestCode,permissions,grants);if(requestCode==81&&grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)pairDevice();}
    private void pairDevice(){
        try{
            if(FirebaseApp.getApps(this).isEmpty())FirebaseApp.initializeApp(this,new FirebaseOptions.Builder().setApplicationId(BuildConfig.FCM_APP_ID).setApiKey(BuildConfig.FCM_API_KEY).setProjectId(BuildConfig.FCM_PROJECT).setGcmSenderId(BuildConfig.FCM_SENDER).build());
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task->{
                if(!task.isSuccessful()){message.setText("Device token unavailable. Check Firebase app configuration.");return;}
                final String token=task.getResult();new Thread(()->requestCode(token)).start();
            });
        }catch(Exception ex){message.setText("Notification configuration unavailable.");}
    }
    private void requestCode(String token){
        HttpURLConnection conn=null;
        try{
            conn=(HttpURLConnection)new URL(BuildConfig.ORIGIN+"/api/mobile-pair").openConnection();conn.setRequestMethod("POST");conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(10000);conn.setReadTimeout(15000);conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/json");conn.setRequestProperty("X-NW-Request","portal");
            byte[] body=new JSONObject().put("platform","android").put("role",BuildConfig.MERCHANT?"merchant":"customer").put("token",token).toString().getBytes(StandardCharsets.UTF_8);
            try(java.io.OutputStream output=conn.getOutputStream()){output.write(body);}
            if(conn.getResponseCode()!=200)throw new java.io.IOException("Pair unavailable");
            String response;try(java.io.InputStream input=conn.getInputStream();java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){byte[] buffer=new byte[1024];int n;while((n=input.read(buffer))!=-1){out.write(buffer,0,n);if(out.size()>4096)throw new java.io.IOException("Invalid response");}response=out.toString("UTF-8");}
            String code=new JSONObject(response).getString("code");if(!code.matches("[a-f0-9]{32}"))throw new java.io.IOException("Invalid code");
            runOnUiThread(()->{pairingCode=code;message.setText("Pairing code: "+code+"\nCopy and paste into your signed-in Buildzy notification settings within 10 minutes.");});
        }catch(Exception ex){runOnUiThread(()->message.setText("Could not obtain pairing code. Check provider configuration and connection."));}
        finally{if(conn!=null)conn.disconnect();}
    }
    private void launch(boolean external) {
        Uri.Builder url=Uri.parse(BuildConfig.ORIGIN).buildUpon();
        if(BuildConfig.MERCHANT)url.appendPath("admin.html");
        else {
            String slug=store.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);
            if(!slug.matches("[a-z0-9-]{1,100}")){store.setError("Enter a valid store link name");return;}
            getPreferences(MODE_PRIVATE).edit().putString("store",slug).apply();url.appendQueryParameter("store",slug);
        }
        Uri uri=url.build();
        try {
            if(external)startActivity(new Intent(Intent.ACTION_VIEW,uri));
            else new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this,uri);
        } catch(ActivityNotFoundException ex){message.setText("Install a supported web browser to continue.");}
    }
}
