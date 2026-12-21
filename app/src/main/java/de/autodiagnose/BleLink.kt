package de.autodiagnose

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothProfile
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import java.util.UUID

@SuppressLint("MissingPermission")
class BleLink(private val act: MainActivity, addr: String) : Link {
    private var gatt: BluetoothGatt? = null
    private var tx: BluetoothGattCharacteristic? = null
    @Volatile private var closed = false
    private val h = Handler(Looper.getMainLooper())
    private val timeout = Runnable { fail("Zeitüberschreitung") }

    private fun fail(m: String) {
        val was = closed
        close()
        if (!was) act.js("onBtState(false," + JSONObject.quote(m) + ")")
    }

    private fun push(b: ByteArray?) {
        if (b != null) act.js("onBtData(" + JSONObject.quote(String(b, Charsets.ISO_8859_1)) + ")")
    }

    private fun ready() {
        h.removeCallbacks(timeout)
        act.js("onBtState(true,'')")
    }

    private val cb = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, state: Int) {
            if (state == BluetoothProfile.STATE_CONNECTED) {
                g.discoverServices()
            } else if (state == BluetoothProfile.STATE_DISCONNECTED) {
                fail("Verbindung getrennt (Status " + status + ")")
            }
        }

        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            val pr = GattPick.pick(g)
            if (pr == null) {
                fail("Kein passender Datenkanal gefunden.")
                return
            }
            val r = pr.first
            val w = pr.second
            tx = w
            g.setCharacteristicNotification(r, true)
            val d = r.getDescriptor(UUID.fromString("00002902-0000-1000-8000-00805f9b34fb"))
            if (d == null) {
                ready()
                return
            }
            d.value = if ((r.properties and 0x10) != 0)
                BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
            else BluetoothGattDescriptor.ENABLE_INDICATION_VALUE
            g.writeDescriptor(d)
        }

        override fun onDescriptorWrite(g: BluetoothGatt, d: BluetoothGattDescriptor, status: Int) {
            ready()
        }

        override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic) {
            push(c.value)
        }

        override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic, value: ByteArray) {
            push(value)
        }
    }

    override fun write(t: String) {
        val c = tx ?: return
        val g = gatt ?: return
        GattPick.send(g, c, t)
    }

    override fun close() {
        closed = true
        h.removeCallbacks(timeout)
        try {
            gatt?.disconnect()
            gatt?.close()
        } catch (e: Exception) {
        }
    }

    init {
        val a = BluetoothAdapter.getDefaultAdapter()
        a.cancelDiscovery()
        val d: BluetoothDevice = a.getRemoteDevice(addr)
        h.postDelayed(timeout, 12000)
        gatt = d.connectGatt(act, false, cb, BluetoothDevice.TRANSPORT_LE)
    }
}
