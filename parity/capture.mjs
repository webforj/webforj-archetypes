/**
 * Captures what a running application looks like and how it reacts, as plain data and screenshots.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AppError } from './apps.mjs';

export const THEMES = ['light', 'dark'];

const LOAD_TIMEOUT_MS = 60_000;
const LOAD_ATTEMPTS = 4;
const STEP_TIMEOUT_MS = 15_000;
const SETTLE_INTERVAL_MS = 400;
const SETTLE_TIMEOUT_MS = 60_000;
// What a page needs to look complete. The connection to the server stays open and is not part of it.
const RENDERING_RESOURCES = ['stylesheet', 'script', 'image', 'font'];
const WATERMARK = '.webforj-watermark';

// The sidemenu drawer collapses below 800 pixels
const VIEWPORT = { width: 1100, height: 750 };

/** Reads the routes of the views from the generated sources, whatever their language. */
export function findRoutes(dir) {
  const sources = readdirSync(join(dir, 'src', 'main'), { recursive: true })
    .filter((file) => /[\\/]views[\\/][^\\/]+$/.test(file))
    .map((file) => readFileSync(join(dir, 'src', 'main', file), 'utf8'));
  const routes = sources.flatMap((source) =>
    [...source.matchAll(/@Route(?:Alias)?\(\s*(?:value\s*=\s*)?"([^"]*)"/g)].map(([, route]) => `/${route.replace(/^\//, '')}`)
  );

  return [...new Set(routes)].sort();
}

/**
 * Describes the rendered page, shadow trees included. Runs in the browser.
 *
 * Left out is what differs between two runs of the same application: generated ids, focus markers,
 * the trial watermark and, on BBj, the application name in links. The inline style is left out
 * because the computed style covers it.
 */
function describePage({ watermark, basePath }) {
  const STYLES = [
    'color', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat',
    'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'text-decoration-line',
    'margin', 'padding', 'border', 'border-radius', 'box-shadow', 'opacity', 'visibility',
    'display', 'position', 'flex-direction', 'align-items', 'justify-content', 'gap', 'max-width', 'z-index'
  ];
  const IGNORED_TAGS = ['SCRIPT', 'STYLE', 'LINK'];
  const IGNORED_ATTRIBUTES = /^(id|dwc-id|style|data-.*|aria-(labelledby|describedby|controls|owns)|for)$/;

  const normalize = (name, value) => {
    if (name === 'class') {
      return value.split(/\s+/).sort().join(' ');
    }
    return basePath && value.startsWith(basePath) ? value.slice(basePath.length) || '/' : value;
  };

  const describe = (element) => {
    const computed = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const ownText = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.data);

    return {
      tag: element.tagName.toLowerCase(),
      text: ownText.join('').replace(/\s+/g, ' ').trim(),
      box: [box.x, box.y, box.width, box.height].map((value) => Math.round(value * 10) / 10).join(' '),
      attributes: Object.fromEntries(
        [...element.attributes]
          .filter(({ name }) => !IGNORED_ATTRIBUTES.test(name))
          .map(({ name, value }) => [name, normalize(name, value)])
          .sort(([a], [b]) => a.localeCompare(b))
      ),
      styles: Object.fromEntries(STYLES.map((name) => [name, computed.getPropertyValue(name)])),
      children: [...(element.shadowRoot?.children ?? []), ...element.children]
        .filter((child) => !IGNORED_TAGS.includes(child.tagName) && !child.matches(watermark))
        .map(describe)
    };
  };

  return describe(document.body);
}

/**
 * Waits until the page stopped changing and returns its description.
 *
 * @param pending the requests under way. A server that holds back a stylesheet leaves the page
 *        unchanged but incomplete
 */
async function settle(page, pending) {
  await page.evaluate(() => document.fonts.ready);
  const basePath = new URL(page.url()).pathname.match(/^\/webapp\/[^/]+/)?.[0] ?? '';

  let previous;
  let repeats = 0;
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const tree = await page.evaluate(describePage, { watermark: WATERMARK, basePath });
    const current = JSON.stringify(tree);
    repeats = current === previous && pending.size === 0 ? repeats + 1 : 0;
    if (repeats === 3) {
      return tree;
    }
    previous = current;
    await sleep(SETTLE_INTERVAL_MS);
  }

  const open = [...pending].map((request) => request.url()).join('\n');
  throw new AppError(`The page ${page.url()} did not finish loading${open && `, still waiting for\n${open}`}`);
}

/**
 * Leaves the page before its context closes. The server then ends the session at once, otherwise
 * it waits for a reconnect and keeps the license of the session for minutes.
 */
async function close(context) {
  for (const page of context.pages()) {
    await page.goto('about:blank').catch(() => {});
  }
  await context.close();
}

function trackRequests(page) {
  const pending = new Set();
  page.on('request', (request) => {
    if (RENDERING_RESOURCES.includes(request.resourceType())) {
      pending.add(request);
    }
  });
  page.on('requestfinished', (request) => pending.delete(request));
  page.on('requestfailed', (request) => pending.delete(request));

  return pending;
}

