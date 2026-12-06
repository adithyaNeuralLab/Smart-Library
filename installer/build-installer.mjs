import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, "..");
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");
const outDir = path.join(rootDir, "SmartLibrary-Installer");
const payloadDir = path.join(outDir, "payload");
const buildTmp = path.join(__dirname, ".build-tmp");

const run = (cmd, cwd = rootDir) => {
    console.log(`> ${cmd}`);
    execSync(cmd, { cwd, stdio: "inherit" });
};

fs.rmSync(outDir, { recursive: true, force: true });
fs.rmSync(buildTmp, { recursive: true, force: true });
fs.mkdirSync(payloadDir, { recursive: true });
fs.mkdirSync(buildTmp, { recursive: true });

// 1. Build frontend production bundle
run("npm run build", frontendDir);
fs.cpSync(path.join(frontendDir, "dist"), path.join(payloadDir, "public"), { recursive: true });

// 2. Bundle backend + standalone entrypoint into single CommonJS file using esbuild
const bundlePath = path.join(buildTmp, "smartlibrary-bundle.cjs");
const esbuildBin = path.join(backendDir, "node_modules", ".bin", "esbuild.cmd");
run(
    `"${esbuildBin}" "${path.join(__dirname, "standalone-entry.js")}" --bundle --platform=node --target=node22 --format=cjs --outfile="${bundlePath}"`,
    backendDir
);

// 3. Generate Node.js Single Executable Application (SEA) blob
const seaConfigPath = path.join(buildTmp, "sea-config.json");
const seaBlobPath = path.join(buildTmp, "sea-prep.blob");
fs.writeFileSync(
    seaConfigPath,
    JSON.stringify({
        main: bundlePath,
        output: seaBlobPath,
        disableExperimentalSEAWarning: true
    }),
    "utf8"
);

run(`"${process.execPath}" --experimental-sea-config "${seaConfigPath}"`, buildTmp);

// 4. Copy node.exe and inject SEA blob into SmartLibrary.exe
const standaloneExe = path.join(payloadDir, "SmartLibrary.exe");
fs.copyFileSync(process.execPath, standaloneExe);

const postjectBin = path.join(backendDir, "node_modules", ".bin", "postject.cmd");
run(
    `"${postjectBin}" "${standaloneExe}" NODE_SEA_BLOB "${seaBlobPath}" --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2`,
    buildTmp
);

// 5. Copy config template and install guide
fs.copyFileSync(path.join(backendDir, ".env.example"), path.join(payloadDir, ".env.example"));

// 6. Compile native Windows SetupInstaller.exe using .NET Framework csc.exe
const cscPath = "C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe";
const setupExe = path.join(outDir, "SmartLibrary-Setup.exe");
run(
    `"${cscPath}" /nologo /target:winexe /out:"${setupExe}" /r:System.Windows.Forms.dll /r:System.Drawing.dll "${path.join(__dirname, "SetupInstaller.cs")}"`,
    __dirname
);

fs.writeFileSync(
    path.join(outDir, "INSTALL_GUIDE.txt"),
    [
        "Smart Library v2.0 - Standalone Windows Installation",
        "====================================================",
        "",
        "Option 1: Guided Windows Installer",
        "  1. Ensure MongoDB is running locally on mongodb://127.0.0.1:27017",
        "  2. Double-click SmartLibrary-Setup.exe",
        "  3. Choose installation folder (default: %LocalAppData%\\SmartLibrary)",
        "  4. Launch from the Desktop / Start Menu shortcut!",
        "",
        "Silent Install (CLI):",
        "  SmartLibrary-Setup.exe --silent",
        "",
        "Option 2: Portable Mode",
        "  Run payload\\SmartLibrary.exe directly. It will auto-create .env on first",
        "  launch, start the server at http://localhost:5000, and open your browser.",
        ""
    ].join("\r\n"),
    "utf8"
);

fs.rmSync(buildTmp, { recursive: true, force: true });
console.log(`\nStandalone installer folder created at: ${outDir}`);
