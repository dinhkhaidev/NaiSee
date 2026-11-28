const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME_PATH =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FRONTEND_URL = process.env.CHAM_PHO_URL || 'http://localhost:3002';

const VIEWPORTS = [
  { name: 'Ultra-wide Desktop (2133x1012)', width: 2133, height: 1012 },
  { name: 'Desktop Standard (1440x900)', width: 1440, height: 900 },
  { name: 'Tablet (768x1024)', width: 768, height: 1024 },
  { name: 'Mobile iPhone 14 Pro (390x844)', width: 390, height: 844 },
  { name: 'Small Mobile (360x780)', width: 360, height: 780 },
];

async function loginWithOtp(page, phone, expectedPrefix) {
  await page.goto(`${FRONTEND_URL}/auth`, { waitUntil: 'networkidle2', timeout: 25000 });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto(`${FRONTEND_URL}/auth`, { waitUntil: 'networkidle2', timeout: 25000 });

  await page.waitForSelector('input[type="tel"]', { timeout: 10000 });
  await page.click('input[type="tel"]', { clickCount: 3 });
  await page.type('input[type="tel"]', phone);
  await page.click('form button[type="submit"]');

  await page.waitForFunction(
    () => {
      const box = document.querySelector('[role="status"]');
      return box && /\b\d{6}\b/.test(box.innerText);
    },
    { timeout: 10000 },
  );

  const issuedOtp = await page.evaluate(() => {
    const box = document.querySelector('[role="status"]');
    const match = box ? box.innerText.match(/\b(\d{6})\b/) : null;
    return match ? match[1] : null;
  });

  if (!issuedOtp) {
    throw new Error(`Không đọc được mã OTP giả lập cho SĐT ${phone}`);
  }

  await page.waitForSelector('input[inputmode="numeric"]', { timeout: 10000 });
  await page.type('input[inputmode="numeric"]', issuedOtp);
  await page.click('form button[type="submit"]');

  await page.waitForFunction(
    (prefix) => !window.location.pathname.startsWith('/auth') && (!prefix || window.location.pathname.startsWith(prefix)),
    { timeout: 15000 },
    expectedPrefix || '',
  );
  await new Promise((r) => setTimeout(r, 1200));
}

