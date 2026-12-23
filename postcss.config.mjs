import { postcssIsolateStyles } from 'vitepress'

// Keeps VitePress's prose styles (vp-doc.css) out of elements with class vp-raw: the widgets.
export default { plugins: [postcssIsolateStyles({ includeFiles: [/vp-doc\.css/] })] }
