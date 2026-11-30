import "server-only";
import { spawn } from "node:child_process";

export const FFMPEG = () => process.env.FFMPEG_PATH || "ffmpeg";
export const FFPROBE = () => process.env.FFPROBE_PATH || "ffprobe";

export function run(
  bin: string,
  args: string[],
  opts: { onStderr?: (line: string) => void; cwd?: string } = {},
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { cwd: opts.cwd });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (d) => (stdout += d.toString()));
    p.stderr.on("data", (d) => {
      const s = d.toString();
      stderr += s;
      if (stderr.length > 200_000) stderr = stderr.slice(-100_000);
      opts.onStderr?.(s);
    });
    p.on("error", (e) =>
      reject(
        new Error(
          `${bin} 실행 실패: ${e.message}. FFmpeg가 설치되어 있는지 확인하거나 FFMPEG_PATH 환경 변수를 지정하세요.`,
        ),
      ),
    );
    p.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${bin} 종료 코드 ${code}\n${stderr.slice(-1500)}`));
    });
  });
}

export async function probeDuration(file: string): Promise<number> {
  const { stdout } = await run(FFPROBE(), [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    file,
  ]);
  const d = parseFloat(stdout.trim());
  return Number.isFinite(d) ? d : 0;
}

/** atempo 는 0.5~2.0 범위만 허용 → 그 안이면 1단계로 충분 */
export async function changeTempo(input: string, output: string, speed: number) {
  await run(FFMPEG(), ["-y", "-i", input, "-filter:a", `atempo=${speed.toFixed(3)}`, "-b:a", "192k", output]);
}

export async function makeSilence(output: string, seconds: number) {
  await run(FFMPEG(), [
    "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", seconds.toFixed(2), "-b:a", "128k", output,
  ]);
}

/** 데모 모드용 플레이스홀더 이미지 (그라디언트) */
export async function makePlaceholderImage(output: string, seed: number) {
  const palettes = [
    ["0x1e3c72", "0x2a5298"],
    ["0x8e2de2", "0x4a00e0"],
    ["0xff512f", "0xdd2476"],
    ["0x11998e", "0x38ef7d"],
    ["0xfc4a1a", "0xf7b733"],
    ["0x232526", "0x414345"],
  ];
  const [c0, c1] = palettes[seed % palettes.length];
  await run(FFMPEG(), [
    "-y", "-f", "lavfi",
    "-i", `gradients=s=1080x1920:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=1080:y1=1920:seed=${seed}`,
    "-frames:v", "1", output,
  ]);
}
