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

public final class MainActivity extends Activity {
    private EditText store;
    private TextView message;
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
        message=new TextView(this);message.setText("Live connection required. Sign-in and payment stay in your secure browser session.");message.setPadding(0,dp(12),0,0);panel.addView(message);
        setContentView(scroll);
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
