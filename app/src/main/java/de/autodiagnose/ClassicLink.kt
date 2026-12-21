package de.autodiagnose

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothSocket
import org.json.JSONObject
import java.util.UUID

@SuppressLint("MissingPermission")
class ClassicLink(private val act: MainActivity, private val addr: String) : Link {
    private var sock: BluetoothSocket? = null
    @Volatile private var closed = false

    init {
        Thread { run() }.start()
    }

    private fun run() {
        try {
            val a = BluetoothAdapter.getDefaultAdapter()
            a.cancelDiscovery()
            val d = a.getRemoteDevice(addr)
            val uuid = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
            var s: BluetoothSocket? = null
            var err: Exception? = null
            for (mode in 0..2) {
                try {
                    val t: BluetoothSocket = when (mode) {
                        0 -> d.createRfcommSocketToServiceRecord(uuid)
                        1 -> d.createInsecureRfcommSocketToServiceRecord(uuid)
                        else -> d.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
                            .invoke(d, 1) as BluetoothSocket
                    }
                    t.connect()
                    s = t
                    break
                } catch (e: Exception) {
                    err = e
                }
            }
            if (s == null) throw (err ?: Exception("Keine Verbindung"))
            sock = s
            act.js("onBtState(true,'')")
            val inp = s.inputStream
            val buf = ByteArray(256)
            while (!closed) {
                val n = inp.read(buf)
                if (n < 0) break
                act.js("onBtData(" + JSONObject.quote(String(buf, 0, n, Charsets.ISO_8859_1)) + ")")
            }
            if (!closed) act.js("onBtState(false,'Verbindung getrennt')")
        } catch (e: Exception) {
            if (!closed) act.js("onBtState(false," + JSONObject.quote(e.message ?: "Unbekannter Fehler") + ")")
        }
    }

    override fun write(t: String) {
        try {
            sock?.outputStream?.write(t.toByteArray())
        } catch (e: Exception) {
        }
    }

    override fun close() {
        closed = true
        try {
            sock?.close()
        } catch (e: Exception) {
        }
    }
}
