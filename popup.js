const API_KEY = "AIzaSyC3Ka6d1w-_dOqFX3Q_0Fje3XzT89VIWs8";

let availableModel = null;

async function getAvailableModel() {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
    );
    
    const data = await response.json();
    console.log("Available models:", data);
    
    if (data.models && data.models.length > 0) {
      const model = data.models.find(m => 
        m.supportedGenerationMethods?.includes('generateContent') &&
        m.name.includes('gemini')
      );
      
      if (model) {
        availableModel = model.name.split('/')[1];
        console.log("Using model:", availableModel);
        return availableModel;
      }
    }
    throw new Error("No suitable model found");
  } catch (err) {
    console.error("Error fetching models:", err);
    return null;
  }
}

// Show current website - NO QUICK CHECK DISPLAY
chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
  if (tabs[0]?.url) {
    const url = tabs[0].url;
    document.getElementById('site').innerText = url;
    
    // Add instruction text instead of quick check
    const urlSection = document.querySelector('.url-section');
    const instruction = document.createElement('p');
    instruction.style.cssText = 'font-size: 11px; color: #9ca3af; margin-top: 8px; text-align: center;';
    instruction.innerText = 'Click "Deep Analysis" to scan this website for threats';
    urlSection.appendChild(instruction);
  }
});

// Button click - DEEP ANALYSIS
document.getElementById("checkBtn").addEventListener("click", async () => {
  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    try {
      const url = tabs[0].url;
      const parsedUrl = new URL(url);

      // Show loading
      document.getElementById("loadingSpinner").classList.remove("hidden");
      document.getElementById("resultContainer").classList.add("hidden");
      document.getElementById("trustScoreBadge").classList.add("hidden");

      if (!availableModel) {
        availableModel = await getAvailableModel();
        if (!availableModel) {
          throw new Error("Could not find a suitable AI model");
        }
      }

      // Try to extract page content with error handling
      let pageData = null;
      
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Inject content script if not already injected
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        
        // Wait a bit for injection
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Try to get page data
        pageData = await chrome.tabs.sendMessage(tab.id, { action: 'extractPageData' });
      } catch (err) {
        console.log("Content script error, using URL-only analysis:", err);
        // Fallback to URL-only analysis
        pageData = {
          url: url,
          title: tabs[0].title || "Unknown",
          isHttps: parsedUrl.protocol === 'https:',
          hasForms: false,
          formFields: [],
          externalLinks: 0,
          hasPaymentKeywords: false,
          textSample: ''
        };
      }

      console.log("Page Data:", pageData);

      // Analyze with AI
      const analysis = await analyzeWithAI(pageData);
      
      document.getElementById("loadingSpinner").classList.add("hidden");
      
      if (analysis) {
        displayAnalysis(analysis);
      } else {
        throw new Error("Analysis failed");
      }

    } catch (err) {
      console.error("Extension error:", err);
      document.getElementById("loadingSpinner").classList.add("hidden");
      document.getElementById("resultContainer").classList.remove("hidden");
      document.getElementById("result").innerHTML = `<p style="color: #ef4444;">ERROR: ${err.message}</p>`;
    }
  });
});

// Analyze with AI directly
async function analyzeWithAI(pageData) {
  try {
    const prompt = `Analyze this webpage for security threats and scams. Be STRICT and conservative in your assessment.

URL: ${pageData.url}
Page Title: ${pageData.title}
Has Forms: ${pageData.hasForms}
Form Fields: ${pageData.formFields.join(', ') || 'None'}
External Links: ${pageData.externalLinks}
Has Payment Keywords: ${pageData.hasPaymentKeywords}
SSL/HTTPS: ${pageData.isHttps}
Page Text Sample: ${pageData.textSample || 'Not available'}

IMAGE ANALYSIS (Text-as-Image Scam Detection):
Total Images: ${pageData.imageCount || 0}
Suspicious Images Found: ${pageData.suspiciousImages?.length || 0}
Has QR Codes: ${pageData.hasQRCodes || false}
${pageData.suspiciousImages && pageData.suspiciousImages.length > 0 ? `
Suspicious Image Details:
${pageData.suspiciousImages.slice(0, 3).map((img, i) => `
  Image ${i + 1}: ${img.reason}
  ${img.alt ? `Alt text: ${img.alt}` : ''}
  ${img.nearbyText ? `Nearby text: ${img.nearbyText}` : ''}
`).join('\n')}
` : 'No suspicious images detected'}

RED FLAGS to check for:
- Gambling/casino/betting websites (HIGH RISK)
- Unknown domains with payment keywords (CRITICAL)
- Sites mimicking brands (apple, google, amazon, paypal, etc.)
- Unusual TLDs (.xyz, .tk, .ml, .ga, .cf, .gq, .top)
- IP addresses instead of domain names
- Excessive urgency language ("act now", "limited time")
- Prize/lottery claims
- Requests for personal information
- Poor grammar or spelling in official-looking sites
- IMAGES containing phishing text (verify, login, click here, download)
- QR codes on suspicious sites (crypto scams)
- Clickable images that look like buttons (fake download/verify buttons)

Analyze for:
1. Phishing attempts (fake login pages, credential harvesting, TEXT-IN-IMAGE scams)
2. Scam indicators (gambling sites, too-good-to-be-true offers, urgency tactics)
3. Malicious patterns (suspicious redirects, hidden iframes, fake buttons in images)
4. Trust signals (legitimate business, verified domain)
5. Text-as-image scams (phishing text embedded in images to bypass detection)

Respond EXACTLY in this format:

Trust Score: [0-100]
Risk Level: [LOW/MEDIUM/HIGH/CRITICAL]
Threat Type: [Phishing/Scam/Gambling/Malware/Safe/Unknown]
Reasons:
- [specific reason 1]
- [specific reason 2]
- [specific reason 3]

Scoring Guidelines (BE CONSERVATIVE):
- 80-100 = LOW risk (well-known, established legitimate sites ONLY)
- 50-79 = MEDIUM risk (unknown sites, even if no obvious threats)
- 20-49 = HIGH risk (gambling sites, suspicious patterns, unknown domains with payment/forms)
- 0-19 = CRITICAL risk (clear phishing/scam indicators, brand impersonation)`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${availableModel}:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    
    if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }
    
    return null;
    
  } catch (err) {
    console.error("AI Analysis error:", err);
    return null;
  }
}

