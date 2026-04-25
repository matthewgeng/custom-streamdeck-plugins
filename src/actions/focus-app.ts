import streamDeck, { action, KeyDownEvent, PropertyInspectorDidAppearEvent, SendToPluginEvent, SingletonAction } from "@elgato/streamdeck";
import { focusApplication, getInstalledApplications } from "../utils/system";

type FocusAppSettings = {
	appName?: string;
};

type PluginMessage = {
	event: string;
};

@action({ UUID: "com.matthewgeng.customplugins.focus-app" })
export class FocusApp extends SingletonAction<FocusAppSettings> {
	// Push the app list as soon as the PI opens.
	override async onPropertyInspectorDidAppear(_ev: PropertyInspectorDidAppearEvent<FocusAppSettings>): Promise<void> {
		const apps = await getInstalledApplications();
		await streamDeck.ui.sendToPropertyInspector({ apps });
	}

	// PI can also explicitly request the list (handles timing edge cases).
	override async onSendToPlugin(ev: SendToPluginEvent<PluginMessage, FocusAppSettings>): Promise<void> {
		if (ev.payload.event === "getApplications") {
			const apps = await getInstalledApplications();
			await streamDeck.ui.sendToPropertyInspector({ apps });
		}
	}

	override async onKeyDown(ev: KeyDownEvent<FocusAppSettings>): Promise<void> {
		const appName = ev.payload.settings.appName?.trim();

		if (!appName) {
			await ev.action.showAlert();
			return;
		}

		try {
			const result = await focusApplication(appName);
			if (result === "not_running") {
				await ev.action.showAlert();
			}
		} catch {
			await ev.action.showAlert();
		}
	}
}
