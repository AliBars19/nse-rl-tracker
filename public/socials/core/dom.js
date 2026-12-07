// Browser-only half of the runtime: mount a post, wait for fonts and images, fit text.
import { renderPost } from './render.js';
import { fitText } from './fit.js';

let fontsPromise = null;

/** Load every @font-face declared in the page once (base.css), so text measures right. */
export function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([...document.fonts].map((f) => f.load().catch((err) => {
      console.warn('Font failed to load', f.family, err);
    }))).then(() => document.fonts.ready);
  }
  return fontsPromise;
}

const decoded = new Map();

function loadImage(url) {
  if (!decoded.has(url)) {
    const im = new Image();
    im.src = url;
    decoded.set(url, im.decode().then(() => im, (err) => {
      decoded.delete(url);
      console.warn('Image failed to load', url, err);
      return null;
    }));
  }
  return decoded.get(url);
}

/** Every image a rendered post uses: <img> tags and CSS background images. */
export function imageUrls(root) {
  const urls = new Set();
  for (const el of root.querySelectorAll('*')) {
    if (el.tagName === 'IMG' && el.getAttribute('src')) urls.add(el.src);
    const bg = getComputedStyle(el).backgroundImage;
    if (bg && bg !== 'none') {
      for (const m of bg.matchAll(/url\("?(.*?)"?\)/g)) urls.add(m[1]);
    }
  }
  return [...urls];
}

/** Natural size of an image (cached), or null if it fails. */
export async function imageSize(url) {
  const im = await loadImage(url);
  return im ? { width: im.naturalWidth, height: im.naturalHeight } : null;
}

/**
 * Render a post into el and wait until it is final: fonts loaded, every image
 * decoded, [data-fit] text fitted. Resolves the .post element.
 */
export async function mountPost(el, tpl, data, options) {
  el.innerHTML = renderPost(tpl, data, options);
  const post = el.firstElementChild;
  await loadFonts();
  await Promise.all(imageUrls(post).map(loadImage));
  if (post.isConnected) fitText(post);
  return post;
}
