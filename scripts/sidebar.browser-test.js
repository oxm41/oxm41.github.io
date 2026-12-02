async page => {
  const origin = new URL(page.url()).origin;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const menuOpen = () => page.locator('#open-menu').getAttribute('aria-expanded');
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(origin);
  await page.evaluate(() => localStorage.removeItem('oxm41-sidebar-collapsed'));
  await page.reload();
  await page.locator('#filter-topic option').nth(1).waitFor({ state: 'attached' });
  check(await page.locator('#open-menu').isVisible(), 'desktop toggle missing');
  check(await menuOpen() === 'true', 'desktop sidebar should start open');
  await page.locator('#open-menu').click();
  check(await menuOpen() === 'false', 'desktop sidebar did not close');
  check(await page.locator('#sidebar').evaluate(node => node.inert), 'hidden sidebar can receive focus');
  check(await page.locator('.workspace').evaluate(node => getComputedStyle(node).marginLeft) === '0px', 'collapsed sidebar still takes space');
  await page.reload();
  check(await menuOpen() === 'false', 'desktop preference was lost on reload');
  await page.locator('#open-menu').click();
  check(await menuOpen() === 'true', 'desktop sidebar did not reopen');

  for (const width of [1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin);
    await page.locator('#filter-topic option').nth(1).waitFor({ state: 'attached' });
    check(await menuOpen() === 'false', 'sidebar should start closed at ' + width);
    check(await noOverflow(), 'horizontal overflow at ' + width);
    await page.locator('#open-menu').click();
    check(await menuOpen() === 'true', 'sidebar did not open at ' + width);
    check(await page.locator('.workspace').evaluate(node => node.inert), 'background is interactive at ' + width);
    check(await page.locator('#sidebar-scrim').isVisible(), 'backdrop missing at ' + width);
    check(await page.evaluate(() => document.activeElement.id) === 'close-menu', 'focus was not moved into sidebar');
    await page.keyboard.press('Escape');
    check(await menuOpen() === 'false', 'escape did not close menu at ' + width);
    check(await page.evaluate(() => document.activeElement.id) === 'open-menu', 'focus did not return to toggle');
    await page.locator('#open-menu').click();
    await page.locator('#close-menu').click();
    check(await menuOpen() === 'false', 'close button failed at ' + width);
    await page.locator('#open-menu').click();
    await page.locator('#sidebar-scrim').click({ position: { x: width - 5, y: 700 } });
    check(await menuOpen() === 'false', 'backdrop click failed at ' + width);
  }

  await page.setViewportSize({ width: 820, height: 900 });
  await page.locator('#open-menu').click();
  await page.locator('.sidebar-bottom a').focus();
  await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.activeElement.classList.contains('brand')), 'focus escaped sidebar');
  await page.keyboard.press('Shift+Tab');
  check(await page.evaluate(() => document.activeElement.closest('.sidebar-bottom') !== null), 'reverse focus escaped sidebar');
  await page.setViewportSize({ width: 1440, height: 900 });
  check(!await page.locator('.workspace').evaluate(node => node.inert), 'resize left desktop inert');
  check(!await page.locator('#sidebar-scrim').isVisible(), 'resize left backdrop visible');
  check(await menuOpen() === 'true', 'desktop preference not restored');
  await page.setViewportSize({ width: 768, height: 900 });
  check(await menuOpen() === 'false', 'shrinking window did not close sidebar');

  await page.locator('#open-menu').click();
  await page.locator('.nav-item[data-category=kernel]').click();
  await page.waitForURL('**/?category=kernel');
  check(await menuOpen() === 'false', 'navigation left overlay open');
  await page.locator('#library-search').fill('mitigations');
  await page.locator('.note-main').first().click();
  check(await page.locator('.mobile-toc summary').isVisible(), 'tablet article contents missing');
  await page.locator('#open-menu').click();
  await page.keyboard.press('Control+k');
  check(await menuOpen() === 'false', 'search shortcut left menu open');
  check(await page.locator('#search-dialog').evaluate(node => node.open), 'search shortcut failed');
  await page.keyboard.press('Escape');
  check(await noOverflow(), 'article overflow on tablet');
  check(errors.length === 0, errors.join('; '));
  console.log('sidebar passed desktop, 1024/820/768 tablet, 390/320 phone, resize, storage, focus, navigation, and search checks');
}