async function runQA() {
  console.log(`Starting Multi-Role & Multi-Viewport QA for NaiSee (${FRONTEND_URL})...\n`);

  if (!fs.existsSync(CHROME_PATH)) {
    console.error('Chrome binary not found at:', CHROME_PATH);
    process.exit(1);
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  let allPass = true;

  // 1. Landing Page across 5 viewports
  console.log('=== 1. PUBLIC PORTAL TEST (5 VIEWPORTS) ===');
  for (const vp of VIEWPORTS) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.goto(`${FRONTEND_URL}/`, { waitUntil: 'networkidle2', timeout: 25000 });
    await new Promise((r) => setTimeout(r, 1000));

    const metrics = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const text = document.body.innerText.toLowerCase();
      return {
        hasOverflow: scrollWidth > innerWidth + 1,
        scrollWidth,
        innerWidth,
        hasBrand: text.includes('naisee'),
        hasRecent: text.includes('phản ánh gần đây'),
        hasSummary: text.includes('naisee trong những con số'),
      };
    });

    const pass = !metrics.hasOverflow && metrics.hasBrand && metrics.hasRecent && metrics.hasSummary;
    if (!pass) allPass = false;

    console.log(`[${vp.name}] ${pass ? 'PASS' : 'FAIL'}`);
    console.log(
      `  - Overflow: ${metrics.hasOverflow ? `YES (${metrics.scrollWidth} > ${metrics.innerWidth})` : 'NONE'}`,
    );
  }

  // 2. Auth Gateway (/auth)
  console.log('\n=== 2. AUTH GATEWAY (/auth) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${FRONTEND_URL}/auth`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 800));
  const authMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasBrand: text.includes('naisee'),
      hasLoginTab: text.includes('đăng nhập otp'),
      hasRegisterTab: text.includes('đăng ký sđt'),
      hasPortals:
        text.includes('cổng người dân') &&
        text.includes('cổng tình nguyện viên') &&
        text.includes('cổng cán bộ'),
    };
  });
  const authPass =
    authMetrics.hasBrand &&
    authMetrics.hasLoginTab &&
    authMetrics.hasRegisterTab &&
    authMetrics.hasPortals;
  if (!authPass) allPass = false;
  console.log(`- Auth Gateway: ${authPass ? 'PASS' : 'FAIL'}`);

  // 3. Citizen Portal & Subroutes (/citizen, /my-reports, /report/new, /report/voice, /citizen/notifications, /tra-cuu)
  console.log('\n=== 3. CITIZEN PORTAL & FLOWS ===');
  await page.setViewport({ width: 390, height: 844 });
  await loginWithOtp(page, '0901000001', '/');
  await page.goto(`${FRONTEND_URL}/citizen`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1000));
  const citizenMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasHeader: text.includes('cổng người dân'),
      hasKpi:
        text.includes('tổng phản ánh') &&
        text.includes('chờ kiểm tra') &&
        text.includes('đang xử lý') &&
        text.includes('đã hoàn thành'),
      hasQuickAction: text.includes('gửi phản ánh'),
    };
  });
  const citPass =
    citizenMetrics.hasHeader && citizenMetrics.hasKpi && citizenMetrics.hasQuickAction;
  if (!citPass) allPass = false;
  console.log(`- Citizen Portal (/citizen): ${citPass ? 'PASS' : 'FAIL'}`);

  for (const route of ['/my-reports', '/citizen/notifications', '/report/new', '/report/voice', '/tra-cuu']) {
    await page.goto(`${FRONTEND_URL}${route}`, { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 800));
    const ok = await page.evaluate(() => document.body.innerText.trim().length > 40);
    if (!ok) allPass = false;
    console.log(`- Citizen Route (${route}): ${ok ? 'PASS' : 'FAIL'}`);
  }

  // 4. Volunteer Workspace (/volunteer)
  console.log('\n=== 4. VOLUNTEER WORKSPACE (/volunteer) ===');
  await page.setViewport({ width: 390, height: 844 });
  await loginWithOtp(page, '0901000003', '/volunteer');
  const volMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasVolunteerHud: text.includes('nhiệm vụ') || text.includes('xác minh'),
    };
  });
  const volPass = volMetrics.hasVolunteerHud;
  if (!volPass) allPass = false;
  console.log(`- Volunteer Workspace: ${volPass ? 'PASS' : 'FAIL'}`);

  // 5. Admin Civic CRM (/admin, /admin/reports, /admin/volunteers)
  console.log('\n=== 5. ADMIN CIVIC CRM (/admin) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await loginWithOtp(page, '0901000002', '/admin');
  const adminMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasCommandCenter: text.includes('tổng quan công việc'),
      hasDongNai: text.includes('đồng nai'),
    };
  });
  const admPass = adminMetrics.hasCommandCenter && adminMetrics.hasDongNai;
  if (!admPass) allPass = false;
  console.log(`- Admin Overview (/admin): ${admPass ? 'PASS' : 'FAIL'}`);

  await page.goto(`${FRONTEND_URL}/admin/reports`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1500));
  const inboxMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasHeading: text.includes('trung tâm xử lý hồ sơ'),
      items: document.querySelectorAll('a[href^="/admin/reports/"]').length,
    };
  });
  const inboxPass = inboxMetrics.hasHeading && inboxMetrics.items > 0;
  if (!inboxPass) allPass = false;
  console.log(
    `- Admin Reports (/admin/reports): ${inboxPass ? `PASS (${inboxMetrics.items} issue links)` : 'FAIL'}`,
  );

  await page.goto(`${FRONTEND_URL}/admin/map`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1500));
  const mapMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasHeading: text.includes('bản đồ hiện trường'),
      hasStatusKpi:
        text.includes('chờ xử lý') &&
        text.includes('đang xử lý') &&
        text.includes('đã xử lý') &&
        text.includes('từ chối'),
      hasWardList: text.includes('phường, xã'),
    };
  });
  const mapPass = mapMetrics.hasHeading && mapMetrics.hasStatusKpi && mapMetrics.hasWardList;
  if (!mapPass) allPass = false;
  console.log(`- Admin Map (/admin/map): ${mapPass ? 'PASS' : 'FAIL'}`);

  await page.goto(`${FRONTEND_URL}/admin/volunteers`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1200));
  const adminVolMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    return {
      hasVolunteerTitle: text.includes('tình nguyện viên'),
    };
  });
  const adminVolPass = adminVolMetrics.hasVolunteerTitle;
  if (!adminVolPass) allPass = false;
  console.log(`- Admin Volunteers (/admin/volunteers): ${adminVolPass ? 'PASS' : 'FAIL'}`);

  if (pageErrors.length > 0) {
    allPass = false;
    console.error('\nRuntime pageerror detected:');
    for (const err of pageErrors) console.error('  -', err);
  }

  await browser.close();
  console.log('\n=======================================');
  console.log(allPass ? 'ALL QUALITY GATES PASSED!' : 'SOME CHECKS FAILED');
  console.log('=======================================\n');
  if (!allPass) process.exit(1);
}

runQA().catch((err) => {
  console.error('QA Script Error:', err);
  process.exit(1);
});
