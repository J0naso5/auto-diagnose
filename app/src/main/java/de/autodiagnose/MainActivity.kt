package de.autodiagnose

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothSocket
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var sock: BluetoothSocket? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= 31 &&
            checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT), 1)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.addJavascriptInterface(Bridge(), "Android")
        web.webViewClient = WebViewClient()
        web.loadUrl("file:///android_asset/index.html")
        setContentView(web)
    }

    private fun js(c: String) = runOnUiThread { web.evaluateJavascript(c, null) }

    inner class Bridge {
        @JavascriptInterface
        fun devices(): String {
            val arr = JSONArray()
            try {
                val a = BluetoothAdapter.getDefaultAdapter() ?: return "[]"
                for (d in a.bondedDevices) arr.put(JSONObject().put("n", d.name ?: d.address).put("a", d.address))
            } catch (e: Exception) { }
            return arr.toString()
        }

        @JavascriptInterface
        fun connect(addr: String) {
            Thread {
                try {
                    val a = BluetoothAdapter.getDefaultAdapter()
                    a.cancelDiscovery()
                    val s = a.getRemoteDevice(addr)
                        .createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"))
                    s.connect()
                    sock = s
                    js("onBtState(true,'')")
                    val inp = s.inputStream
                    val buf = ByteArray(256)
                    while (true) {
                        val n = inp.read(buf)
                        if (n < 0) break
                        js("onBtData(" + JSONObject.quote(String(buf, 0, n, Charsets.ISO_8859_1)) + ")")
                    }
                    js("onBtState(false,'Verbindung getrennt')")
                } catch (e: Exception) {
                    js("onBtState(false," + JSONObject.quote(e.message ?: "Unbekannter Fehler") + ")")
                }
            }.start()
        }

        @JavascriptInterface
        fun write(t: String) {
            try { sock?.outputStream?.write(t.toByteArray()) } catch (e: Exception) { }
        }
    }
}
