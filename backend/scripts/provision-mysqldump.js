const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pipeline } = require("stream/promises");
const { Readable } = require("stream");
const { spawn } = require("child_process");

// Pinned official MySQL Community 8.0.46 Linux x86_64 minimal client archive.
// The official MySQL download page publishes this MD5 checksum; verify it before extraction.
const VERSION = "8.0.46";
const ARCHIVE_NAME = `mysql-${VERSION}-linux-glibc2.17-x86_64-minimal.tar.xz`;
const OFFICIAL_MD5 = "d8ec6c48d02e88759eef61c51a6da07d";
const ARCHIVE_URL = `https://cdn.mysql.com/Downloads/MySQL-8.0/${ARCHIVE_NAME}`;
const BUNDLE_ROOT = path.resolve(__dirname, "../vendor/mysql-client");

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, ...options });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr?.on("data", (chunk) => { stderr += chunk.toString(); });
    child.once("error", (error) => reject(new Error(`${command} could not run: ${error.message}`)));
    child.once("close", (code) => code === 0
      ? resolve({ stdout, stderr })
      : reject(new Error(`${command} exited with status ${code}: ${stderr.trim() || stdout.trim()}`)));
  });
}

async function provision() {
  if (process.platform !== "linux") {
    console.log("Skipping the Render Linux mysqldump bundle on this non-Linux build host.");
    return;
  }
  if (process.arch !== "x64") {
    throw new Error(`The pinned Render mysqldump bundle supports Linux x64; this build is ${process.platform}/${process.arch}.`);
  }

  const workDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "iict-mysql-client-build-"));
  const archivePath = path.join(workDirectory, ARCHIVE_NAME);
  const extractionDirectory = path.join(workDirectory, "extract");
  const stagedBundle = path.join(workDirectory, "mysql-client");
  try {
    console.log(`Downloading pinned MySQL ${VERSION} client archive...`);
    const response = await fetch(ARCHIVE_URL, { redirect: "follow" });
    if (!response.ok || !response.body) throw new Error(`MySQL client download failed with HTTP ${response.status}.`);
    await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(archivePath, { flags: "wx", mode: 0o600 }));

    const digest = await new Promise((resolve, reject) => {
      const hash = crypto.createHash("md5");
      const stream = fs.createReadStream(archivePath);
      stream.on("error", reject);
      stream.on("data", (chunk) => hash.update(chunk));
      stream.on("end", () => resolve(hash.digest("hex")));
    });
    if (digest !== OFFICIAL_MD5) throw new Error("Downloaded MySQL client checksum does not match the pinned official checksum.");

    // Extract into a temporary directory instead of passing names from `tar -t`
    // back as member arguments. GNU tar can reject those names when the archive
    // stores directory entries differently (for example, with/without a trailing
    // slash), even though the listed files are present.
    await fs.promises.mkdir(extractionDirectory, { recursive: true });
    await run("tar", ["-xJf", archivePath, "-C", extractionDirectory, "--strip-components=1"]);

    const extractedExecutable = path.join(extractionDirectory, "bin", "mysqldump");
    const extractedLibraries = path.join(extractionDirectory, "lib");
    await fs.promises.access(extractedExecutable, fs.constants.F_OK);
    await fs.promises.access(extractedLibraries, fs.constants.F_OK);

    await fs.promises.mkdir(path.join(stagedBundle, "bin"), { recursive: true });
    await fs.promises.copyFile(extractedExecutable, path.join(stagedBundle, "bin", "mysqldump"));
    await fs.promises.rename(extractedLibraries, path.join(stagedBundle, "lib"));
    const executable = path.join(stagedBundle, "bin", "mysqldump");
    await fs.promises.access(executable, fs.constants.F_OK);
    await fs.promises.chmod(executable, 0o755);

    const verification = await run(executable, ["--version"], {
      env: {
        PATH: process.env.PATH || "",
        LD_LIBRARY_PATH: [path.join(stagedBundle, "lib"), path.join(stagedBundle, "lib", "private")].join(path.delimiter),
      },
    });
    if (!verification.stdout.toLowerCase().includes("mysqldump")) throw new Error("Bundled MySQL client did not pass its build-time version check.");

    await fs.promises.rm(BUNDLE_ROOT, { recursive: true, force: true });
    await fs.promises.mkdir(path.dirname(BUNDLE_ROOT), { recursive: true });
    // The temporary build directory may be on /tmp, a different filesystem from
    // the Render project directory. Copying works across filesystem boundaries;
    // rename() would fail with EXDEV there.
    await fs.promises.cp(stagedBundle, BUNDLE_ROOT, { recursive: true, force: true });
    console.log(`Provisioned and verified ${verification.stdout.trim()} in the backend deploy artifact.`);
  } finally {
    await fs.promises.rm(workDirectory, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  }
}

provision().catch((error) => {
  console.error(`Could not provision the Render MySQL backup client: ${error.message}`);
  process.exitCode = 1;
});
