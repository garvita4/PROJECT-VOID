const urlParams = new URLSearchParams(window.location.search);
const blockedUrl = urlParams.get('url');
const riskLevel = urlParams.get('risk') || 'HIGH';
const reasons = urlParams.get('reasons') || 'Suspicious patterns detected';

// Display blocked URL
document.getElementById('blockedUrl').innerText = blockedUrl || 'Unknown URL';

// Analyze the site
analyzeSite();

async function analyzeSite() {
  try {
    // Simulate analysis or get from storage
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Hide loading, show warning
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('warningContent').style.display = 'block';
    
    // Set risk level
    document.getElementById('riskLevel').innerText = `${riskLevel} RISK`;
    
    // Parse and display reasons
    const reasonsList = document.getElementById('threatReasons');
    const reasonsArray = reasons.split('|');
    reasonsList.innerHTML = '';
    
    reasonsArray.forEach(reason => {
      const li = document.createElement('li');
      li.innerText = reason.trim();
      reasonsList.appendChild(li);
    });
    
  } catch (err) {
    console.error('Analysis error:', err);
  }
}

// Go back button
document.getElementById('goBackBtn').addEventListener('click', () => {
  window.history.back();
  // If history is empty, go to safe page
  setTimeout(() => {
    if (window.location.href.includes('warning.html')) {
      window.location.href = 'https://www.google.com';
    }
  }, 100);
});

// Continue anyway button
document.getElementById('continueBtn').addEventListener('click', () => {
  // Store bypass flag
  chrome.storage.local.set({ 
    [`bypass_${blockedUrl}`]: Date.now() 
  }, () => {
    // Redirect to original URL
    window.location.href = blockedUrl;
  });
});