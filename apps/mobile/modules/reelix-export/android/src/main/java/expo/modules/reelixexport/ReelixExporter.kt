@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)

package expo.modules.reelixexport

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.Typeface
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.media3.common.C
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.audio.SpeedProvider
import androidx.media3.effect.CanvasOverlay
import androidx.media3.effect.HslAdjustment
import androidx.media3.effect.MatrixTransformation
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.Presentation
import androidx.media3.effect.RgbAdjustment
import androidx.media3.effect.RgbFilter
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import java.io.File
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Builds a Media3 composition from the shared export plan and renders it to an
 * MP4 in the app cache.
 *
 * All Transformer calls (start/cancel/progress) must run on the application
 * main thread; [start] is therefore called from the module's main handler.
 */
internal class ReelixExporter(
  private val context: Context,
  private val plan: ExportPlan,
  private val outputFile: File,
) {
  interface Listener {
    fun onProgress(progress: Float)
    fun onCompleted(result: Result)
    fun onFailed(error: Throwable)
    fun onCancelled()
  }

  data class Result(
    val filePath: String,
    val durationMs: Long,
    val fileSizeBytes: Long,
    val width: Int,
    val height: Int,
  )

  private val mainHandler = Handler(Looper.getMainLooper())
  private val progressHolder = ProgressHolder()
  private var transformer: Transformer? = null
  private var listener: Listener? = null
  private var finished = false
  private var cancelled = false

  private val progressRunnable = object : Runnable {
    override fun run() {
      val current = transformer ?: return
      if (finished) return

      val state = current.getProgress(progressHolder)
      if (state == Transformer.PROGRESS_STATE_AVAILABLE) {
        listener?.onProgress((progressHolder.progress / 100f).coerceIn(0f, 0.99f))
      }
      mainHandler.postDelayed(this, 250L)
    }
  }

  fun start(listener: Listener) {
    check(Looper.myLooper() == Looper.getMainLooper()) {
      "Media3 Transformer must be started on the main thread."
    }

    this.listener = listener
    finished = false
    cancelled = false

    try {
      outputFile.parentFile?.mkdirs()
      if (outputFile.exists() && !outputFile.delete()) {
        throw IllegalStateException("Could not replace the previous export file.")
      }

      val transformer = Transformer.Builder(context)
        .setVideoMimeType(MimeTypes.VIDEO_H264)
        .setAudioMimeType(MimeTypes.AUDIO_AAC)
        .setEncoderFactory(
          DefaultEncoderFactory.Builder(context)
            .setEnableFallback(true)
            .build(),
        )
        .addListener(
          object : Transformer.Listener {
            override fun onCompleted(
              composition: Composition,
              exportResult: ExportResult,
            ) {
              if (finished) return
              finished = true
              mainHandler.removeCallbacks(progressRunnable)
              this@ReelixExporter.transformer = null
              listener.onProgress(1f)

              val size = when {
                exportResult.fileSizeBytes > 0 -> exportResult.fileSizeBytes
                else -> outputFile.length()
              }
              val duration = when {
                exportResult.approximateDurationMs > 0 -> exportResult.approximateDurationMs
                else -> plan.durationMs
              }

              listener.onCompleted(
                Result(
                  filePath = outputFile.absolutePath,
                  durationMs = duration,
                  fileSizeBytes = size,
                  width = plan.width,
                  height = plan.height,
                ),
              )
            }

            override fun onError(
              composition: Composition,
              exportResult: ExportResult,
              exportException: androidx.media3.transformer.ExportException,
            ) {
              if (finished) return
              finished = true
              mainHandler.removeCallbacks(progressRunnable)
              this@ReelixExporter.transformer = null
              outputFile.delete()
              listener.onFailed(exportException)
            }
          },
        )
        .build()

      this.transformer = transformer
      transformer.start(buildComposition(), outputFile.absolutePath)
      mainHandler.postDelayed(progressRunnable, 250L)
    } catch (error: Throwable) {
      finished = true
      mainHandler.removeCallbacks(progressRunnable)
      transformer = null
      outputFile.delete()
      listener.onFailed(error)
    }
  }

  /** Must be called on the main thread. */
  fun cancel() {
    if (finished) return
    finished = true
    cancelled = true
    mainHandler.removeCallbacks(progressRunnable)

    val current = transformer
    transformer = null
    try {
      current?.cancel()
    } catch (_: Throwable) {
      // The export is already being torn down; nothing else to cancel.
    }
    outputFile.delete()
    listener?.onCancelled()
  }

  private fun buildComposition(): Composition {
    val items = plan.clips.map(::buildClipItem)

    val sequence = EditedMediaItemSequence
      .Builder(setOf(C.TRACK_TYPE_AUDIO, C.TRACK_TYPE_VIDEO))
      .addItems(items)
      .build()

    val transitions = plan.clips
      .filter { it.transition != "none" && it.transitionEndMs > it.transitionStartMs }
      .map { TransitionWindow(it.transition, it.transitionStartMs, it.transitionEndMs) }

    val compositionEffects = mutableListOf<Effect>()

    // Pins the encoder to the requested 1080p frame; the per-clip Presentation
    // above has already applied fit/fill for the individual source.
    compositionEffects.add(
      Presentation.createForWidthAndHeight(
        plan.width,
        plan.height,
        Presentation.LAYOUT_SCALE_TO_FIT,
      ),
    )

    if (transitions.any { it.type == "slide" || it.type == "zoom" }) {
      compositionEffects.add(TransitionMatrixEffect(transitions))
    }
    if (transitions.isNotEmpty()) {
      // TextureOverlays are not Effects; wrap each layer in its own OverlayEffect
      // to preserve draw order (transition wash first, then titles on top).
      compositionEffects.add(OverlayEffect(listOf(TransitionOverlayEffect(transitions))))
    }
    if (plan.texts.isNotEmpty()) {
      compositionEffects.add(OverlayEffect(listOf(TextOverlayEffect(context, plan))))
    }

    return Composition.Builder(sequence)
      .setEffects(Effects(emptyList(), compositionEffects))
      .build()
  }

  private fun buildClipItem(clip: ExportClipPlan): EditedMediaItem {
    val mediaBuilder = MediaItem.Builder().setUri(Uri.parse(clip.uri))

    if (clip.kind == "image") {
      // Stills have no intrinsic duration; the timeline length is authoritative.
      mediaBuilder.setImageDurationMs(max(1L, clip.endMs - clip.startMs))
    } else {
      val trimIn = max(0L, clip.trimInMs)
      val trimOut = max(trimIn + 1L, clip.trimOutMs)
      mediaBuilder.setClippingConfiguration(
        MediaItem.ClippingConfiguration.Builder()
          .setStartPositionMs(trimIn)
          .setEndPositionMs(trimOut)
          .build(),
      )
    }

    val itemBuilder = EditedMediaItem.Builder(mediaBuilder.build())
      .setFrameRate(plan.frameRate)

    if (clip.kind == "image") {
      itemBuilder.setRemoveAudio(true)
    } else if (abs(clip.speed - 1f) > 0.001f) {
      itemBuilder.setSpeed(
        object : SpeedProvider {
          override fun getSpeed(timeUs: Long): Float = clip.speed
          override fun getNextSpeedChangeTimeUs(timeUs: Long): Long = C.TIME_UNSET
        },
      )
    }

    val effects = mutableListOf<Effect>()
    effects.addAll(filterEffects(clip.filter))
    effects.add(
      Presentation.createForWidthAndHeight(
        plan.width,
        plan.height,
        if (clip.crop == "fill") {
          Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP
        } else {
          Presentation.LAYOUT_SCALE_TO_FIT
        },
      ),
    )

    itemBuilder.setEffects(Effects(emptyList(), effects))
    return itemBuilder.build()
  }

  private fun filterEffects(filter: String): List<Effect> = when (filter) {
    "mono" -> listOf(RgbFilter.createGrayscaleFilter())
    "warm" -> listOf(
      RgbAdjustment.Builder()
        .setRedScale(1.08f)
        .setGreenScale(1.0f)
        .setBlueScale(0.88f)
        .build(),
    )
    "cool" -> listOf(
      RgbAdjustment.Builder()
        .setRedScale(0.88f)
        .setGreenScale(1.0f)
        .setBlueScale(1.12f)
        .build(),
    )
    "vivid" -> listOf(
      HslAdjustment.Builder()
        .adjustSaturation(18f)
        .build(),
    )
    "fade" -> listOf(
      HslAdjustment.Builder()
        .adjustSaturation(-22f)
        .adjustLightness(6f)
        .build(),
    )
    else -> emptyList()
  }
}

