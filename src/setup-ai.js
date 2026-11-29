import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const isWin = process.platform === 'win32';
const isAppleSilicon = process.platform === 'darwin' && process.arch === 'arm64';
const pyCmd = isWin ? 'python' : 'python3';
const venvPip = isWin
  ? path.join(ROOT_DIR, '.venv', 'Scripts', 'pip.exe')
  : path.join(ROOT_DIR, '.venv', 'bin', 'pip');

function run(cmd, args) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { cwd: ROOT_DIR, stdio: 'inherit' });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}

console.log('🚀 AppScreenator — Setting up 100% free local AI image engine...');
console.log(`   Platform: ${process.platform} (${process.arch})`);

run(pyCmd, ['-m', 'venv', '.venv']);
run(venvPip, ['install', '--upgrade', 'pip']);

if (isAppleSilicon) {
  console.log('\n🍎 Apple Silicon detected — installing mflux (FLUX.1-schnell 4-bit MLX) + offline argostranslate...');
  run(venvPip, ['install', 'mflux', 'argostranslate']);
} else {
  console.log('\n🪟 Windows/Linux/Intel detected — installing diffusers + torch + offline argostranslate...');
  run(venvPip, ['install', 'torch', 'diffusers', 'transformers', 'accelerate', 'safetensors', 'pillow', 'argostranslate']);
}

console.log('\n✅ Local AI image engine ready! Zero API keys, 100% local & free.');
