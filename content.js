// Extract safe, public page information INCLUDING text from images
async function extractPageData() {
  const data = {
    url: window.location.href,
    title: document.title,
    isHttps: window.location.protocol === 'https:',
    hasForms: document.forms.length > 0,
    formFields: [],
    externalLinks: 0,
    hasPaymentKeywords: false,
    textSample: '',
    imageCount: 0,
    suspiciousImages: [],
    hasQRCodes: false
  };

  // Extract form field types (NOT values)
  Array.from(document.forms).forEach(form => {
    Array.from(form.elements).forEach(element => {
      if (element.type) {
        data.formFields.push(element.type);
      }
    });
  });

  // Count external links
  Array.from(document.links).forEach(link => {
    try {
      if (new URL(link.href).hostname !== window.location.hostname) {
        data.externalLinks++;
      }
    } catch (e) {}
  });

  // Check for payment keywords
  const paymentKeywords = ['payment', 'credit card', 'billing', 'checkout', 'pay now', 'purchase', 'wallet', 'bitcoin', 'crypto'];
  const pageText = document.body.innerText.toLowerCase();
  data.hasPaymentKeywords = paymentKeywords.some(keyword => pageText.includes(keyword));

  // Get text sample (first 500 chars of visible text)
  data.textSample = document.body.innerText.substring(0, 500).replace(/\s+/g, ' ').trim();

  // Analyze images for suspicious patterns
  const images = document.querySelectorAll('img');
  data.imageCount = images.length;

  const suspiciousImagePatterns = [
    /verify|account|login|sign.*in|update/i,
    /click.*here|download|free|prize|winner/i,
    /paypal|amazon|apple|google|microsoft|bank/i,
    /urgent|expire|suspend|limited.*time/i,
    /qr.*code|scan.*code/i
  ];

  images.forEach((img, index) => {
    // Check image alt text, title, and nearby text
    const altText = (img.alt || '').toLowerCase();
    const titleText = (img.title || '').toLowerCase();
    const srcText = (img.src || '').toLowerCase();
    
    // Get text near the image (within 50 chars before/after)
    const nearbyText = getNearbyText(img, 50).toLowerCase();
    
    const combinedText = `${altText} ${titleText} ${srcText} ${nearbyText}`;
    
    // Check for suspicious patterns
    const isSuspicious = suspiciousImagePatterns.some(pattern => 
      pattern.test(combinedText)
    );
    
    if (isSuspicious) {
      data.suspiciousImages.push({
        index: index,
        alt: img.alt || 'No alt text',
        src: img.src.substring(0, 100), // Truncate long URLs
        nearbyText: nearbyText.substring(0, 100),
        reason: 'Contains suspicious keywords in/around image'
      });
    }

    // Check for QR codes (common in crypto scams)
    if (/qr|scan|code/i.test(combinedText) || img.src.includes('qr')) {
      data.hasQRCodes = true;
    }

    // Check for clickable images that might be fake buttons
    if (img.onclick || img.parentElement?.tagName === 'A') {
      const linkUrl = img.parentElement?.tagName === 'A' ? 
        img.parentElement.href : '';
      
      if (linkUrl && suspiciousImagePatterns.some(p => p.test(linkUrl))) {
        data.suspiciousImages.push({
          index: index,
          alt: img.alt || 'No alt text',
          reason: 'Clickable image with suspicious link',
          link: linkUrl.substring(0, 100)
        });
      }
    }
  });

  return data;
}

// Helper function to get text near an element
function getNearbyText(element, charLimit) {
  try {
    // Get parent element's text
    const parent = element.parentElement;
    if (!parent) return '';
    
    const parentText = parent.innerText || parent.textContent || '';
    
    // Get text within character limit
    return parentText.substring(0, charLimit * 2).trim();
  } catch (e) {
    return '';
  }
}

