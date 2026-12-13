package expo.modules.reelixexport

import android.net.Uri
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * JS bridge for the native Media3 exporter.
 *
 * The renderer is only shipped on Android today; the TypeScript wrapper keeps
 * the iOS/web bundle importable and surfaces a friendly message there.
 */
class ReelixExportModule : Module() {
  private var exporter: ReelixExporter? = null

  override fun definition() = ModuleDefinition {
    Name("ReelixExport")

    Events("onExportProgress")

    AsyncFunction("exportAsync") { planJson: String, outputPath: String, promise: Promise ->
      if (exporter != null) {
        promise.reject(ExportError("A video export is already running."))
        return@AsyncFunction
      }

      val file = resolveOutputFile(outputPath)
      if (file == null) {
        promise.reject(ExportError("The export destination is invalid."))
        return@AsyncFunction
      }

      val plan = try {
        ExportPlanParser.parse(planJson)
      } catch (error: Throwable) {
        promise.reject(ExportError(error.message ?: "The export plan is invalid."))
        return@AsyncFunction
      }

      val context = appContext.reactContext?.applicationContext
      if (context == null) {
        promise.reject(ExportError("The app context is unavailable."))
        return@AsyncFunction
      }

      val runner = ReelixExporter(context, plan, file)
      exporter = runner

      runner.start(
        object : ReelixExporter.Listener {
          override fun onProgress(progress: Float) {
            sendEvent("onExportProgress", mapOf("progress" to progress))
          }

          override fun onCompleted(result: ReelixExporter.Result) {
            exporter = null
            promise.resolve(
              mapOf(
                "uri" to Uri.fromFile(File(result.filePath)).toString(),
                "filePath" to result.filePath,
                "durationMs" to result.durationMs,
                "fileSizeBytes" to result.fileSizeBytes,
                "width" to result.width,
                "height" to result.height,
              ),
            )
          }

          override fun onFailed(error: Throwable) {
            exporter = null
            promise.reject(ExportError(error.message ?: "The export failed."))
          }

          override fun onCancelled() {
            exporter = null
            promise.reject(ExportCancelledError())
          }
        },
      )
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("cancelAsync") {
      exporter?.cancel()
      exporter = null
    }.runOnQueue(Queues.MAIN)

    OnDestroy {
      exporter?.cancel()
      exporter = null
    }
  }

  private fun resolveOutputFile(outputPath: String): File? {
    val path = outputPath.removePrefix("file://")
    if (path.isBlank()) return null
    return File(path)
  }
}

/** Error surfaced to JS with a stable code so the UI can tell failures apart. */
internal class ExportError(message: String) :
  CodedException("ERR_REELIX_EXPORT", message, null)

/** Cancellation is expected UX, not a failure; the JS wrapper treats it as such. */
internal class ExportCancelledError :
  CodedException("ERR_REELIX_EXPORT_CANCELLED", "The export was cancelled.", null)
