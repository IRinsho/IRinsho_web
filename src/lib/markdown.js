/* =========================================================
 *  Markdown 渲染器 —— 真正的实现在 shared/markdown.js
 *  ---------------------------------------------------------
 *  站点、本地后台、云端后台三处都要用同一个渲染器，
 *  否则「后台看到的」和「网站上显示的」会不一致。
 *  所以把实现放到 shared/ 下共用，这里只做转发。
 *  ⚠ 改渲染逻辑请改 shared/markdown.js，不要在这里写实现。
 * ======================================================= */
export * from '../../shared/markdown.js';

/* =========================================================
 *  构建期增强渲染（Shiki 代码高亮 + KaTeX 本地预渲染）
 *  ---------------------------------------------------------
 *  只在 Astro 构建 / Node 环境里调用；浏览器端无需这些依赖。
 *  · Shiki highlighter 全局单例，只初始化一次
 *  · 未知语言自动回退 'text'；缺依赖时整体降级为原版渲染
 * ======================================================= */
import { renderMarkdown, buildLinkIndex, buildBacklinks } from '../../shared/markdown.js';

/** 单例 highlighter —— 第一次调用时创建，后续复用 */
let _highlighter = null;
async function getHighlighter() {
  if (_highlighter) return _highlighter;
  const shiki = await import('shiki');
  _highlighter = await shiki.createHighlighter({
    // 两套主题对应 Kisara / SYNAPSE 双皮肤
    themes: ['github-dark-dimmed', 'vitesse-dark'],
    langs: []          // 按需加载，第一次用到某语言时自动拉取
  });
  return _highlighter;
}

/** KaTeX 单例 */
let _katex = null;
async function getKatex() {
  if (_katex) return _katex;
  _katex = (await import('katex')).default;
  return _katex;
}

/**
 * 构建期完整渲染：Shiki 高亮 + KaTeX 预渲染
 * 任何步骤出错都会降级为同步的 renderMarkdown()
 */
export async function renderNoteHtml(md, options) {
  if (!md) return '';
  let highlightCode = null;
  let renderMath = null;

  // 尝试初始化 Shiki
  try {
    const hl = await getHighlighter();
    highlightCode = async (code, lang) => {
      let useLang = lang;
      try {
        if (!hl.getLoadedLanguages().includes(lang)) {
          await hl.loadLanguage(lang).catch(() => { useLang = 'text'; });
        }
      } catch (e) { useLang = 'text'; }
      return hl.codeToHtml(code, {
        lang: useLang,
        themes: { light: 'github-dark-dimmed', dark: 'vitesse-dark' },
        defaultColor: false     // 双主题输出，由 CSS 变量切换颜色
      });
    };
  } catch (e) {
    // shiki 不可用，保持 highlightCode = null（降级到转义输出）
  }

  // 尝试初始化 KaTeX
  try {
    const katex = await getKatex();
    renderMath = (tex, displayMode) =>
      katex.renderToString(tex, { displayMode, throwOnError: false, strict: false, output: 'html' });
  } catch (e) {
    // katex 不可用，公式保留 $...$ 原文
  }

  // 如果有异步高亮需求，先把所有代码块同步抽出来，再异步高亮后替换
  if (highlightCode) {
    const codeBlocks = [];
    const placeholder = '\u0000SHIKI_BLOCK_';
    // 临时把 renderMarkdown 里的 highlightCode 变成「占位符收集器」
    const syncCollect = (code, lang) => {
      codeBlocks.push({ code, lang });
      return placeholder + (codeBlocks.length - 1) + '\u0000';
    };
    // 先用同步收集模式渲染，拿到带占位符的 HTML
    const baseHtml = renderMarkdown(md, { ...options, highlightCode: syncCollect, renderMath });
    // 再异步把每块替换成真正的高亮 HTML
    let result = baseHtml;
    for (let idx = 0; idx < codeBlocks.length; idx++) {
      const { code, lang } = codeBlocks[idx];
      let hlHtml = '';
      try { hlHtml = await highlightCode(code, lang); } catch (e) { hlHtml = ''; }
      const ph = placeholder + idx + '\u0000';
      // 占位符已经被包在 md-code-block 容器里了，只替换内容部分
      // 找到这个块对应的容器，把 <pre>...</pre> 替换成 Shiki 输出
      result = result.replace(
        new RegExp('<pre class="md-code"><code>[\\s\\S]*?' + ph.replace(/\u0000/g, '\\x00') + '[\\s\\S]*?</code></pre>', 'g'),
        hlHtml
      );
      // 兜底：如果占位符还在就直接替换
      if (result.includes(ph)) {
        result = result.split(ph).join(hlHtml || '<pre class="md-code"><code></code></pre>');
      }
    }
    return result;
  }

  // 没有 Shiki，直接同步渲染（KaTeX 仍然有效）
  return renderMarkdown(md, { ...options, renderMath });
}
