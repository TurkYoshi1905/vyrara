package com.vyraraofficial.vyrara

import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.webkit.JavascriptInterface

/**
 * Web katmanından Android DownloadManager'a köprü.
 * İndirme sistem bildiriminde ad + boyut gösterir, bitince DownloadManager
 * tamamlandı bildirimi üretir. Yalnızca kullanıcı tıklamasıyla çağrılır.
 */
class DownloadBridge(private val activity: Activity) {
  @JavascriptInterface
  fun download(url: String, fileName: String, sizeLabel: String) {
    try {
      val manager = activity.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val request = DownloadManager.Request(Uri.parse(url))
        .setTitle(fileName)
        .setDescription(sizeLabel)
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
        .setMimeType(mimeTypeFor(fileName))
      manager.enqueue(request)
    } catch (_: Exception) {
      // Köprü hatasında web katmanı blob indirmesine düşer.
    }
  }

  private fun mimeTypeFor(name: String): String? {
    val ext = name.substringAfterLast('.', "").lowercase()
    return when (ext) {
      "mp3" -> "audio/mpeg"
      "wav" -> "audio/wav"
      "ogg" -> "audio/ogg"
      "flac" -> "audio/flac"
      "m4a", "aac" -> "audio/mp4"
      "mp4" -> "video/mp4"
      "webm" -> "video/webm"
      "jpg", "jpeg" -> "image/jpeg"
      "png" -> "image/png"
      "webp" -> "image/webp"
      "gif" -> "image/gif"
      "pdf" -> "application/pdf"
      "zip" -> "application/zip"
      "txt", "md", "log" -> "text/plain"
      "json" -> "application/json"
      else -> null
    }
  }
}
