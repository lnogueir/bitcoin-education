import fs from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

const MACOS_SYSTEM_CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const envBrowser = process.env.REMOTION_BROWSER_EXECUTABLE?.trim();
const forceHeadless = process.env.REMOTION_HEADLESS === "true";

if (envBrowser && envBrowser !== "bundled" && envBrowser !== "none") {
  if (fs.existsSync(envBrowser)) {
    Config.setBrowserExecutable(envBrowser);
    if (
      !envBrowser.toLowerCase().includes("headless-shell") &&
      !forceHeadless
    ) {
      Config.setChromiumHeadlessMode(false);
    }
  }
} else if (
  !envBrowser &&
  process.platform === "darwin" &&
  fs.existsSync(MACOS_SYSTEM_CHROME)
) {
  Config.setBrowserExecutable(MACOS_SYSTEM_CHROME);
  if (!forceHeadless) {
    Config.setChromiumHeadlessMode(false);
  }
}
