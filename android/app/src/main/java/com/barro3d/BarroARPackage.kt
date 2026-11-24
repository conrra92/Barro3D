package com.barro3d

import android.content.Intent
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class BarroARModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "BarroAR"

    @ReactMethod
    fun open(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Barro3D debe estar en primer plano.")
            return
        }

        activity.runOnUiThread {
            try {
                activity.startActivity(Intent(activity, BarroARActivity::class.java))
                promise.resolve(null)
            } catch (error: Exception) {
                promise.reject("AR_START_FAILED", error)
            }
        }
    }
}

class BarroARPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(BarroARModule(context))

    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
