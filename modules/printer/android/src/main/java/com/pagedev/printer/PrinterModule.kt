package com.pagedev.printer

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.IOException
import java.util.UUID

// Jalur serial yang dipakai printer kasir Bluetooth.
private val SERIAL: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
private const val POTONGAN = 512

// Izin diminta dari JavaScript sebelum fungsi di sini dipanggil.
@SuppressLint("MissingPermission")
class PrinterModule : Module() {
  private val giliran = Mutex()

  override fun definition() = ModuleDefinition {
    Name("PageIcePrinter")

    AsyncFunction("daftar") Coroutine { ->
      withContext(Dispatchers.IO) {
        jaga {
          adaptor().bondedDevices
            .filter { it.type != BluetoothDevice.DEVICE_TYPE_LE }
            .map {
              mapOf(
                "nama" to (it.name ?: it.address),
                "alamat" to it.address,
                "printer" to (it.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.IMAGING)
              )
            }
        }
      }
    }

    AsyncFunction("kirim") Coroutine { alamat: String, data: ByteArray ->
      giliran.withLock {
        withContext(Dispatchers.IO) {
          val soket = jaga { sambung(adaptor().getRemoteDevice(alamat)) }
          try {
            jaga {
              val keluar = soket.outputStream
              var i = 0
              while (i < data.size) {
                val n = minOf(POTONGAN, data.size - i)
                keluar.write(data, i, n)
                i += n
              }
              keluar.flush()
            }
            // Printer murah membuang sisa data bila sambungan ditutup terlalu cepat.
            delay(minOf(4000L, 800L + data.size))
          } finally {
            tutup(soket)
          }
        }
      }
    }
  }

  private fun adaptor(): BluetoothAdapter {
    val konteks = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    val adaptor = (konteks.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter
      ?: throw CodedException("TANPA_BLUETOOTH", "HP tidak punya Bluetooth", null)
    if (!adaptor.isEnabled) throw CodedException("BLUETOOTH_MATI", "Bluetooth mati", null)
    return adaptor
  }

  // Sebagian printer hanya menerima sambungan tanpa enkripsi.
  private fun sambung(alat: BluetoothDevice): BluetoothSocket {
    val aman = alat.createRfcommSocketToServiceRecord(SERIAL)
    try {
      aman.connect()
      return aman
    } catch (e: IOException) {
      tutup(aman)
    }
    val biasa = alat.createInsecureRfcommSocketToServiceRecord(SERIAL)
    try {
      biasa.connect()
      return biasa
    } catch (e: IOException) {
      tutup(biasa)
      throw e
    }
  }

  private fun tutup(soket: BluetoothSocket) {
    try {
      soket.close()
    } catch (e: IOException) {
      // Sudah terputus: tidak perlu tindakan.
    }
  }

  private inline fun <T> jaga(tugas: () -> T): T = try {
    tugas()
  } catch (e: SecurityException) {
    throw CodedException("IZIN", "Izin Bluetooth belum diberikan", e)
  } catch (e: IOException) {
    throw CodedException("TIDAK_TERSAMBUNG", e.message ?: "Printer tidak tersambung", e)
  }
}
