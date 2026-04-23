# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# --- React Native (extra beyond consumer rules; safe for R8 full mode) ---
-keepattributes Signature,*Annotation*,InnerClasses,EnclosingMethod
-keep class com.facebook.react.bridge.** { *; }
-keep class * implements com.facebook.react.bridge.JavaScriptModule { *; }
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-keepclassmembers class * extends com.facebook.react.bridge.ReactContextBaseJavaModule {
    @com.facebook.react.bridge.ReactMethod *;
}
-keepclassmembers class * {
    @com.facebook.react.bridge.ReactMethod *;
}

# Hermes / JNI
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# --- @speedshield/react-native-ssh-sftp: JSch (mwiede) + BouncyCastle + Jackson ---
# JSch loads crypto providers and classes by name; stripping breaks connect/auth at runtime.
-keep class com.jcraft.jsch.** { *; }
-keepclassmembers class com.jcraft.jsch.** { *; }
-dontwarn com.jcraft.jsch.**

-keep class org.bouncycastle.** { *; }
-dontwarn org.bouncycastle.**

-keep class com.fasterxml.jackson.** { *; }
-dontwarn com.fasterxml.jackson.databind.**

-keep class me.dylankenneally.rnssh.** { *; }

# OkHttp (library imports okhttp3.internal.Util)
-dontwarn okhttp3.internal.**
-keep class okhttp3.** { *; }
-dontwarn okio.**

# --- react-native-screens ---
-keep class com.swmansion.rnscreens.** { *; }

# --- react-native-webview ---
-keep class com.reactnativecommunity.webview.** { *; }

# --- react-native-safe-area-context ---
-keep class com.th3rdwave.safeareacontext.** { *; }

# --- react-native-splash-view ---
-keep class com.splashview.** { *; }

# App entry
-keep class com.bq011.zync.** { *; }
