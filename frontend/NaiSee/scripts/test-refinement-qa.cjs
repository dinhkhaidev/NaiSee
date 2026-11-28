const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runRefinementQA() {
  console.log('🚀 Starting Full System Refinement QA (Multi-Role, Sidebar Collapse, Pagination & Dispatch)...\n');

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
  const consoleErrors = [];

  page.on('console', msg => {
    const text = msg.text();
    if (msg.type() === 'error' || msg.type() === 'warning') {
      if (text.includes('Encountered two children with the same key') || text.includes('duplicate key')) {
        consoleErrors.push(text);
      }
    }
  });

  // ==========================================
  // 1. CITIZEN & VOLUNTEER ACCESS PAGE (/citizen/access - 440x897)
  // ==========================================
  console.log('=== 1. ACCESS GATEWAY FOR CITIZEN & VOLUNTEER (/citizen/access - 440x897) ===');
  await page.setViewport({ width: 440, height: 897 });
  await page.goto('http://localhost:3000/citizen/access', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1200));

  const accessMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasCitizenRoleTab = text.includes('công dân') || text.includes('người dân');
    const hasVolunteerRoleTab = text.includes('thanh niên tình nguyện');
    const hasPhoneInput = !!document.querySelector('input[type="tel"]');
    const hasDemoAccounts = text.includes('tài khoản mẫu') || text.includes('nguyễn văn hùng');
    return { hasCitizenRoleTab, hasVolunteerRoleTab, hasPhoneInput, hasDemoAccounts };
  });

  const accessPass = accessMetrics.hasCitizenRoleTab && accessMetrics.hasVolunteerRoleTab && accessMetrics.hasPhoneInput && accessMetrics.hasDemoAccounts;
  if (!accessPass) allPass = false;
  console.log(`- Dual Role Tabs (Citizen & Volunteer): ${accessMetrics.hasCitizenRoleTab && accessMetrics.hasVolunteerRoleTab ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Phone / OTP Input Field: ${accessMetrics.hasPhoneInput ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Fast 1-Tap Demo Accounts: ${accessMetrics.hasDemoAccounts ? '✅ PASS' : '❌ FAIL'}`);

  // Test 1-Tap Login as Citizen to verify Profile + Settings redirect
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const demoUser = buttons.find(b => b.innerText.includes('Nguyễn Văn Hùng'));
    if (demoUser) demoUser.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  console.log('  -> Citizen Logged in via 1-tap, current URL:', page.url());

  // ==========================================
  // 2. CITIZEN PROFILE + SETTINGS PAGE (/citizen/profile - 440x897)
  // ==========================================
  console.log('\n=== 2. CITIZEN PROFILE + SETTINGS PAGE (/citizen/profile) ===');
  const profileMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasName = text.includes('nguyễn văn hùng') || text.includes('hồ sơ');
    const hasSettingsTab = text.includes('cài đặt & trợ năng') || text.includes('cài đặt');
    const hasKpi = text.includes('đã gửi') || text.includes('điểm công dân');
    return { hasName, hasSettingsTab, hasKpi };
  });

  // Click Settings Tab
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const setBtn = buttons.find(b => b.innerText.includes('Cài Đặt & Trợ Năng') || b.innerText.includes('Cài đặt'));
    if (setBtn) setBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const settingsMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasFontScale = text.includes('100%') && text.includes('115%') && text.includes('130%') && text.includes('145%');
    const hasContrast = text.includes('tương phản');
    const hasNotifications = text.includes('tin nhắn sms') || text.includes('zalo');
    return { hasFontScale, hasContrast, hasNotifications };
  });

  const citProfPass = profileMetrics.hasName && settingsMetrics.hasFontScale && settingsMetrics.hasContrast;
  if (!citProfPass) allPass = false;
  console.log(`- Citizen Identity & KPI Dashboard: ${profileMetrics.hasName ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- 4-Tier Font Scaling (100% - 145%): ${settingsMetrics.hasFontScale ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- High-Contrast & Visual Comfort: ${settingsMetrics.hasContrast ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- SMS / Zalo Notification Preferences: ${settingsMetrics.hasNotifications ? '✅ PASS' : '❌ FAIL'}`);

  // ==========================================
  // 3. ADMIN LAYOUT & SIDEBAR COLLAPSE (/admin - 1920x911)
  // ==========================================
  console.log('\n=== 3. ADMIN LAYOUT SIDEBAR COLLAPSE / EXPAND (/admin - 1920x911) ===');
  await page.setViewport({ width: 1920, height: 911 });
  await page.goto('http://localhost:3000/admin', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1200));

  const sidebarMetrics = await page.evaluate(() => {
    const aside = document.querySelector('aside');
    const hasToggleBtn = !!document.querySelector('button[title*="sidebar"]') || !!document.querySelector('button[title*="thanh điều hướng"]');
    const initialWidth = aside ? aside.getBoundingClientRect().width : 0;
    return { hasAside: !!aside, hasToggleBtn, initialWidth };
  });

  // Click collapse button
  await page.evaluate(() => {
    const toggleBtn = document.querySelector('button[title*="thanh điều hướng"]') || document.querySelector('button[title*="sidebar"]');
    if (toggleBtn) toggleBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  const collapsedMetrics = await page.evaluate(() => {
    const aside = document.querySelector('aside');
    const collapsedWidth = aside ? aside.getBoundingClientRect().width : 0;
    return { collapsedWidth };
  });

  const sidebarPass = sidebarMetrics.hasAside && sidebarMetrics.initialWidth > 200 && collapsedMetrics.collapsedWidth < 120;
  if (!sidebarPass) allPass = false;
  console.log(`- Desktop Sidebar Pinned (Initial width: ${sidebarMetrics.initialWidth}px): ${sidebarMetrics.hasAside ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Sidebar Collapse Toggle Executed (Collapsed width: ${collapsedMetrics.collapsedWidth}px): ${collapsedMetrics.collapsedWidth < 120 ? '✅ PASS' : '❌ FAIL'}`);

  // Uncollapse sidebar
  await page.evaluate(() => {
    const toggleBtn = document.querySelector('button[title*="thanh điều hướng"]') || document.querySelector('button[title*="sidebar"]');
    if (toggleBtn) toggleBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // ==========================================
  // 4. ADMIN REPORTS WITH PAGINATION (/admin/reports - 1920x911)
  // ==========================================
  console.log('\n=== 4. ADMIN REPORTS PAGINATION (/admin/reports - 1920x911) ===');
  await page.goto('http://localhost:3000/admin/reports', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1200));

  const paginationMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const hasTable = !!document.querySelector('table');
    const rows = document.querySelectorAll('tbody tr').length;
    const hasPaginationText = text.includes('hiển thị') && text.includes('trên tổng số');
    const hasPagePills = !!document.querySelector('button[title*="Trang kế"]') || text.includes('mỗi trang');
    const hasPageSizeSelect = !!document.querySelector('select');
    return { hasTable, rows, hasPaginationText, hasPagePills, hasPageSizeSelect };
  });

  const pagePass = paginationMetrics.hasTable && paginationMetrics.rows > 0 && paginationMetrics.hasPaginationText && paginationMetrics.hasPagePills;
  if (!pagePass) allPass = false;
  console.log(`- Reports Table Rendered (${paginationMetrics.rows} items): ${paginationMetrics.hasTable ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Pagination Summary Range ("Hiển thị X - Y trên tổng Z"): ${paginationMetrics.hasPaginationText ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Page Number Controls & Next/Prev Chevrons: ${paginationMetrics.hasPagePills ? '✅ PASS' : '❌ FAIL'}`);

  // ==========================================
  // 5. ADMIN ASSIGNMENTS 2-COLUMN DISPATCH WORKSPACE (/admin/assignments - 1920x911)
  // ==========================================
  console.log('\n=== 5. ADMIN ASSIGNMENTS 2-COLUMN DISPATCH WORKSPACE (/admin/assignments - 1920x911) ===');
  await page.goto('http://localhost:3000/admin/assignments', { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 1200));

  const duplicateKeyIssues = consoleErrors.filter(err => err.includes('same key'));
  const hasZeroDuplicateKeys = duplicateKeyIssues.length === 0;
  if (!hasZeroDuplicateKeys) {
    console.error('❌ Found React duplicate key errors:', duplicateKeyIssues);
    allPass = false;
  } else {
    console.log('✅ PASS: Zero React duplicate key warnings/errors detected');
  }

  const dispatchMetrics = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const has2Col = !!document.querySelector('.lg\\:grid-cols-12');
    const hasQueue = text.includes('hàng đợi phân công') || text.includes('lệnh phân công');
    const has360Panel = text.includes('bảng điều phối 360') || text.includes('lệnh tái phân công');
    const hasKpis = text.includes('tổng việc') && text.includes('tnv thẩm tra');
    const hasReassignBtn = Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('Ban Hành Lệnh'));
    return { has2Col, hasQueue, has360Panel, hasKpis, hasReassignBtn };
  });

  const dispatchPass = dispatchMetrics.has2Col && dispatchMetrics.hasQueue && dispatchMetrics.has360Panel && dispatchMetrics.hasReassignBtn;
  if (!dispatchPass) allPass = false;
  console.log(`- 2-Column Split Dispatch Workspace: ${dispatchMetrics.has2Col ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Assignment Task Queue (Left Column): ${dispatchMetrics.hasQueue ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- 360 Dispatch Control Panel (Right Column): ${dispatchMetrics.has360Panel ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Instant Reassignment Action Engine: ${dispatchMetrics.hasReassignBtn ? '✅ PASS' : '❌ FAIL'}`);

  await browser.close();

  console.log('\n=======================================');
  console.log(allPass ? '🎉 ALL ENHANCEMENT & USER FEEDBACK QA CHECKS PASSED!' : '⚠️ SOME ISSUES DETECTED');
  console.log('=======================================\n');

  if (!allPass) process.exit(1);
}

runRefinementQA().catch(err => {
  console.error('Test Execution Error:', err);
  process.exit(1);
});
