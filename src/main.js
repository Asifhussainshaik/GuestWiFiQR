import './style.css'
import QRCode from 'qrcode'

// DOM Elements
const ssidInput = document.getElementById('ssid');
const passwordInput = document.getElementById('password');
const encryptionSelect = document.getElementById('encryption');
const hiddenInput = document.getElementById('hidden');
const togglePasswordBtn = document.getElementById('toggle-password');
const qrCanvas = document.getElementById('qr-canvas');
const qrPlaceholder = document.getElementById('qr-placeholder');
const downloadBtn = document.getElementById('download-btn');
const printBtn = document.getElementById('print-btn');

// State
let debounceTimer;

// Event Listeners
const inputs = [ssidInput, passwordInput, encryptionSelect, hiddenInput];
inputs.forEach(input => {
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(generateQR, 300);
  });
});

togglePasswordBtn.addEventListener('click', () => {
  const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
  passwordInput.setAttribute('type', type);

  // Update icon
  const icon = type === 'password'
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="eye-icon"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>'
    : '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="eye-off-icon"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M1 1l22 22"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path></svg>';
  togglePasswordBtn.innerHTML = icon;
});

downloadBtn.addEventListener('click', downloadQR);
printBtn.addEventListener('click', printQR);

// Functions
function generateQR() {
  const ssid = ssidInput.value.trim();
  const password = passwordInput.value;
  const encryption = encryptionSelect.value;
  const hidden = hiddenInput.checked;

  if (!ssid) {
    showPlaceholder();
    return;
  }

  // Construct WiFi string
  // Format: WIFI:T:WPA;S:mynetwork;P:mypass;;
  // Escape special chars: \ -> \\, ; -> \;, , -> \, , : -> \:
  const escape = (str) => str.replace(/([\\;,":])/g, '\\$1');

  let wifiString = `WIFI:S:${escape(ssid)};`;

  if (encryption !== 'nopass') {
    wifiString += `T:${encryption};P:${escape(password)};`;
  } else {
    wifiString += `T:nopass;`;
  }

  if (hidden) {
    wifiString += `H:true;`;
  }

  wifiString += ';';

  QRCode.toCanvas(qrCanvas, wifiString, {
    width: 300,
    margin: 2,
    color: {
      dark: '#1e293b', // Slate 800
      light: '#ffffff'
    },
    errorCorrectionLevel: 'M'
  }, function (error) {
    if (error) {
      console.error(error);
      showPlaceholder();
    } else {
      showCanvas();
    }
  });
}

function showPlaceholder() {
  qrCanvas.style.display = 'none';
  qrPlaceholder.style.display = 'block';
  downloadBtn.disabled = true;
  printBtn.disabled = true;
}

function showCanvas() {
  qrCanvas.style.display = 'block';
  qrPlaceholder.style.display = 'none';
  downloadBtn.disabled = false;
  printBtn.disabled = false;
}

function downloadQR() {
  const link = document.createElement('a');
  link.download = 'guess_wifi_QR.jpg';
  // jpeg requires a white background because it doesn't support transparency
  // The qrcode library draws on a canvas which might be transparent by default if not set
  // ensuring white background for JPG
  const context = qrCanvas.getContext('2d');
  context.save();
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = 'white';
  context.fillRect(0, 0, qrCanvas.width, qrCanvas.height);
  context.restore();

  link.href = qrCanvas.toDataURL('image/jpeg', 0.9); // 0.9 quality
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function printQR() {
  const dataUrl = qrCanvas.toDataURL();
  const windowContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print WiFi QR Code</title>
        <style>
          body { 
            display: flex; 
            flex-direction: column; 
            align-items: center; 
            justify-content: center; 
            height: 100vh; 
            font-family: sans-serif;
            text-align: center;
          }
          img { max-width: 400px; border: 1px solid #ccc; }
          h1 { margin-bottom: 10px; }
          p { margin-top: 5px; color: #555; font-size: 1.2rem; }
        </style>
      </head>
      <body>
        <h1>WiFi Connection Code</h1>
        <img src="${dataUrl}" />
        <p>Network: <strong>${ssidInput.value}</strong></p>
      </body>
    </html>
  `;

  const printWindow = window.open('', '', 'width=600,height=600');
  printWindow.document.open();
  printWindow.document.write(windowContent);
  printWindow.document.close();

  // Wait for image to load before printing
  printWindow.onload = function () {
    printWindow.focus(); // Required for IE
    printWindow.print();
    printWindow.close();
  };
}
