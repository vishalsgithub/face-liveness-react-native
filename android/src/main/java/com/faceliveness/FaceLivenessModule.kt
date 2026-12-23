// Modified from upstream 1.1.0; see CHANGELOG.md (1.2.0).
package com.faceliveness

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import java.io.File
import java.io.InputStream
import java.nio.ByteBuffer
import java.util.concurrent.Executors

@ReactModule(name = FaceLivenessModule.NAME)
class FaceLivenessModule(reactContext: ReactApplicationContext) :
  NativeFaceLivenessSpec(reactContext) {

  override fun getName(): String = NAME

  override fun detectInFile(path: String, livenessThreshold: Double, allFaces: Boolean, promise: Promise) {
    executor.execute {
      try {
        val engine = NativeEngine.shared(reactApplicationContext)
        // EXIF orientation is applied by the engine, so decode the raw pixels.
        val orientation = open(path).use { ExifInterface(it) }
          .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
          .coerceIn(1, 8)
        // Full-size camera photos need 100 MB or more of memory and gain nothing: the models
        // look at 192 px and 80 px versions.
        val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        open(path).use { BitmapFactory.decodeStream(it, null, size) }
        val bitmap = open(path).use {
          BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply {
            inPreferredConfig = Bitmap.Config.ARGB_8888
            inSampleSize = sampleSize(size.outWidth, size.outHeight)
          })
        } ?: throw IllegalArgumentException("Could not read an image at $path")

        // ARGB_8888 bitmaps are RGBA in memory.
        val pixels = ByteBuffer.allocateDirect(bitmap.rowBytes * bitmap.height)
        bitmap.copyPixelsToBuffer(pixels)
        val faces = engine.detectRgba(pixels, bitmap.width, bitmap.height, bitmap.rowBytes, orientation, allFaces)
        val bitmapW = bitmap.width
        val bitmapH = bitmap.height
        bitmap.recycle()

        // Report bounds in pixels of the original photo.
        val swap = orientation >= 5
        val scaleX = if (swap) size.outHeight / bitmapH.toDouble() else size.outWidth / bitmapW.toDouble()
        val scaleY = if (swap) size.outWidth / bitmapW.toDouble() else size.outHeight / bitmapH.toDouble()
        val result = Arguments.createArray()
        for (face in faces) {
          result.pushMap(Arguments.createMap().apply {
            putDouble("x", face.bounds.left * scaleX)
            putDouble("y", face.bounds.top * scaleY)
            putDouble("width", face.bounds.width() * scaleX)
            putDouble("height", face.bounds.height() * scaleY)
            putDouble("detectionConfidence", face.detectionConfidence.toDouble())
            putDouble("livenessScore", face.livenessScore.toDouble())
            putBoolean("isLive", face.livenessScore >= livenessThreshold)
          })
        }
        promise.resolve(result)
      } catch (e: LivenessEngineException) {
        promise.reject("engine-error", e.message, e)
      } catch (e: Exception) {
        promise.reject("invalid-image", e.message ?: "Could not read the image.", e)
      } catch (e: OutOfMemoryError) {
        promise.reject("out-of-memory", "The image is too large to process.", e)
      }
    }
  }

  /**
   * Opens a file path, file:// / content:// / android.resource:// URI, or the resource
   * name React Native uses for bundled images in release builds (e.g. "assets_face").
   */
  private fun open(path: String): InputStream {
    val context = reactApplicationContext
    val uri = Uri.parse(path)
    return when (uri.scheme) {
      "content", "file", "android.resource" -> context.contentResolver.openInputStream(uri)
        ?: throw IllegalArgumentException("Could not open $path")
      null -> {
        val file = File(path)
        if (file.exists()) return file.inputStream()
        val name = path.substringBeforeLast('.').replace(Regex("[^A-Za-z0-9_]"), "_").lowercase()
        val id = sequenceOf("drawable", "raw")
          .map { context.resources.getIdentifier(name, it, context.packageName) }
          .firstOrNull { it != 0 }
          ?: throw IllegalArgumentException("No file or bundled image named $path")
        context.resources.openRawResource(id)
      }
      else -> throw IllegalArgumentException("Unsupported URI: $path (use a file path, file:// or content:// URI)")
    }
  }

  companion object {
    const val NAME = "FaceLiveness"
    private const val MAX_IMAGE_SIDE = 2048

    /** Smallest power of two that brings the longer side down to MAX_IMAGE_SIDE. */
    internal fun sampleSize(width: Int, height: Int): Int {
      var sample = 1
      while (maxOf(width, height) / sample > MAX_IMAGE_SIDE) sample *= 2
      return sample
    }

    private val executor = Executors.newSingleThreadExecutor()
  }
}