private data class TransitionWindow(
  val type: String,
  val startMs: Long,
  val endMs: Long,
) {
  val durationMs: Long = max(1L, endMs - startMs)
}

/** Slide/zoom entrance transforms, timed on the composition clock. */
private class TransitionMatrixEffect(
  private val windows: List<TransitionWindow>,
) : MatrixTransformation {
  override fun getMatrix(presentationTimeUs: Long): Matrix {
    val timeMs = presentationTimeUs / 1000.0
    val window = windows.firstOrNull { candidate ->
      (candidate.type == "slide" || candidate.type == "zoom") &&
        timeMs >= candidate.startMs &&
        timeMs < candidate.endMs
    } ?: return Matrix()

    val progress = ((timeMs - window.startMs) / window.durationMs)
      .toFloat()
      .coerceIn(0f, 1f)

    return Matrix().apply {
      when (window.type) {
        // The preview slides the media 40% of the frame width while fading in.
        "slide" -> setTranslate((1f - progress) * 0.8f, 0f)
        "zoom" -> {
          val scale = 1.16f - progress * 0.16f
          setScale(scale, scale)
        }
      }
    }
  }
}

/** Black/white entrance wash. Runs before the text layer so titles stay crisp. */
private class TransitionOverlayEffect(
  private val windows: List<TransitionWindow>,
) : CanvasOverlay(true) {
  private val paint = Paint().apply { isAntiAlias = true }

  override fun onDraw(canvas: Canvas, presentationTimeUs: Long) {
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val timeMs = presentationTimeUs / 1000.0
    val window = windows.firstOrNull { timeMs >= it.startMs && timeMs < it.endMs } ?: return
    val remaining = 1f - ((timeMs - window.startMs) / window.durationMs)
      .toFloat()
      .coerceIn(0f, 1f)

    when (window.type) {
      "fade" -> paint.color = alphaColor(Color.BLACK, remaining)
      "flash" -> paint.color = alphaColor(Color.WHITE, 0.9f * remaining)
      "slide" -> paint.color = alphaColor(Color.BLACK, 0.65f * remaining)
      "zoom" -> paint.color = alphaColor(Color.BLACK, 0.3f * remaining)
      else -> return
    }

    canvas.drawRect(0f, 0f, canvas.width.toFloat(), canvas.height.toFloat(), paint)
  }
}

