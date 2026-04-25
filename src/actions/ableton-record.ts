import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { focusProcess, pressKeyCode } from "../utils/system";

const ABLETON_PROCESS = "Live";
const ABLETON_BUNDLE_PREFIX = "com.ableton";
const KEY_F9 = 101;    // global record toggle
const KEY_SPACE = 49;  // play/stop
const FOCUS_SETTLE_MS = 100;
const KEYPRESS_GAP_MS = 80; // gap between sequential keypresses

@action({ UUID: "com.matthewgeng.customplugins.record" })
export class AbletonRecord extends SingletonAction {
	private recording = false;

	override async onWillAppear(ev: WillAppearEvent): Promise<void> {
		await ev.action.setState(this.recording ? 1 : 0);
		await ev.action.setTitle(this.recording ? "REC" : "");
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		try {
			const result = await focusProcess(ABLETON_PROCESS, ABLETON_BUNDLE_PREFIX);

			if (result === "not_running") {
				await ev.action.showAlert();
				return;
			}

			await new Promise(resolve => setTimeout(resolve, FOCUS_SETTLE_MS));

			await pressKeyCode(KEY_F9);

			if (this.recording) {
				// Stopping: also stop the transport.
				await new Promise(resolve => setTimeout(resolve, KEYPRESS_GAP_MS));
				await pressKeyCode(KEY_SPACE);
			}

			this.recording = !this.recording;
			await ev.action.setState(this.recording ? 1 : 0);
			await ev.action.setTitle(this.recording ? "REC" : "");
		} catch {
			await ev.action.showAlert();
		}
	}
}
