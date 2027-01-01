import { runSplash, splashPainter, type SplashScene } from "./splashPainter";

const say = (word: "begun" | "covered" | "done") => () => self.postMessage(word);
let run: ReturnType<typeof runSplash> | undefined;
self.onmessage = ({ data }: MessageEvent<{ canvas: OffscreenCanvas; scene: SplashScene } | "placed">) => {
  if (data === "placed") return run?.placed();
  const ctx = data.canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas here");
  run = runSplash(splashPainter(ctx, data.scene), { begun: say("begun"), covered: say("covered"), done: say("done") });
};
