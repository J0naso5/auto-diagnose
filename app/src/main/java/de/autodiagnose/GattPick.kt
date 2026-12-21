package de.autodiagnose

import android.annotation.SuppressLint
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCharacteristic

@SuppressLint("MissingPermission")
object GattPick {
    fun pick(g: BluetoothGatt): Pair<BluetoothGattCharacteristic, BluetoothGattCharacteristic>? {
        for (s in g.services) {
            val id = s.uuid.toString()
            if (id.startsWith("00001800") || id.startsWith("00001801")) continue
            var r: BluetoothGattCharacteristic? = null
            var w: BluetoothGattCharacteristic? = null
            for (c in s.characteristics) {
                val p = c.properties
                if (r == null && (p and 0x30) != 0) r = c
                if (w == null && (p and 0x0C) != 0) w = c
            }
            if (r != null && w != null) return Pair(r, w)
        }
        return null
    }

    fun send(g: BluetoothGatt, c: BluetoothGattCharacteristic, t: String) {
        Thread {
            synchronized(this) {
                val b = t.toByteArray()
                var i = 0
                while (i < b.size) {
                    c.writeType = if ((c.properties and 0x04) != 0)
                        BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
                    else BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
                    c.value = b.copyOfRange(i, minOf(i + 20, b.size))
                    g.writeCharacteristic(c)
                    i += 20
                    Thread.sleep(40)
                }
            }
        }.start()
    }
}
