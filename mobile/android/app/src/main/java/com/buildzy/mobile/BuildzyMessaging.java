package com.buildzy.mobile;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.Manifest;
import android.content.pm.PackageManager;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public final class BuildzyMessaging extends FirebaseMessagingService {
    @Override public void onMessageReceived(RemoteMessage incoming){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        NotificationManager manager=getSystemService(NotificationManager.class);
        if(manager==null)return;
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel("buildzy-updates","Buildzy updates",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent launch=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,"buildzy-updates"):new Notification.Builder(this);
        manager.notify(1,builder.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Buildzy").setContentText("An update is available. Open your app to view current information.").setContentIntent(launch).setAutoCancel(true).build());
    }
}
