package expo.modules.reelixexport

import org.json.JSONObject

/** Parsed, validated form of the JSON plan produced by `buildExportPlan` in @reelix/shared. */
internal data class ExportPlan(
  val width: Int,
  val height: Int,
  val frameRate: Int,
  val durationMs: Long,
  val transitionDurationMs: Long,
  val clips: List<ExportClipPlan>,
  val texts: List<ExportTextPlan>,
  val textAnimation: ExportTextAnimation,
)

internal data class ExportClipPlan(
  val id: String,
  val uri: String,
  val kind: String,
  val startMs: Long,
  val endMs: Long,
  val trimInMs: Long,
  val trimOutMs: Long,
  val speed: Float,
  val filter: String,
  val crop: String,
  val transition: String,
  val transitionStartMs: Long,
  val transitionEndMs: Long,
)

internal data class ExportTextPlan(
  val id: String,
  val text: String,
  val startMs: Long,
  val endMs: Long,
  val font: String,
  val color: String,
  val animation: String,
  val align: String,
  val y: Float,
  val fontSizePx: Float,
)

internal data class ExportTextAnimation(
  val fadeMs: Long,
  val popMs: Long,
  val popFadeMs: Long,
  val typewriterRevealFraction: Float,
  val typewriterMinMs: Long,
)

internal object ExportPlanParser {
  fun parse(json: String): ExportPlan {
    val root = JSONObject(json)

    val width = root.optInt("width", 0)
    val height = root.optInt("height", 0)
    require(width > 0 && height > 0) { "The export resolution is missing." }

    val clipsJson = root.optJSONArray("clips")
    require(clipsJson != null && clipsJson.length() > 0) {
      "Add at least one clip before exporting."
    }

    val clips = ArrayList<ExportClipPlan>(clipsJson.length())
    for (index in 0 until clipsJson.length()) {
      val item = clipsJson.getJSONObject(index)
      val cl = ExportClipPlan(
        id = item.optString("id"),
        uri = item.optString("uri"),
        kind = item.optString("kind", "video"),
        startMs = item.optLong("startMs", 0L),
        endMs = item.optLong("endMs", 0L),
        trimInMs = item.optLong("trimInMs", 0L),
        trimOutMs = item.optLong("trimOutMs", 0L),
        speed = item.optDouble("speed", 1.0).toFloat().coerceIn(0.2f, 10f),
        filter = item.optString("filter", "none"),
        crop = item.optString("crop", "fit"),
        transition = item.optString("transition", "none"),
        transitionStartMs = item.optLong("transitionStartMs", item.optLong("startMs", 0L)),
        transitionEndMs = item.optLong("transitionEndMs", item.optLong("endMs", 0L)),
      )

      require(cl.uri.isNotBlank()) { "A clip is missing its source media." }
      require(cl.endMs > cl.startMs) { "A clip is shorter than one frame." }
      if (cl.kind == "video") {
        require(cl.trimOutMs > cl.trimInMs) { "A video clip has an empty trim window." }
      }
      clips.add(cl)
    }

    val textsJson = root.optJSONArray("texts")
    val texts = ArrayList<ExportTextPlan>()
    if (textsJson != null) {
      for (index in 0 until textsJson.length()) {
        val item = textsJson.getJSONObject(index)
        val text = ExportTextPlan(
          id = item.optString("id"),
          text = item.optString("text"),
          startMs = item.optLong("startMs", 0L),
          endMs = item.optLong("endMs", 0L),
          font = item.optString("font", "clean"),
          color = item.optString("color", "#FFFFFF"),
          animation = item.optString("animation", "none"),
          align = item.optString("align", "center"),
          y = item.optDouble("y", 0.78).toFloat().coerceIn(0f, 1f),
          fontSizePx = item.optDouble("fontSizePx", 28.0).toFloat().coerceAtLeast(1f),
        )
        if (text.text.isNotEmpty() && text.endMs > text.startMs) {
          texts.add(text)
        }
      }
    }

    val animationJson = root.optJSONObject("textAnimation") ?: JSONObject()
    val animation = ExportTextAnimation(
      fadeMs = animationJson.optLong("fadeMs", 300L).coerceAtLeast(1L),
      popMs = animationJson.optLong("popMs", 260L).coerceAtLeast(1L),
      popFadeMs = animationJson.optLong("popFadeMs", 120L).coerceAtLeast(1L),
      typewriterRevealFraction = animationJson
        .optDouble("typewriterRevealFraction", 0.6)
        .toFloat()
        .coerceIn(0.05f, 1f),
      typewriterMinMs = animationJson.optLong("typewriterMinMs", 400L).coerceAtLeast(1L),
    )

    return ExportPlan(
      width = width,
      height = height,
      frameRate = root.optInt("frameRate", 30).coerceIn(15, 60),
      durationMs = root.optLong("durationMs", clips.maxOf { it.endMs }).coerceAtLeast(1L),
      transitionDurationMs = root.optLong("transitionDurationMs", 450L).coerceAtLeast(1L),
      clips = clips,
      texts = texts,
      textAnimation = animation,
    )
  }
}
