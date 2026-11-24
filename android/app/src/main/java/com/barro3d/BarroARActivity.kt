package com.barro3d

import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.WindowInsets
import android.widget.Button
import android.widget.FrameLayout
import com.unity3d.player.UnityPlayerActivity
import kotlin.math.roundToInt

class BarroARActivity : UnityPlayerActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val margin = (16 * resources.displayMetrics.density).roundToInt()
        val params = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP or Gravity.END
        ).apply {
            topMargin = margin
            marginEnd = margin
        }
        val exitButton = Button(this).apply {
            text = "Salir de la cámara"
            isAllCaps = false
            backgroundTintList = ColorStateList.valueOf(Color.rgb(155, 68, 41))
            setTextColor(Color.WHITE)
            setOnClickListener { finish() }
            setOnApplyWindowInsetsListener { view, insets ->
                val top = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    insets.getInsets(
                        WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()
                    ).top
                } else {
                    insets.systemWindowInsetTop
                }
                val right = insets.displayCutout?.safeInsetRight ?: 0
                params.topMargin = margin + top
                params.marginEnd = margin + right
                view.layoutParams = params
                insets
            }
        }
        addContentView(exitButton, params)
        exitButton.requestApplyInsets()
    }
}
