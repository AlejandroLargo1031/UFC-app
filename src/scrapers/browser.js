import puppeteer from 'puppeteer';

export function getLaunchOptions() {
  const options = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  };

  if (process.env.CHROME_PATH) {
    options.executablePath = process.env.CHROME_PATH;
  }

  return options;
}

export async function launchBrowser() {
  return puppeteer.launch(getLaunchOptions());
}

export async function setupPage(browser) {
  const page = await browser.newPage();
  await page.setUserAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  );
  return page;
}

export async function getTotalPages(page) {
  return page.evaluate(() => {
    const links = [
      ...document.querySelectorAll('.b-statistics__paginate a.b-statistics__paginate-link'),
    ];
    const pageNumbers = links
      .map((link) => link.textContent.trim())
      .filter((text) => /^\d+$/.test(text))
      .map((text) => parseInt(text, 10));

    return pageNumbers.length > 0 ? Math.max(...pageNumbers) : 1;
  });
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
