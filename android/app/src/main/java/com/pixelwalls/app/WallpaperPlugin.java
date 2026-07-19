package com.pixelwalls.app;

import android.app.WallpaperManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;

@CapacitorPlugin(name = "Wallpaper")
public class WallpaperPlugin extends Plugin {

    @PluginMethod
    public void setWallpaper(PluginCall call) {
        String base64String = call.getString("base64");
        String location = call.getString("location"); // "home", "lock", or "both"
        if (location == null) {
            location = "both";
        }

        if (base64String == null || base64String.isEmpty()) {
            call.reject("Base64 string is empty or missing");
            return;
        }

        // Strip data:image/...;base64, prefix if present
        if (base64String.contains(",")) {
            base64String = base64String.substring(base64String.indexOf(",") + 1);
        }

        try {
            byte[] decodedString = Base64.decode(base64String, Base64.DEFAULT);
            Bitmap decodedByte = BitmapFactory.decodeByteArray(decodedString, 0, decodedString.length);

            if (decodedByte == null) {
                call.reject("Failed to decode base64 into a Bitmap");
                return;
            }

            WallpaperManager wallpaperManager = WallpaperManager.getInstance(getContext());
            
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
                if ("home".equalsIgnoreCase(location)) {
                    wallpaperManager.setBitmap(decodedByte, null, true, WallpaperManager.FLAG_SYSTEM);
                } else if ("lock".equalsIgnoreCase(location)) {
                    wallpaperManager.setBitmap(decodedByte, null, true, WallpaperManager.FLAG_LOCK);
                } else {
                    wallpaperManager.setBitmap(decodedByte, null, true, WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
                }
            } else {
                wallpaperManager.setBitmap(decodedByte);
            }

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (IOException e) {
            call.reject("Failed to set wallpaper: " + e.getMessage(), e);
        } catch (Exception e) {
            call.reject("An unexpected error occurred: " + e.getMessage(), e);
        }
    }
}
