const { existsSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const addonName = process.argv[2] ?? 'echo-sqlite-store';
const buildTarget = process.argv[3];
const addonDir = path.join(__dirname, '..', 'native', addonName);
const addonPath = path.join(addonDir, `${addonName}.node`);

if (!existsSync(addonPath)) {
  if (process.platform === 'win32' && addonName === 'echo-audio-player') {
    const programFilesDirs = [
      process.env.ProgramFiles,
      process.env['ProgramFiles(x86)'],
      process.env.SystemDrive ? path.join(process.env.SystemDrive, 'Program Files') : null,
      'D:\\Program Files',
    ].filter(Boolean);
    const libclangDirs = [
      process.env.LIBCLANG_PATH,
      process.env.LLVM_PATH,
      ...programFilesDirs.map((dir) => path.join(dir, 'LLVM', 'bin')),
      ...(process.env.PATH ?? '').split(path.delimiter),
    ].filter(Boolean);
    const libclangPath = libclangDirs.find((dir) =>
      ['libclang.dll', 'clang.dll'].some((file) => existsSync(path.join(dir, file))),
    );

    if (!libclangPath) {
      console.error(
        `Cannot build ${addonName}: libclang.dll was not found. Install LLVM with "winget install LLVM.LLVM", or set $env:LIBCLANG_PATH to the directory containing libclang.dll.`,
      );
      process.exit(1);
    }

    process.env.LIBCLANG_PATH = libclangPath;
    console.log(`[${addonName}] Using libclang from ${libclangPath}`);
  }

  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const hasNpmLockfile = existsSync(path.join(addonDir, 'package-lock.json'));
  const installArgs = hasNpmLockfile
    ? ['ci', '--no-audit', '--no-fund']
    : ['install', '--no-save', '--package-lock=false', '--no-audit', '--no-fund'];
  const install = spawnSync(npm, installArgs, {
    cwd: addonDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (install.error) {
    throw install.error;
  }
  if (install.status !== 0) {
    process.exit(install.status ?? 1);
  }

  const buildArgs = ['run', 'build'];
  if (buildTarget) {
    buildArgs.push('--', '--target', buildTarget);
  }
  const build = spawnSync(npm, buildArgs, {
    cwd: addonDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (build.error) {
    throw build.error;
  }
  if (build.status !== 0) {
    process.exit(build.status ?? 1);
  }
  if (!existsSync(addonPath)) {
    throw new Error(`Native addon build completed without creating ${addonPath}`);
  }
}
