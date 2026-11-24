package com.barro3d

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import com.unity3d.player.UnityPlayer
import com.unity3d.player.UnityPlayerActivity
import kotlin.math.roundToInt

class BarroARActivity : UnityPlayerActivity() {
    private lateinit var resetButton: Button

    fun mostrarControles3D() {
        runOnUiThread { resetButton.visibility = View.VISIBLE }
    }

    private fun estilizar(control: Button) = with(control) {
        val density = resources.displayMetrics.density
        val forma = GradientDrawable().apply {
            cornerRadius = 16 * density
            setColor(Color.rgb(120, 27, 58))
        }
        backgroundTintList = null
        background = RippleDrawable(ColorStateList.valueOf(0x35FFFFFF), forma, null)
        val padding = (16 * density).roundToInt()
        setPadding(padding, 0, padding, 0)
        minHeight = (48 * density).roundToInt()
        setTextColor(Color.WHITE)
        isAllCaps = false
    }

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
            estilizar(this)
            setOnClickListener { finish() }
        }
        resetButton = Button(this).apply {
            visibility = View.GONE
            text = "Restablecer"
            estilizar(this)
            setOnClickListener {
                UnityPlayer.UnitySendMessage("Barro3DGestos", "Restablecer", "")
            }
        }
        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(resetButton)
            addView(exitButton, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginStart = margin / 2 })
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
        addContentView(controls, params)
        controls.requestApplyInsets()
    }
}
