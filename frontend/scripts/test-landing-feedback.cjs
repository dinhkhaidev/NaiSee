const puppeteer = require("d:/Project/ChamPho/node_modules/puppeteer-core");
const fs = require("fs");

async function verifyLanding() {
  console.log("Starting Puppeteer-Core verification for Chạm Phố Landing Page...");
  
  // Find browser executable
  const possiblePaths = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];

  let executablePath = null;
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      executablePath = p;
      break;
    }
  }

  if (!executablePath) {
    console.error("No chrome/edge executable found!");
    process.exit(1);
  }
  console.log("Using browser at:", executablePath);

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();

  // Test across multiple viewports
  const viewports = [
    { name: "Desktop Ultra-Wide (Feedback)", width: 2133, height: 1012 },
    { name: "Desktop Standard", width: 1440, height: 900 },
    { name: "Tablet", width: 768, height: 1024 },
    { name: "Mobile iPhone 14 Pro", width: 390, height: 844 },
    { name: "Small Mobile", width: 360, height: 780 },
  ];

  for (const vp of viewports) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.goto("http://localhost:3000", { waitUntil: "networkidle2", timeout: 30000 });

    const checks = await page.evaluate((vpName, vpWidth) => {
      const results = {};

      // 1. Horizontal overflow check
      const docWidth = document.documentElement.scrollWidth;
      results.hasHorizontalOverflow = docWidth > vpWidth + 1;
      results.docWidth = docWidth;

      // 2. Navbar check: rounded pill
      const navContainer = document.querySelector("header .pointer-events-auto");
      results.navRounded = navContainer ? window.getComputedStyle(navContainer).borderRadius : null;

      // 3. SixLayerStickyStory: check track height on desktop
      const track = document.getElementById("pipeline");
      if (track) {
        const trackDiv = track.querySelector("[class*='min-h-']");
        results.pipelineClasses = trackDiv ? trackDiv.className : null;
      }

      // 4. IncidentExecutionTrace: check container height / padding
      const trace = document.querySelector(".cp-trace-row");
      results.hasTraceRow = !!trace;

      // 5. CommunityStoryCarousel: check horizontal reel
      const reel = document.querySelector("section[aria-label*='Những thay đổi'] .overflow-x-auto");
      results.hasCarouselReel = !!reel;

      // 6. LandingFooter watermark & icon check
      const watermark = document.querySelector("footer .select-none");
      results.watermarkText = watermark ? watermark.textContent.trim() : null;

      const footerIcon = document.querySelector("footer .w-12 svg");
      results.hasFooterIcon = !!footerIcon;

      // 7. Map markers check
      const markers = document.querySelectorAll(".cham-pho-marker, .cham-pho-cluster");
      results.mapMarkerCount = markers.length;

      return results;
    }, vp.name, vp.width);

    console.log(`\n=== Viewport [${vp.name}: ${vp.width}x${vp.height}] ===`);
    console.log(`- Horizontal overflow: ${checks.hasHorizontalOverflow ? "FAIL (Width: " + checks.docWidth + ")" : "PASS (No overflow)"}`);
    console.log(`- Navbar border-radius: ${checks.navRounded}`);
    console.log(`- Footer watermark text: "${checks.watermarkText}"`);
    console.log(`- Footer custom icon present: ${checks.hasFooterIcon}`);
    console.log(`- Carousel swipe reel present: ${checks.hasCarouselReel}`);
    console.log(`- Map markers rendered: ${checks.mapMarkerCount}`);
  }

  await browser.close();
  console.log("\nPuppeteer-Core QA verification completed successfully!");
}

verifyLanding().catch((err) => {
  console.error("Puppeteer verification failed:", err);
  process.exit(1);
});
