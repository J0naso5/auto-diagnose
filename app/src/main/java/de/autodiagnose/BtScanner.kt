package de.autodiagnose

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import org.json.JSONObject

@SuppressLint("MissingPermission")
class BtScanner(private val act: MainActivity) {
    private val seen = HashSet<String>()
    private var on = false
    private val h = Handler(Looper.getMainLooper())
    private val stopper = Runnable { stop() }

    private val rx = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            if (i.action == BluetoothDevice.ACTION_FOUND) {
                val d = i.getParcelableExtra<BluetoothDevice>(BluetoothDevice.EXTRA_DEVICE)
                if (d != null) add(d)
            } else if (i.action == BluetoothAdapter.ACTION_DISCOVERY_FINISHED) {
                stop()
            }
        }
    }

    private fun add(d: BluetoothDevice) {
        if (!seen.add(d.address)) return
        val le = d.type == BluetoothDevice.DEVICE_TYPE_LE
        val bonded = d.bondState == BluetoothDevice.BOND_BONDED
        val n = d.name ?: ""
        act.js("onBtDevice(" + JSONObject.quote(n) + "," + JSONObject.quote(d.address) + "," + le + "," + bonded + ")")
    }

    fun start() {
        val a = BluetoothAdapter.getDefaultAdapter()
        if (a == null || !a.isEnabled) {
            act.js("onBtScan(false,'Bluetooth ist ausgeschaltet.')")
            return
        }
        stop()
        seen.clear()
        on = true
        val f = IntentFilter()
        f.addAction(BluetoothDevice.ACTION_FOUND)
        f.addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED)
        act.registerReceiver(rx, f)
        for (d in a.bondedDevices) add(d)
        a.startDiscovery()
        act.js("onBtScan(true,'')")
        h.postDelayed(stopper, 20000)
    }

    fun stop() {
        h.removeCallbacks(stopper)
        if (!on) return
        on = false
        try {
            act.unregisterReceiver(rx)
        } catch (e: Exception) {
        }
        try {
            BluetoothAdapter.getDefaultAdapter()?.cancelDiscovery()
        } catch (e: Exception) {
        }
        act.js("onBtScan(false,'')")
    }
}
