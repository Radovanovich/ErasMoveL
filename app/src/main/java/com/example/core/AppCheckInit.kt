package com.example.core

import android.content.Context
import android.content.Intent
import com.example.BuildConfig
import com.google.firebase.Firebase
import com.google.firebase.app
import com.google.firebase.appcheck.FirebaseAppCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.recaptcha.RecaptchaAppCheckProviderFactory
import com.google.firebase.initialize
import java.util.UUID

fun configureAppCheck(context: Context, intent: Intent? = null) {
    Firebase.initialize(context)
    val appCheck = FirebaseAppCheck.getInstance()
    if (BuildConfig.DEBUG) {
        val debugToken = intent?.getStringExtra("app_check_debug_token")
        if (!debugToken.isNullOrBlank()) {
            val persistenceKey = runCatching {
                context.packageManager
                    .getApplicationInfo(context.packageName, 0)
                    .let {
                        val projectId = runCatching {
                            Firebase.app.options.projectId
                        }.getOrNull() ?: "default"
                        "com.google.firebase.appcheck.debug.store.$projectId"
                    }
            }.getOrDefault("com.google.firebase.appcheck.debug.store")
            context.getSharedPreferences(persistenceKey, Context.MODE_PRIVATE)
                .edit()
                .putString("com.google.firebase.appcheck.debug.DEBUG_SECRET", debugToken)
                .commit()
        } else {
            val fallbackStore = context.getSharedPreferences(
                "erasmovel_appcheck_meta",
                Context.MODE_PRIVATE
            )
            if (fallbackStore.getString("session_seed", null) == null) {
                fallbackStore.edit()
                    .putString("session_seed", UUID.randomUUID().toString())
                    .apply()
            }
        }
        appCheck.installAppCheckProviderFactory(
            DebugAppCheckProviderFactory.getInstance()
        )
    } else {
        val resId = context.resources.getIdentifier(
            "recaptcha_site_key",
            "string",
            context.packageName
        )
        val siteKey = if (resId != 0) context.getString(resId) else ""
        if (siteKey.isNotBlank()) {
            appCheck.installAppCheckProviderFactory(
                RecaptchaAppCheckProviderFactory.getInstance(siteKey)
            )
        }
    }
}
