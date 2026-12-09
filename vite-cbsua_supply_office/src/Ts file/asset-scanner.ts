import { Html5QrcodeScanner } from 'html5-qrcode';

const statusMessage = document.getElementById('scannerStatus');
const detailsSection = document.getElementById('assetDetails');
const cameraPanel = document.getElementById('cameraPanel');
const detailList = document.getElementById('assetDetailList');
let cameraScanner = null;

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('scanner-error', isError);
}

function showAssetDecodeError(error) {
  const message = error instanceof Error && error.message
    ? error.message
    : 'This QR code contains invalid asset details.';
  showStatus(message, true);
}

function decodeAssetPayload(encoded) {
  const unpadded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const base64 = unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  const payload = JSON.parse(new TextDecoder().decode(bytes));
  if (payload.version !== 1 || !['ICS', 'PAR'].includes(payload.documentType)
    || !payload.itemCode || !payload.itemName) {
    throw new Error('This QR code does not contain a valid asset record.');
  }
  return payload;
}

function formatAssetDate(value) {
  const text = String(value || '');
  const datePart = /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  if (!datePart) return text;
  const date = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(date.getTime())) return text;
  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function formatAssetAmount(value) {
  if (value === undefined || value === null || value === '') return '';
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
    : String(value);
}

function renderAsset(asset) {
  const fields = [
    ['Classification', asset.classification],
    ['Description', asset.description],
    ['Specifications', asset.specifications],
    ['Quantity', [asset.quantity, asset.unit].filter(Boolean).join(' ')],
    ['Property number', asset.propertyNumber],
    ['Estimated useful life', asset.estimatedUsefulLifeYears && `${asset.estimatedUsefulLifeYears} years`],
    ['Date acquired', formatAssetDate(asset.dateAcquired)],
    ['Amount', formatAssetAmount(asset.amount)],
    ['Unit cost', formatAssetAmount(asset.unitCost)],
    ['Supplier', asset.supplier],
    ['Delivery receipt date', formatAssetDate(asset.deliveryReceiptDate)],
    ['P.O. No.', asset.purchaseOrderNumber],
    ['P.O. date', formatAssetDate(asset.purchaseOrderDate)],
    ['IAR No.', asset.iarNumber],
    ['IAR date', formatAssetDate(asset.iarDate)],
    ['Fund Cluster', asset.fundCluster],
    ['Issued on', formatAssetDate(asset.issuedOn)],
    ['Material requisition', asset.materialRequisition || asset.issuanceReference],
    ['Requesting Employee', asset.requestingEmployee]
  ];

  document.getElementById('assetDocumentType').textContent = `${asset.documentType} · ${asset.classification || 'Asset'}`;
  document.getElementById('assetName').textContent = asset.itemName;
  document.getElementById('assetCode').textContent = asset.itemCode;
  detailList.replaceChildren();
  fields.filter(([, value]) => value !== undefined && value !== null && value !== '').forEach(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.className = 'scanner-detail-label';
    term.textContent = label;
    const description = document.createElement('dd');
    description.className = 'scanner-detail-value';
    description.textContent = String(value);
    row.append(term, description);
    detailList.append(row);
  });
  detailsSection.classList.remove('hidden');
  cameraPanel.classList.add('hidden');
  showStatus('Asset details are embedded in this QR code.');
}

async function startCameraScanner() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    showStatus('Camera scanning requires a secure HTTPS connection. Open this page using the public HTTPS address configured for the Supply Office.', true);
    return;
  }
  cameraPanel.classList.remove('hidden');
  detailsSection.classList.add('hidden');
  showStatus('Allow camera access to scan an asset QR code.');

  cameraScanner = new Html5QrcodeScanner('qrReader', {
    fps: 10,
    qrbox: { width: 250, height: 250 }
  }, false);
  cameraScanner.render(async decodedText => {
    let destination;
    try {
      destination = new URL(decodedText);
    } catch {
      showStatus('This QR code is not a valid CBSUA asset link.', true);
      return;
    }
    const encodedAsset = destination.searchParams.get('asset');
    if (destination.pathname !== location.pathname || !encodedAsset) {
      showStatus('This QR code is not a CBSUA asset link.', true);
      return;
    }
    try {
      const asset = decodeAssetPayload(encodedAsset);
      await cameraScanner.clear();
      renderAsset(asset);
    } catch (error) {
      showAssetDecodeError(error);
    }
  }, () => {});
}

document.getElementById('scanAnotherAsset').addEventListener('click', () => {
  location.href = `${location.pathname}?scan=1`;
});

const query = new URLSearchParams(location.search);
const encodedAsset = query.get('asset');
if (encodedAsset) {
  try {
    renderAsset(decodeAssetPayload(encodedAsset));
  } catch (error) {
    showAssetDecodeError(error);
  }
} else if (query.get('scan') === '1') {
  startCameraScanner();
} else {
  showStatus('Open this link on a phone and allow camera access to scan asset QR codes.');
  startCameraScanner();
}