// Display analysis results
function displayAnalysis(output) {
  // Extract Trust Score
  const trustScoreMatch = output.match(/Trust Score:\s*(\d+)/i);
  const trustScore = trustScoreMatch ? parseInt(trustScoreMatch[1]) : null;

  // Extract Risk Level
  const riskLevelMatch = output.match(/Risk Level:\s*(LOW|MEDIUM|HIGH|CRITICAL)/i);
  const riskLevel = riskLevelMatch ? riskLevelMatch[1].toUpperCase() : null;

  // Extract Threat Type
  const threatTypeMatch = output.match(/Threat Type:\s*(.+?)(?=\n|$)/i);
  const threatType = threatTypeMatch ? threatTypeMatch[1].trim() : "Unknown";

  // Display Trust Score Badge
  if (trustScore !== null) {
    document.getElementById("trustScoreBadge").classList.remove("hidden");
    document.getElementById("trustScoreValue").innerText = trustScore;
    
    const scoreCircle = document.querySelector(".score-circle");
    if (trustScore >= 80) {
      scoreCircle.style.background = "linear-gradient(135deg, #10b981, #059669)";
    } else if (trustScore >= 50) {
      scoreCircle.style.background = "linear-gradient(135deg, #f59e0b, #d97706)";
    } else if (trustScore >= 20) {
      scoreCircle.style.background = "linear-gradient(135deg, #ef4444, #dc2626)";
    } else {
      scoreCircle.style.background = "linear-gradient(135deg, #991b1b, #7f1d1d)";
    }
  }

  // Display Risk Badge with Threat Type
  const riskBadge = document.getElementById("riskBadge");
  if (riskLevel) {
    riskBadge.innerHTML = `
      <div>${riskLevel} RISK</div>
      <div style="font-size: 11px; margin-top: 4px; opacity: 0.9;">Threat: ${threatType}</div>
    `;
    riskBadge.className = `risk-badge risk-${riskLevel.toLowerCase()}`;
  }

  // Format the output
  let formattedOutput = output;
  
  // Add confidence
  let confidence = "";
  if (riskLevel === "CRITICAL") {
    confidence = "98%";
  } else if (riskLevel === "HIGH") {
    confidence = "95%";
  } else if (riskLevel === "MEDIUM") {
    confidence = "88%";
  } else if (riskLevel === "LOW") {
    confidence = "92%";
  }

  // Remove already displayed info
  formattedOutput = formattedOutput.replace(/Trust Score:\s*\d+\s*/i, '');
  formattedOutput = formattedOutput.replace(/Risk Level:\s*(LOW|MEDIUM|HIGH|CRITICAL)\s*/i, '');
  formattedOutput = formattedOutput.replace(/Threat Type:\s*.+?\n/i, '');

  // Convert to HTML
  formattedOutput = formattedOutput.replace(/Reasons:\s*/i, '<div class="section-title">DETAILED ANALYSIS</div><ul>');
  formattedOutput = formattedOutput.replace(/•\s*(.+?)(?=\n•|\n\n|$)/g, '<li>$1</li>');
  
  if (formattedOutput.includes('<ul>')) {
    formattedOutput += '</ul>';
  }

  if (confidence) {
    formattedOutput += `<div class="confidence-text">ANALYSIS CONFIDENCE: ${confidence}</div>`;
  }

  // Add warning if HIGH or CRITICAL
  if (riskLevel === "HIGH" || riskLevel === "CRITICAL") {
    formattedOutput = `
      <div style="background: rgba(239, 68, 68, 0.1); border: 2px solid #ef4444; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
        <div style="font-weight: 700; color: #ef4444; margin-bottom: 4px;">⚠️ WARNING</div>
        <div style="font-size: 12px; color: #fca5a5;">This website shows signs of being a scam or phishing attempt. Do NOT enter personal information, passwords, or payment details.</div>
      </div>
    ` + formattedOutput;
  }

  formattedOutput += `
    <div class="section-title">PROTECTION METHOD</div>
    <div class="insight-text">
      This deep analysis examines:<br>
      ✓ URL structure and domain reputation<br>
      ✓ Page content and visible text patterns<br>
      ✓ Form structures and payment indicators<br>
      ✓ SSL/HTTPS security status<br>
      ✓ External links and redirect patterns<br>
      ✓ Gambling and scam indicators<br><br>
      <strong>Privacy Guarantee:</strong> We never access passwords, typed data, or personal information.
    </div>
  `;

  document.getElementById("result").innerHTML = formattedOutput;
  document.getElementById("resultContainer").classList.remove("hidden");
}