/**
 * Mirrors PreviewStage's text layout and animations: same 5% side padding,
 * 1.2× line height, vertical anchor, shadow and fade/pop/typewriter timings.
 */
private class TextOverlayEffect(
  context: Context,
  private val plan: ExportPlan,
) : CanvasOverlay(true) {
  private val cleanTypeface = loadTypeface(
    context,
    "fonts/Inter_600SemiBold.ttf",
    "sans-serif-medium",
  )
  private val boldTypeface = loadTypeface(
    context,
    "fonts/SpaceGrotesk_700Bold.ttf",
    "sans-serif-black",
  )
  private val scriptTypeface = Typeface.create("cursive", Typeface.NORMAL)
  private val serifTypeface = Typeface.create("serif", Typeface.NORMAL)

  private val paints = HashMap<String, TextPaint>()
  private val layouts = HashMap<String, StaticLayout>()
  private val colors = HashMap<String, Int>()

  override fun onDraw(canvas: Canvas, presentationTimeUs: Long) {
    canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    val timeMs = presentationTimeUs / 1000.0
    val frameWidth = canvas.width.toFloat()
    val frameHeight = canvas.height.toFloat()
    val padding = frameWidth * 0.05f
    val layoutWidth = max(1, (frameWidth - padding * 2f).roundToInt())
    val widthScale = frameWidth / 390f

    for (text in plan.texts) {
      if (timeMs < text.startMs || timeMs >= text.endMs) continue

      val local = (timeMs - text.startMs).coerceAtLeast(0.0)
      val duration = (text.endMs - text.startMs).toDouble()
      var content = text.text
      var opacity = 1f
      var scale = 1f

      when (text.animation) {
        "fade" -> {
          val fadeIn = local / plan.textAnimation.fadeMs
          val fadeOut = (duration - local) / plan.textAnimation.fadeMs
          opacity = min(1.0, min(fadeIn, fadeOut)).coerceAtLeast(0.0).toFloat()
        }
        "pop" -> {
          val progress = min(1.0, local / plan.textAnimation.popMs)
          scale = (0.72 + 0.28 * progress).toFloat()
          opacity = min(1.0, local / plan.textAnimation.popFadeMs).toFloat()
        }
        "typewriter" -> {
          val revealWindow = max(
            plan.textAnimation.typewriterMinMs.toDouble(),
            duration * plan.textAnimation.typewriterRevealFraction,
          )
          val visible = ceil(
            (min(local, revealWindow) / revealWindow) * text.text.length,
          ).toInt()
          content = text.text.take(visible)
        }
      }

      if (content.isEmpty() || opacity <= 0f) continue

      val paint = paintFor(text)
      val baseColor = colorFor(text)
      val shadowAlpha = (Color.alpha(baseColor) * opacity * 0.55f).roundToInt()
        .coerceIn(0, 255)
      paint.color = withAlpha(baseColor, opacity)
      paint.setShadowLayer(8f * widthScale, 0f, 2f * widthScale, Color.argb(shadowAlpha, 0, 0, 0))

      val layout = layoutFor(text, content, paint, layoutWidth)
      val top = max(4f * widthScale, text.y * frameHeight - text.fontSizePx)

      canvas.save()
      if (scale != 1f) {
        canvas.scale(scale, scale, frameWidth / 2f, top + layout.height / 2f)
      }
      canvas.translate(padding, top)
      layout.draw(canvas)
      canvas.restore()
    }
  }

  private fun paintFor(text: ExportTextPlan): TextPaint {
    return paints.getOrPut(text.id) {
      TextPaint().apply {
        isAntiAlias = true
        textSize = text.fontSizePx
        typeface = typefaceFor(text.font)
      }
    }
  }

  private fun colorFor(text: ExportTextPlan): Int {
    return colors.getOrPut(text.id) {
      runCatching { Color.parseColor(text.color) }.getOrDefault(Color.WHITE)
    }
  }

  private fun layoutFor(
    text: ExportTextPlan,
    content: String,
    paint: TextPaint,
    width: Int,
  ): StaticLayout {
    val key = "${text.id}|$width|$content"
    return layouts.getOrPut(key) {
      StaticLayout.Builder
        .obtain(content, 0, content.length, paint, width)
        .setAlignment(alignmentFor(text.align))
        .setIncludePad(false)
        .setLineSpacing(0f, 1.2f)
        .build()
    }
  }

  private fun typefaceFor(font: String): Typeface = when (font) {
    "bold" -> boldTypeface
    "script" -> scriptTypeface
    "serif" -> serifTypeface
    else -> cleanTypeface
  }

  private fun alignmentFor(align: String): Layout.Alignment = when (align) {
    "left" -> Layout.Alignment.ALIGN_NORMAL
    "right" -> Layout.Alignment.ALIGN_OPPOSITE
    else -> Layout.Alignment.ALIGN_CENTER
  }

  private fun loadTypeface(
    context: Context,
    assetPath: String,
    fallbackFamily: String,
  ): Typeface {
    return runCatching {
      Typeface.createFromAsset(context.assets, assetPath)
    }.getOrElse {
      Typeface.create(fallbackFamily, Typeface.NORMAL)
    }
  }
}

private fun alphaColor(color: Int, opacity: Float): Int {
  val alpha = (255f * opacity).roundToInt().coerceIn(0, 255)
  return Color.argb(alpha, Color.red(color), Color.green(color), Color.blue(color))
}

private fun withAlpha(color: Int, opacity: Float): Int {
  val alpha = (Color.alpha(color) * opacity).roundToInt().coerceIn(0, 255)
  return Color.argb(alpha, Color.red(color), Color.green(color), Color.blue(color))
}
