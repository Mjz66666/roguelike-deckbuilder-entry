import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extname, join, resolve, sep } from 'node:path';

const shots = ['cover', 'map', 'reward', 'end'];
const game = fileURLToPath(new URL('../game', import.meta.url));
const output = fileURLToPath(new URL('../screenshots', import.meta.url));
const mime = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript'};

export async function openGameBrowser() {
  const module = process.env.PLAYWRIGHT_MODULE;
  const { chromium } = await import(module ? pathToFileURL(resolve(module)).href : 'playwright');
  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url, 'http://localhost').pathname;
      const file = resolve(game, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
      if (!file.startsWith(game + sep) || !mime[extname(file)]) throw new Error('Unknown file');
      const content = await readFile(file);
      response.writeHead(200, {'Content-Type':mime[extname(file)]}).end(content);
    } catch {
      if (!response.headersSent) response.writeHead(404);
      response.end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const browser = await chromium.launch({headless:true});
    return {
      browser,
      origin: 'http://127.0.0.1:' + server.address().port,
      close: async () => { try { await browser.close(); } finally { server.close(); } }
    };
  } catch (error) {
    server.close();
    throw error;
  }
}

async function capture() {
  const {browser, origin, close} = await openGameBrowser();
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}, deviceScaleFactor:1});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', entry => { if (entry.type()==='error') errors.push(entry.text()); });
    page.on('request', request => {
      if (!request.url().startsWith(origin + '/') && !request.url().startsWith('data:')) errors.push('External request: ' + request.url());
    });
    await mkdir(output, {recursive:true});
    const expected = ['combat','map','reward','victory, defeat'];
    for (const [i, shot] of shots.entries()) {
      await page.goto(origin + '/?shot=' + shot + '&seed=1');
      await page.locator(expected[i].split(', ').map(screen => '#app[data-screen="' + screen + '"]').join(', ')).waitFor({timeout:3000});
      await page.evaluate(() => document.fonts.ready);
      let bytes;
      for (const quality of [92,86,78,66]) {
        bytes = await page.screenshot({type:'jpeg',quality,animations:'disabled'});
        if (bytes.length <= 256 * 1024) break;
      }
      if (errors.length) throw new Error(errors.join('\n'));
      if (bytes.length > 256 * 1024) throw new Error(shot + ' exceeds 256 KiB');
      const filename = (i+1) + '-' + shot + '.jpg';
      await writeFile(join(output,filename),bytes);
      console.log(filename, bytes.length, 'bytes');
    }
  } finally {
    await close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await capture();
