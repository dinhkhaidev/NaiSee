const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const VIEWPORTS = [
  { name: 'Ultra-wide Desktop (2133x1012)', width: 2133, height: 1012 },
  { name: 'Desktop Standard (1440x900)', width: 1440, height: 900 },
  { name: 'Tablet (768x1024)', width: 768, height: 1024 },
  { name: 'Mobile iPhone 14 Pro (390x844)', width: 390, height: 844 },
  { name: 'Small Mobile (360x780)', width: 360, height: 780 }
];

async function runQA() {
  console.log('🚀 Starting Comprehensive Multi-Role & Multi-Viewport QA for NaiSee...\n');

  if (!fs.existsSync(CHROME_PATH)) {
    console.error('Chrome binary not found at:', CHROME_PATH);
    process.exit(1);
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  let allPass = true;

  // 1. Test Landing Page across all 5 viewports
  console.log('=== 1. LANDING PAGE TEST (5 VIEWPORTS) ===');
  for (const vp of VIEWPORTS) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 25000 });
    await new Promise(r => setTimeout(r, 1500));

    const metrics = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const navPill = document.querySelector('header .rounded-full');
      const footerWatermark = document.body.innerText.includes('NaiSee') || document.body.innerText.includes('NAISEE');
      const leafletMarkers = document.querySelectorAll('.leaflet-marker-icon').length;
      return {
        hasOverflow: scrollWidth > innerWidth + 1,
        scrollWidth,
        innerWidth,
        hasPillNav: !!navPill,
        hasWatermark: footerWatermark,
        leafletMarkers
      };
    });

    const pass = !metrics.hasOverflow && metrics.hasPillNav && metrics.hasWatermark && metrics.leafletMarkers > 0;
    if (!pass) allPass = false;

    console.log(`[${vp.name}] ${pass ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`  - Horizontal Overflow: ${metrics.hasOverflow ? `YES (${metrics.scrollWidth} > ${metrics.innerWidth})` : 'NONE (Clean)'}`);
    console.log(`  - Rounded Pill Navbar: ${metrics.hasPillNav ? 'YES' : 'NO'}`);
    console.log(`  - Footer Watermark: ${metrics.hasWatermark ? 'YES ("NaiSee")' : 'NO'}`);
    console.log(`  - Map Markers rendered: ${metrics.leafletMarkers}`);
  }

  // 2. Test Auth Gateway (/auth)
  console.log('\n=== 2. AUTH GATEWAY (/auth) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000/auth', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1000));
  const authMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasBrand = text.includes('naisee · phường trấn biên') || text.includes('naisee');
    const hasLoginTab = text.includes('đăng nhập');
    const hasRegisterTab = text.includes('đăng ký');
    const hasRoleTab = text.includes('cổng vai trò');
    return { hasBrand, hasLoginTab, hasRegisterTab, hasRoleTab };
  });
  const authPass = authMetrics.hasBrand && authMetrics.hasLoginTab && authMetrics.hasRegisterTab && authMetrics.hasRoleTab;
  if (!authPass) allPass = false;
  console.log(`- Unified Auth Header: ${authMetrics.hasBrand ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Auth 4 Interactive Tabs: ${authPass ? '✅ PASS' : '❌ FAIL'}`);

  // 3. Test Citizen Portal (/citizen)
  console.log('\n=== 3. CITIZEN PORTAL (/citizen) ===');
  await page.setViewport({ width: 390, height: 844 }); // Mobile first
  await page.goto('http://localhost:3000/citizen', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1000));
  const citizenMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasKpi = text.includes('tổng phản ánh') && text.includes('cần đánh giá');
    const hasQuickAction = text.includes('gửi phản ánh');
    const hasUser = text.includes('nguyễn văn hùng');
    return { hasKpi, hasQuickAction, hasUser };
  });
  const citPass = citizenMetrics.hasKpi && citizenMetrics.hasQuickAction && citizenMetrics.hasUser;
  if (!citPass) allPass = false;
  console.log(`- Citizen Mobile-First Persona: ${citizenMetrics.hasUser ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Citizen 5-Metric Telemetry HUD: ${citizenMetrics.hasKpi ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Citizen Quick Action CTA: ${citizenMetrics.hasQuickAction ? '✅ PASS' : '❌ FAIL'}`);

  // 4. Test Volunteer Workspace (/volunteer)
  console.log('\n=== 4. VOLUNTEER WORKSPACE (/volunteer) ===');
  await page.setViewport({ width: 390, height: 844 }); // Mobile first
  await page.goto('http://localhost:3000/volunteer/login', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 800));

  // Click fast demo login button
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const demoBtn = buttons.find(b => b.innerText.includes('Đoàn viên Lê Mai Phương'));
    if (demoBtn) demoBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const volMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasVolunteerHud = text.includes('thanh niên tình nguyện') || text.includes('nhiệm vụ');
    const hasDistances = /\d+m/.test(text);
    const hasPersona = text.includes('lê mai phương');
    return { hasVolunteerHud, hasDistances, hasPersona };
  });
  const volPass = volMetrics.hasVolunteerHud && volMetrics.hasDistances && volMetrics.hasPersona;
  if (!volPass) allPass = false;
  console.log(`- Volunteer Operations HUD: ${volMetrics.hasVolunteerHud ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Dynamic Distance Telemetry (meters): ${volMetrics.hasDistances ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Authenticated Volunteer Persona: ${volMetrics.hasPersona ? '✅ PASS' : '❌ FAIL'}`);

  // 5. Test Admin Civic CRM (/admin)
  console.log('\n=== 5. ADMIN CIVIC CRM (/admin) ===');
  await page.setViewport({ width: 1440, height: 900 }); // Desktop first
  await page.goto('http://localhost:3000/admin/login', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 800));

  // Click fast demo login button as Officer
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const officerBtn = buttons.find(b => b.innerText.includes('Vũ Hải Đăng'));
    if (officerBtn) officerBtn.click();
  });
  await new Promise(r => setTimeout(r, 2000));
  console.log('  -> Admin Page URL:', page.url());

  const adminMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasCommandCenter = text.includes('trung tâm chỉ huy đô thị');
    const hasDispatchQueue = text.includes('sự cố bức xúc') || text.includes('hộp thư sự cố');
    const hasWard = text.includes('phường trấn biên');
    return { hasCommandCenter, hasDispatchQueue, hasWard };
  });
  const admPass = adminMetrics.hasCommandCenter && adminMetrics.hasDispatchQueue && adminMetrics.hasWard;
  if (!admPass) allPass = false;
  console.log(`- Caelo Operational Command Bar: ${adminMetrics.hasWard ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Executive Dispatch Split: ${admPass ? '✅ PASS' : '❌ FAIL'}`);

  // 6. Test Admin Reports Inbox (/admin/reports)
  console.log('\n=== 6. ADMIN INCIDENT INBOX (/admin/reports) ===');
  await page.goto('http://localhost:3000/admin/reports', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1000));
  const inboxMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasInbox = text.includes('hộp thư sự cố đô thị');
    const rows = document.querySelectorAll('tbody tr').length;
    return { hasInbox, rows };
  });
  const inboxPass = inboxMetrics.hasInbox && inboxMetrics.rows > 0;
  if (!inboxPass) allPass = false;
  console.log(`- Inbox Table Rendered: ${inboxPass ? `✅ PASS (${inboxMetrics.rows} rows)` : '❌ FAIL'}`);

  await browser.close();

  console.log('\n=======================================');
  console.log(allPass ? '🎉 ALL QUALITY GATES PASSED PERFECTLY!' : '⚠️ SOME CHECKS NEED ATTENTION');
  console.log('=======================================\n');
}

runQA().catch((err) => {
  console.error('QA Script Error:', err);
  process.exit(1);
});
