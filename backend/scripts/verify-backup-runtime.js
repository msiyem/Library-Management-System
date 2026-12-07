const { spawn } = require("child_process");
const { findDumpExecutable } = require("../src/services/database-backup.service");
const fs = require("fs");
const path = require("path");

async function main() {
  let executable;
  try {
    executable = await findDumpExecutable();
  } catch (error) {
    throw new Error(`${error.message} On Render, run the documented build command to bundle the Linux client.`);
  }

  const bundledRoot = path.resolve(__dirname, "../vendor/mysql-client");
  const libraryDirectories = [path.join(bundledRoot, "lib"), path.join(bundledRoot, "lib", "private")]
    .filter((directory) => fs.existsSync(directory));
  const childEnvironment = {
    PATH: process.env.PATH || "",
    ...(process.env.LD_LIBRARY_PATH ? { LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH } : {}),
    ...(executable.startsWith(bundledRoot) && libraryDirectories.length
      ? { LD_LIBRARY_PATH: [...libraryDirectories, process.env.LD_LIBRARY_PATH].filter(Boolean).join(path.delimiter) }
      : {}),
  };

  const version = await new Promise((resolve, reject) => {
    const child = spawn(executable, ["--version"], {
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: childEnvironment,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    child.once("error", (error) => reject(new Error(`Backup executable cannot run in this runtime (${error.message}). Check the bundled client and its shared libraries.`)));
    child.once("close", (code) => code === 0
      ? resolve((stdout || stderr).trim())
      : reject(new Error(`Backup executable runtime check failed (exit ${code}): ${stderr.trim() || stdout.trim()}`)));
  });

  if (!version.toLowerCase().includes("mysqldump")) throw new Error("Backup executable runtime check returned an unexpected version response.");
  console.log(`Database backup runtime verified: ${version}`);
}

main().catch((error) => {
  console.error(`Database backup runtime verification failed: ${error.message}`);
  process.exitCode = 1;
});
