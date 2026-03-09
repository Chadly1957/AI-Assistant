import {
  PorcupineManager,
  BuiltInKeywords,
  type PorcupineError,
} from '@picovoice/porcupine-react-native';

export type WakeWordCallback = () => void;
export type WakeWordErrorCallback = (error: string) => void;

/**
 * WakeWordService wraps Picovoice Porcupine for always-on "Hey Aria" detection.
 *
 * Default keyword: PORCUPINE (free built-in keyword for testing).
 *
 * To use a custom "Hey Aria" keyword:
 *   1. Sign up free at https://console.picovoice.ai
 *   2. Go to Porcupine → Create Keyword → type "Hey Aria" → train → download
 *      the Android .ppn file.
 *   3. Place it at: assets/hey-aria_android.ppn
 *   4. Change fromBuiltInKeywords → fromKeywordPaths and pass the asset path.
 *
 * Access key: free at https://console.picovoice.ai (EXPO_PUBLIC_PICOVOICE_ACCESS_KEY)
 */
class WakeWordService {
  private manager: PorcupineManager | null = null;
  private _isRunning = false;

  get isRunning(): boolean {
    return this._isRunning;
  }

  async start(
    onWakeWord: WakeWordCallback,
    onError?: WakeWordErrorCallback,
  ): Promise<void> {
    if (this._isRunning) return;

    const accessKey = process.env.EXPO_PUBLIC_PICOVOICE_ACCESS_KEY;
    if (!accessKey) {
      onError?.('EXPO_PUBLIC_PICOVOICE_ACCESS_KEY is not set. Wake word disabled.');
      return;
    }

    const handleDetection = (keywordIndex: number) => {
      if (keywordIndex === 0) {
        onWakeWord();
      }
    };

    const handleError = (error: PorcupineError) => {
      this._isRunning = false;
      onError?.(error.message ?? 'Wake word error');
    };

    try {
      this.manager = await PorcupineManager.fromBuiltInKeywords(
        accessKey,
        [BuiltInKeywords.PORCUPINE], // ← swap to custom keyword path for "Hey Aria"
        handleDetection,
        handleError,
      );
      await this.manager.start();
      this._isRunning = true;
    } catch (err) {
      this._isRunning = false;
      const message = err instanceof Error ? err.message : String(err);
      onError?.(message);
    }
  }

  async stop(): Promise<void> {
    if (!this._isRunning) return;
    try {
      await this.manager?.stop();
    } catch (_) {
      /* ignore */
    }
    this._isRunning = false;
  }

  async destroy(): Promise<void> {
    await this.stop();
    try {
      await this.manager?.delete();
    } catch (_) {
      /* ignore */
    }
    this.manager = null;
  }
}

export const wakeWordService = new WakeWordService();