// Check if banner should be shown for this URL
async function checkAndShowBanner() {
  const currentUrl = window.location.href;
  const bannerKey = `show_banner_${currentUrl}`;
  
  try {
    const result = await chrome.storage.local.get(bannerKey);
    
    if (result[bannerKey]) {
      console.log('Showing warning banner for:', currentUrl);
      injectWarningBanner();
      
      // Clear the flag so banner doesn't show again after reload
      chrome.storage.local.remove(bannerKey);
    }
  } catch (err) {
    console.error('Error checking banner flag:', err);
  }
}

// Inject warning banner at top of page
function injectWarningBanner() {
  // Don't inject if banner already exists
  if (document.getElementById('projectVoidBanner')) {
    return;
  }

  // Create banner container
  const bannerContainer = document.createElement('div');
  bannerContainer.innerHTML = `
    <div id="projectVoidBanner" style="
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
      color: white;
      padding: 12px 20px;
      z-index: 999999;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: space-between;
      animation: slideDown 0.4s ease-out;
    ">
      <style>
        @keyframes slideDown {
          from { transform: translateY(-100%); }
          to { transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes slideUp {
          from { transform: translateY(0); }
          to { transform: translateY(-100%); }
        }
      </style>
      
      <div style="display: flex; align-items: center; gap: 16px; flex: 1;">
        <div style="font-size: 24px; animation: pulse 2s infinite;">⚠️</div>
        <div style="flex: 1;">
          <div style="font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">
            Warning: High-Risk Website
          </div>
          <div style="font-size: 12px; opacity: 0.9;">
            You chose to continue at your own risk. Click "Deep Analysis" for full security scan.
          </div>
        </div>
      </div>
      
      <div style="display: flex; gap: 8px; align-items: center;">
        <button id="analyzeBannerBtn" style="
          padding: 8px 16px;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          background: white;
          color: #dc2626;
        ">Deep Analysis</button>
        
        <button id="dismissBannerBtn" style="
          padding: 8px 16px;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          background: rgba(255, 255, 255, 0.2);
          color: white;
          border: 1px solid rgba(255, 255, 255, 0.4);
        ">✕</button>
      </div>
    </div>
  `;

  // Insert banner at the very top of the page
  document.body.insertBefore(bannerContainer, document.body.firstChild);
  
  // Push body content down
  document.body.style.marginTop = '60px';

  // Add event listeners
  const analyzeBtn = document.getElementById('analyzeBannerBtn');
  const dismissBtn = document.getElementById('dismissBannerBtn');

  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'openPopupForAnalysis' });
    });

    analyzeBtn.addEventListener('mouseenter', () => {
      analyzeBtn.style.transform = 'translateY(-2px)';
      analyzeBtn.style.boxShadow = '0 4px 12px rgba(255, 255, 255, 0.3)';
    });
    analyzeBtn.addEventListener('mouseleave', () => {
      analyzeBtn.style.transform = 'translateY(0)';
      analyzeBtn.style.boxShadow = 'none';
    });
  }

  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      const banner = document.getElementById('projectVoidBanner');
      if (banner) {
        banner.style.animation = 'slideUp 0.3s ease-out';
        setTimeout(() => {
          banner.remove();
          document.body.style.marginTop = '0';
        }, 300);
      }
    });

    dismissBtn.addEventListener('mouseenter', () => {
      dismissBtn.style.background = 'rgba(255, 255, 255, 0.3)';
    });
    dismissBtn.addEventListener('mouseleave', () => {
      dismissBtn.style.background = 'rgba(255, 255, 255, 0.2)';
    });
  }
}

// Send data to background script when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', async () => {
    const pageData = await extractPageData();
    chrome.runtime.sendMessage({ action: 'pageData', data: pageData });
    
    checkAndShowBanner();
  });
} else {
  (async () => {
    const pageData = await extractPageData();
    chrome.runtime.sendMessage({ action: 'pageData', data: pageData });
    
    checkAndShowBanner();
  })();
}

// Listen for analysis requests from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractPageData') {
    extractPageData().then(pageData => {
      sendResponse(pageData);
    });
    return true; // Keep channel open for async response
  }
});