/** Opens a page in a fresh session and resolves once it is fully rendered. */
async function open(browser, url, theme) {
  const context = await browser.newContext({ viewport: VIEWPORT, colorScheme: theme, reducedMotion: 'reduce' });
  context.setDefaultTimeout(STEP_TIMEOUT_MS);
  try {
    const page = await context.newPage();
    const broken = [];
    const errors = [];
    const pending = trackRequests(page);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400) {
        broken.push(`HTTP ${response.status()} ${response.url()}`);
      }
    });

    await page.goto(url, { timeout: LOAD_TIMEOUT_MS });
    await page.addStyleTag({ content: `${WATERMARK} { display: none !important; }` });
    await page.locator('.explore-component, dwc-button').first().waitFor({ timeout: LOAD_TIMEOUT_MS });
    const tree = await settle(page, pending);
    if (broken.length > 0) {
      throw new AppError(`Requests failed:\n${[...new Set(broken)].join('\n')}`);
    }

    return { page, pending, tree, errors };
  } catch (error) {
    await close(context);
    throw error;
  }
}

/**
 * Hands a loaded page to the callback. Only the load is retried, it can fail for reasons outside the
 * application, a used up license for example.
 */
async function load(browser, url, theme, callback) {
  const opened = await openWithRetry(browser, url, theme);
  try {
    return await callback(opened.page, opened);
  } finally {
    await close(opened.page.context());
  }
}

async function openWithRetry(browser, url, theme) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await open(browser, url, theme);
    } catch (error) {
      if (attempt === LOAD_ATTEMPTS) {
        throw new AppError(`${url} did not load correctly in ${attempt} attempts: ${error.message}`);
      }
      console.log(`    retrying ${url}: ${error.message.split('\n').slice(0, 2).join(' ')}`);
      await sleep(attempt * 15_000);
    }
  }
}

async function readToast(page) {
  const toast = page.locator('dwc-toast').first();
  await toast.waitFor({ state: 'attached' });
  await sleep(500);

  return toast.evaluate((element) => ({
    text: (element.text || element.message || element.innerText || '').trim(),
    theme: element.getAttribute('theme'),
    placement: element.getAttribute('placement')
  }));
}

/** The state a navigation leads to. */
async function readView(page, url, pending) {
  await settle(page, pending);
  const text = async (selector) => (await page.locator(selector).last().innerText()).replace(/\s+/g, ' ').trim();

  return { path: page.url().replace(url, ''), title: await page.title(), heading: await text('h1'), view: await text('.explore-component') };
}

const clickCta = (page) => page.locator('.explore-component dwc-button').click();

/** What to do in each archetype. Every step returns plain data that must match between languages. */
const INTERACTIONS = {
  'hello-world': {
    'greets by name': async (page) => {
      await page.locator('dwc-textfield input, input').first().fill('Ada');
      await page.keyboard.press('Tab');
      await page.locator('dwc-button').click();
      return readToast(page);
    }
  },
  blank: {
    'opens the component overview': async (page) => {
      // The documentation itself does not matter, so nothing is requested from it
      await page.context().route(/docs\.webforj\.com/, (route) => route.fulfill({ body: 'docs' }));
      const [popup] = await Promise.all([page.context().waitForEvent('page'), clickCta(page)]);
      await popup.waitForURL(/docs\.webforj\.com/);
      return { opened: popup.url() };
    }
  },
  tabs: {
    'shows a toast': async (page) => { await clickCta(page); return readToast(page); },
    'navigates with the tabs and back': async (page, url, pending) => {
      const states = [];
      for (const tab of await page.locator('dwc-tab').all()) {
        await tab.click();
        states.push(await readView(page, url, pending));
      }
      await page.goBack();
      states.push(await readView(page, url, pending));
      return states;
    }
  },
  sidemenu: {
    'shows a toast': async (page) => { await clickCta(page); return readToast(page); },
    'navigates with the menu and back': async (page, url, pending) => {
      const states = [];
      for (const item of await page.locator('dwc-app-nav-item').all()) {
        await item.click();
        states.push(await readView(page, url, pending));
      }
      await page.goBack();
      states.push(await readView(page, url, pending));
      return states;
    },
    'shows a toast for every toolbar button and toggles the theme': async (page) => {
      const theme = () => page.evaluate(() => document.documentElement.getAttribute('data-app-theme'));
      const states = [];
      for (const name of ['search', 'bell']) {
        await page.locator(`dwc-toolbar dwc-icon-button[name="${name}"]`).click();
        await sleep(500);
        states.push(await page.locator('dwc-toast').last().evaluate((toast) => (toast.text || toast.innerText).trim()));
      }
      for (const name of ['moon', 'sun']) {
        await page.locator(`dwc-toolbar dwc-icon-button[name="${name}"]`).click();
        await page.waitForFunction((icon) => !document.querySelector(`dwc-toolbar dwc-icon-button[name="${icon}"]`), name);
        states.push(await theme());
      }
      return states;
    }
  }
};

/**
 * Captures every route in every theme and runs the interactions.
 *
 * @param save stores a screenshot, called with its file name and content
 */
export async function captureApp(browser, { archetype, url, routes, save }) {
  const pages = {};
  for (const theme of THEMES) {
    for (const route of routes) {
      const file = `${route.slice(1).replaceAll('/', '-') || 'root'}-${theme}.png`;
      pages[`${route} ${theme}`] = await load(browser, url + route, theme, async (page, { tree, errors }) => {
        save(file, await page.screenshot({ animations: 'disabled', caret: 'hide' }));
        return { screenshot: file, title: await page.title(), errors, tree };
      });
    }
  }

  const interactions = {};
  for (const [name, run] of Object.entries(INTERACTIONS[archetype])) {
    // A step that can't be completed is a result to compare, the other language may complete it
    interactions[name] = await load(browser, `${url}/`, 'light', (page, { pending }) =>
      run(page, url, pending).then(
        (result) => ({ result }),
        (error) => ({ error: error.message.replace(/\x1b\[\d+m/g, '') })
      )
    );
  }

  return { pages, interactions };
}
