import { existsSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';

/**
 * 构建期把 katex.min.css 与 fonts/ 复制到 public/vendor/，
 * 保证公式和字体离线可用、无 404，且缺包时不阻断构建。
 */
export function ensureKatexCss() {
  try {
    const req = createRequire(import.meta.url);
    const src = req.resolve('katex/dist/katex.min.css');
    const vendorDir = join(process.cwd(), 'public', 'vendor');
    const dest = join(vendorDir, 'katex.min.css');
    if (!existsSync(dest)) {
      mkdirSync(vendorDir, { recursive: true });
      copyFileSync(src, dest);
    }
    const fontsSrc = join(dirname(src), 'fonts');
    const fontsDest = join(vendorDir, 'fonts');
    if (existsSync(fontsSrc) && !existsSync(fontsDest)) {
      mkdirSync(fontsDest, { recursive: true });
      for (const file of readdirSync(fontsSrc)) {
        copyFileSync(join(fontsSrc, file), join(fontsDest, file));
      }
    }
    return true;
  } catch {
    return false;
  }
}
