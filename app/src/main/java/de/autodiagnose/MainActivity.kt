package de.autodiagnose

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var scanner: BtScanner
    private var link: Link? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        askPermissions()
        scanner = BtScanner(this)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.addJavascriptInterface(Bridge(), "Android")
        web.webViewClient = WebViewClient()
        web.loadUrl("file:///android_asset/index.html")
        setContentView(web)
    }

    private fun needed(): Array<String> =
        if (Build.VERSION.SDK_INT >= 31)
            arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        else arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)

    private fun askPermissions() {
        val miss = needed().filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
        if (miss.isNotEmpty()) requestPermissions(miss.toTypedArray(), 1)
    }

    private fun allowed() = needed().all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    fun js(c: String) {
        runOnUiThread { web.evaluateJavascript(c, null) }
    }

    override fun onDestroy() {
        link?.close()
        scanner.stop()
        super.onDestroy()
    }

    inner class Bridge {
        @JavascriptInterface
        fun scan() {
            if (!allowed()) {
                runOnUiThread { askPermissions() }
                js("onBtScan(false,'Bitte die Bluetooth-Berechtigung erlauben und dann erneut auf Mit Adapter verbinden tippen.')")
                return
            }
            scanner.start()
        }

        @JavascriptInterface
        fun connect(addr: String, le: Boolean) {
            scanner.stop()
            link?.close()
            link = if (le) BleLink(this@MainActivity, addr) else ClassicLink(this@MainActivity, addr)
        }

        @JavascriptInterface
        fun write(t: String) {
            link?.write(t)
        }
    }
}
