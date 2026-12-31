// Production static build for GENESIS 1.0 (live mode only, no demo scripts).
import { copyFile, readdir, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('./', import.meta.url));
const src = path.join(root, 'src');
const read = (file) => readFile(path.join(src, file), 'utf8');

function rewriteCss(css) {
  return css.replace(/url\(\s*(['"]?)(?!data:|https?:|\/assets\/)\/?([^'")\s]+?\.(?:woff2?|webp|png|svg|jpe?g|avif)(?:\?[^'")\s]*)?)\1\s*\)/gi, (_, q, target) => {
    const folder = /\.woff2?(?:\?|$)/i.test(target) ? '/assets/fonts/' : '/assets/images/';
    return `url(${q}${folder}${target}${q})`;
  });
}

function rewriteJs(js) {
  return js
    .replace(/(['"`])\/sponsors\//g, '$1/assets/images/sponsors/')
    .replace(/(['"`])\/(?!assets\/|scripts\/|styles\/|auth\/|api\/)([a-z0-9_.-]+\.(?:webp|png|svg|jpe?g|avif))/gi, '$1/assets/images/$2')
    .replace(/'\/'\+asset\+\(/g, "'/assets/images/'+asset+(")
    .replace(/'\/'\+asset\+'\.webp'/g, "'/assets/images/'+asset+'.webp'")
    .replace(/src="\/mark\$\{/g, 'src="/assets/images/mark${');
}

function rewriteHtml(html) {
  return html
    .replace(/(href|src)="\/?(?!assets\/|styles\/|scripts\/)([a-z0-9_.-]+\.css(?:\?[^"]*)?)"/gi, '$1="/styles/$2"')
    .replace(/(href|src)="\/?(?!assets\/|styles\/|scripts\/)([a-z0-9_.-]+\.js(?:\?[^"]*)?)"/gi, '$1="/scripts/$2"')
    .replace(/(href|src)="\/?(?!assets\/|styles\/|scripts\/)([a-z0-9_.-]+\.(?:webp|png|svg|jpe?g|avif)(?:\?[^"]*)?)"/gi, '$1="/assets/images/$2"')
    .replace(/(href|src)="\/?(?!assets\/|styles\/|scripts\/)([a-z0-9_.-]+\.woff2?(?:\?[^"]*)?)"/gi, '$1="/assets/fonts/$2"')
    .replace(/link\.href='\/'\+name\+/g, "link.href='/assets/images/'+name+");
}

export async function buildLive(out = path.join(root, 'dist')) {
  const write = (file, content) => writeFile(path.join(out, file), content);
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, 'styles'), { recursive: true });
  await mkdir(path.join(out, 'scripts'), { recursive: true });
  await mkdir(path.join(out, 'assets', 'images', 'sponsors'), { recursive: true });
  await mkdir(path.join(out, 'assets', 'fonts'), { recursive: true });

  const cssFiles = (await readdir(path.join(src, 'styles'), { withFileTypes: true })).filter((f) => f.isFile() && f.name.endsWith('.css'));
  for (const f of cssFiles) {
    const css = await readFile(path.join(src, 'styles', f.name), 'utf8');
    await writeFile(path.join(out, 'styles', f.name), rewriteCss(css));
  }

  const jsFiles = (await readdir(path.join(src, 'scripts'), { withFileTypes: true })).filter((f) => f.isFile() && f.name.endsWith('.js'));
  for (const f of jsFiles) {
    const js = await readFile(path.join(src, 'scripts', f.name), 'utf8');
    await writeFile(path.join(out, 'scripts', f.name), rewriteJs(js));
  }

  const imgFiles = (await readdir(path.join(src, 'assets', 'images'), { withFileTypes: true })).filter(
    (f) => f.isFile() && /\.(?:png|jpe?g|webp|avif|svg)$/i.test(f.name)
  );
  for (const f of imgFiles) {
    await copyFile(path.join(src, 'assets', 'images', f.name), path.join(out, 'assets', 'images', f.name));
  }

  const sponsorFiles = (await readdir(path.join(src, 'assets', 'images', 'sponsors'), { withFileTypes: true })).filter(
    (f) => f.isFile() && /\.(?:png|jpe?g|webp|avif|svg)$/i.test(f.name)
  );
  for (const f of sponsorFiles) {
    await copyFile(
      path.join(src, 'assets', 'images', 'sponsors', f.name),
      path.join(out, 'assets', 'images', 'sponsors', f.name)
    );
  }

  const fontFiles = (await readdir(path.join(src, 'assets', 'fonts'), { withFileTypes: true })).filter(
    (f) => f.isFile() && /\.(?:woff2?|txt)$/i.test(f.name)
  );
  for (const f of fontFiles) {
    await copyFile(path.join(src, 'assets', 'fonts', f.name), path.join(out, 'assets', 'fonts', f.name));
  }

  async function page(filename, html) {
    const csp = "connect-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'";
    const head = `<head><meta charset="utf-8">\n <meta http-equiv="Content-Security-Policy" content="${csp}">\n <meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">`;
    html = rewriteHtml(
      html
        .replace('<meta charset="utf-8">', '')
        .replace('<html lang="en-IN">', '<html lang="en-IN" data-workspace="live">')
        .replace('<head>', head)
    );
    await write(filename, html);
  }

  await page(
    'index.html',
    (await read('pages/homepage.html')).replace(/<!-- launch\s+[\s\S]*?-->/g, '').replace(/<!-- \/?live -->/g, '')
  );
  await page('register.html', (await read('pages/registration-page.html')).replace('<!-- theme -->', ''));
  await page('desk.html', await read('pages/desk.html'));
  console.log('Built production live frontend in frontend/dist.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildLive();
