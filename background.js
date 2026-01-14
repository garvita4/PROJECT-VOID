const API_KEY = "AIzaSyC3Ka6d1w-_dOqFX3Q_0Fje3XzT89VIWs8";
let availableModel = null;
const cache = {};

// Get available Gemini model
async function getAvailableModel() {
  if (availableModel) return availableModel;
  
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
    );
    const data = await response.json();
    
    if (data.models && data.models.length > 0) {
      const model = data.models.find(m => 
        m.supportedGenerationMethods?.includes('generateContent') &&
        m.name.includes('gemini')
      );
      if (model) {
        availableModel = model.name.split('/')[1];
        return availableModel;
      }
    }
  } catch (err) {
    console.error("Error fetching models:", err);
  }
  return null;
}

// Enhanced URL risk check
function quickUrlCheck(url) {
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.toLowerCase();
    
    // Known safe domains (whitelist)
    const safeDomains = [
      'google.com', 'youtube.com', 'facebook.com', 'twitter.com', 'x.com',
      'instagram.com', 'linkedin.com', 'github.com', 'stackoverflow.com',
      'wikipedia.org', 'amazon.com', 'ebay.com', 'apple.com', 'microsoft.com',
      'reddit.com', 'medium.com', 'netflix.com', 'spotify.com', 'zoom.us',
      'gmail.com', 'outlook.com', 'yahoo.com', 'dropbox.com', 'paypal.com'
    ];
    
    // Check if it's a known safe domain
    if (safeDomains.some(safe => domain.endsWith(safe))) {
      return { risk: 'LOW', score: 95, shouldBlock: false };
    }
    
    // Critical risk patterns (immediate block)
    const criticalPatterns = [
      /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, // IP address
      /casino|betting|gambl|lottery|prize|winner|claim.*prize/i,
      /(paypal|amazon|google|apple|microsoft|bank).*login/i, // Phishing
      /free.*money|easy.*cash|work.*home.*\$\$/i,
      /verify.*account|update.*payment|confirm.*identity/i,
    ];
    
    // High risk patterns
    const highRiskPatterns = [
      /-{3,}/, // Multiple hyphens
      /\w{25,}/, // Very long domain
      /[0-9]{4,}/, // Many numbers in domain
    ];
    
    // Suspicious TLDs
    const suspiciousTLDs = [
      '.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.club', 
      '.work', '.date', '.racing', '.download', '.stream', '.science'
    ];
    
    // Check critical patterns
    for (const pattern of criticalPatterns) {
      if (pattern.test(domain) || pattern.test(url)) {
        return { 
          risk: 'CRITICAL', 
          score: 5, 
          shouldBlock: true,
          reason: 'Gambling/scam/phishing indicators detected'
        };
      }
    }
    
    // Check suspicious TLD
    if (suspiciousTLDs.some(tld => domain.endsWith(tld))) {
      return { 
        risk: 'HIGH', 
        score: 25, 
        shouldBlock: true,
        reason: 'Suspicious domain extension commonly used for scams'
      };
    }
    
    // Check high risk patterns
    let riskCount = 0;
    for (const pattern of highRiskPatterns) {
      if (pattern.test(domain)) riskCount++;
    }
    
    if (riskCount >= 2) {
      return { 
        risk: 'HIGH', 
        score: 30, 
        shouldBlock: true,
        reason: 'Multiple suspicious URL patterns detected'
      };
    } else if (riskCount >= 1) {
      return { risk: 'MEDIUM', score: 60, shouldBlock: false };
    }
    
    // Unknown domain (medium risk by default)
    return { risk: 'MEDIUM', score: 70, shouldBlock: false };
    
  } catch (err) {
    return { risk: 'MEDIUM', score: 50, shouldBlock: false };
  }
}

// Listen for navigation events - BLOCK HIGH RISK SITES
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return; // Only main frame
  
  const url = details.url;
  
  // Skip chrome:// and extension pages
  if (url.startsWith('chrome://') || url.startsWith('chrome-extension://')) {
    return;
  }
  
  // Check if user already bypassed this URL
  const bypassKey = `bypass_${url}`;
  const result = await chrome.storage.local.get(bypassKey);
  
  if (result[bypassKey]) {
    // Check if bypass is still valid (30 minutes)
    if (Date.now() - result[bypassKey] < 1800000) {
      console.log("User bypassed warning for:", url);
      return;
    } else {
      // Clear expired bypass
      chrome.storage.local.remove(bypassKey);
    }
  }
  
  // Quick check
  const quickCheck = quickUrlCheck(url);
  
  // Cache result
  cache[url] = {
    quickCheck,
    timestamp: Date.now()
  };
  
  // Block if HIGH or CRITICAL risk
  if (quickCheck.shouldBlock) {
    console.log("BLOCKING:", url, quickCheck);
    
    // Redirect to warning page
    const reasons = encodeURIComponent(quickCheck.reason || 'Suspicious patterns detected');
    const warningUrl = chrome.runtime.getURL(
      `warning.html?url=${encodeURIComponent(url)}&risk=${quickCheck.risk}&reasons=${reasons}`
    );
    
    chrome.tabs.update(details.tabId, { url: warningUrl });
  }
  
  // Update badge
  if (quickCheck.risk === 'CRITICAL') {
    chrome.action.setBadgeText({ text: '!', tabId: details.tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#991b1b', tabId: details.tabId });
  } else if (quickCheck.risk === 'HIGH') {
    chrome.action.setBadgeText({ text: '!', tabId: details.tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#ef4444', tabId: details.tabId });
  } else if (quickCheck.risk === 'MEDIUM') {
    chrome.action.setBadgeText({ text: '?', tabId: details.tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#f59e0b', tabId: details.tabId });
  } else {
    chrome.action.setBadgeText({ text: '', tabId: details.tabId });
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getQuickCheck') {
    const result = cache[request.url] || null;
    sendResponse(result);
  }
});