import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const APP_DIRS = [
	"/Applications",
	"/Applications/Utilities",
	"/System/Applications",
	"/System/Applications/Utilities",
];

export async function getInstalledApplications(): Promise<string[]> {
	const apps = new Set<string>();

	for (const dir of APP_DIRS) {
		try {
			const entries = await readdir(dir);
			for (const entry of entries) {
				if (entry.endsWith(".app")) {
					apps.add(entry.slice(0, -4));
				}
			}
		} catch {
			// dir may not exist
		}
	}

	return [...apps].sort((a, b) => a.localeCompare(b));
}

/**
 * Bring an application to the front by app name (e.g. "Ableton Live 12 Suite").
 * Returns "not_running" if the app isn't open.
 */
export async function focusApplication(appName: string): Promise<"success" | "not_running"> {
	const { stdout } = await execFileAsync("osascript", [
		"-e", `if application "${appName}" is running then`,
		"-e", `    tell application "${appName}" to activate`,
		"-e", `    return "success"`,
		"-e", `else`,
		"-e", `    return "not_running"`,
		"-e", `end if`,
	]);
	return stdout.trim() as "success" | "not_running";
}

/**
 * Bring an application to the front by process name, optionally verifying its
 * bundle identifier before acting. Pass bundlePrefix to guard against an
 * unrelated process that happens to share the same name (e.g. "Live").
 * Returns "not_running" if the process isn't found, "mismatch" if the bundle
 * ID doesn't match, or "success".
 */
export async function focusProcess(
	processName: string,
	bundlePrefix?: string,
): Promise<"success" | "not_running" | "mismatch"> {
	const verifyLine = bundlePrefix
		? `        if (bundle identifier of p) does not start with "${bundlePrefix}" then return "mismatch"`
		: "";

	const { stdout } = await execFileAsync("osascript", [
		"-e", "tell application \"System Events\"",
		"-e", `    set procs to (processes whose name is "${processName}")`,
		"-e", "    if (count of procs) = 0 then return \"not_running\"",
		"-e", "    set p to first item of procs",
		"-e", verifyLine,
		"-e", "    set frontmost of p to true",
		"-e", "    return \"success\"",
		"-e", "end tell",
	]);
	return stdout.trim() as "success" | "not_running" | "mismatch";
}

/**
 * Send a key code to the currently focused application via System Events.
 * Call focusProcess / focusApplication first and allow a short settle time.
 */
export async function pressKeyCode(keyCode: number): Promise<void> {
	await execFileAsync("osascript", [
		"-e", "tell application \"System Events\"",
		"-e", `    key code ${keyCode}`,
		"-e", "end tell",
	]);
}
