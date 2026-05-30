// State management
const state = {
    contacts: [],
    message: '',
    scheduled: [],
    images: [],
    deliveryStatus: []
};

// DOM Elements
const messageInput = document.getElementById('message');
const charCount = document.getElementById('charCount');
const recipientCount = document.getElementById('recipientCount');
const recipientNum = document.getElementById('recipientNum');
const recipientsList = document.getElementById('recipientsList');
const sendBtn = document.getElementById('sendBtn');
const statusDiv = document.getElementById('status');

const phoneInput = document.getElementById('phoneInput');
const nameInput = document.getElementById('nameInput');
const addContactBtn = document.getElementById('addContactBtn');
const bulkImport = document.getElementById('bulkImport');
const importBtn = document.getElementById('importBtn');
const contactsList = document.getElementById('contactsList');
const totalContacts = document.getElementById('totalContacts');

const scheduleTime = document.getElementById('scheduleTime');
const scheduleBtn = document.getElementById('scheduleBtn');
const scheduledList = document.getElementById('scheduledList');

const uploadImageBtn = document.getElementById('uploadImageBtn');
const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');

const deliveryStatus = document.getElementById('deliveryStatus');
const deliveryList = document.getElementById('deliveryList');
const successCount = document.getElementById('successCount');
const totalCount = document.getElementById('totalCount');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    updateUI();
});

// Event Listeners
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', (e) => switchTab(e.target.dataset.tab));
    });

    // Message composition
    messageInput.addEventListener('input', (e) => {
        state.message = e.target.value;
        updateCharCount();
        updateSendButton();
        saveData();
    });

    // Contact management
    addContactBtn.addEventListener('click', addContact);
    phoneInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addContact();
    });

    importBtn.addEventListener('click', importContacts);

    // Send
    sendBtn.addEventListener('click', confirmAndSend);

    // Schedule
    scheduleBtn.addEventListener('click', scheduleMessage);

    // Image upload
    uploadImageBtn.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', handleImageUpload);
}

// Tab Management
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
}

// Message handling
function updateCharCount() {
    const count = state.message.length;
    charCount.textContent = count;
    
    if (count > 700) {
        charCount.parentElement.style.color = '#ef4444';
    } else if (count > 600) {
        charCount.parentElement.style.color = '#f59e0b';
    } else {
        charCount.parentElement.style.color = '#6b7280';
    }
}

// Contact Management
function addContact() {
    const phone = phoneInput.value.trim();
    const name = nameInput.value.trim() || formatPhoneNumber(phone);

    if (!phone) {
        showStatus('Please enter a phone number', 'error');
        return;
    }

    if (!isValidPhone(phone)) {
        showStatus('Invalid phone number format', 'error');
        return;
    }

    if (state.contacts.some(c => normalizePhone(c.phone) === normalizePhone(phone))) {
        showStatus('Contact already exists', 'error');
        return;
    }

    state.contacts.push({ phone, name });
    phoneInput.value = '';
    nameInput.value = '';
    updateUI();
    saveData();
    showStatus('✓ Contact added', 'success');
}

function importContacts() {
    const text = bulkImport.value.trim();
    if (!text) {
        showStatus('No contacts to import', 'error');
        return;
    }

    const lines = text.split('\n');
    let added = 0;

    lines.forEach(line => {
        line = line.trim();
        if (!line) return;

        let phone, name;

        if (line.includes(',')) {
            [name, phone] = line.split(',').map(s => s.trim());
        } else {
            phone = line;
            name = formatPhoneNumber(line);
        }

        if (isValidPhone(phone) && !state.contacts.some(c => normalizePhone(c.phone) === normalizePhone(phone))) {
            state.contacts.push({ phone, name });
            added++;
        }
    });

    if (added > 0) {
        bulkImport.value = '';
        updateUI();
        saveData();
        showStatus(`✓ Imported ${added} contact(s)`, 'success');
    } else {
        showStatus('No valid contacts to import', 'error');
    }
}

function removeContact(index) {
    state.contacts.splice(index, 1);
    updateUI();
    saveData();
}

function isValidPhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10;
}

function normalizePhone(phone) {
    return phone.replace(/\D/g, '');
}

function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length >= 10) {
        return cleaned.slice(-10);
    }
    return cleaned;
}

// UI Updates
function updateUI() {
    updateRecipientsList();
    updateContactsList();
    updateSendButton();
    updateScheduledList();
    updateCounts();
    updateImagePreview();
}

function updateRecipientsList() {
    if (state.contacts.length === 0) {
        recipientsList.innerHTML = '<p class="empty-state">No contacts added yet</p>';
        return;
    }

    recipientsList.innerHTML = state.contacts
        .map((contact) => `
            <div class="recipient-badge">
                <span>${contact.name}</span>
            </div>
        `)
        .join('');
}

function updateContactsList() {
    if (state.contacts.length === 0) {
        contactsList.innerHTML = '<p class="empty-state">No contacts yet</p>';
        return;
    }

    contactsList.innerHTML = state.contacts
        .map((contact, index) => `
            <div class="contact-item">
                <div>
                    <div class="contact-name">${contact.name}</div>
                    <div class="contact-phone">${contact.phone}</div>
                </div>
                <div class="contact-remove" onclick="removeContact(${index})">×</div>
            </div>
        `)
        .join('');
}

function updateSendButton() {
    const canSend = state.message.trim().length > 0 && state.contacts.length > 0 && state.message.length <= 700;
    sendBtn.disabled = !canSend;
    recipientNum.textContent = state.contacts.length;
}

function updateCounts() {
    recipientCount.textContent = state.contacts.length;
    totalContacts.textContent = state.contacts.length;
}

// Image Handling
function handleImageUpload(event) {
    const files = event.target.files;
    
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
        if (file.size > 5 * 1024 * 1024) {
            showStatus('Image too large (max 5MB)', 'error');
            return;
        }

        if (!file.type.startsWith('image/')) {
            showStatus('Only image files supported', 'error');
            return;
        }

        if (state.images.length >= 3) {
            showStatus('Maximum 3 images allowed', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            state.images.push({
                data: e.target.result,
                name: file.name,
                type: file.type
            });
            updateImagePreview();
            saveData();
            showStatus('✓ Image added', 'success');
        };
        reader.onerror = () => {
            showStatus('Failed to read image', 'error');
        };
        reader.readAsDataURL(file);
    });

    imageInput.value = '';
}

function removeImage(index) {
    state.images.splice(index, 1);
    updateImagePreview();
    saveData();
}

function updateImagePreview() {
    if (state.images.length === 0) {
        imagePreview.innerHTML = '';
        return;
    }

    imagePreview.innerHTML = state.images
        .map((img, index) => `
            <div class="image-preview-item">
                <img src="${img.data}" alt="Preview">
                <button class="image-remove" onclick="removeImage(${index})" title="Remove">×</button>
            </div>
        `)
        .join('');
}

// Send Message with Confirmation
function confirmAndSend() {
    if (state.contacts.length === 0) {
        showStatus('❌ No contacts selected', 'error');
        return;
    }

    if (!state.message.trim()) {
        showStatus('❌ No message written', 'error');
        return;
    }

    if (state.message.length > 700) {
        showStatus('❌ Message too long (max 700 characters)', 'error');
        return;
    }

    const confirmed = confirm(`Send this message to ${state.contacts.length} contact(s)?\n\n"${state.message.substring(0, 60)}${state.message.length > 60 ? '...' : ''}"\n\nClick OK to confirm.`);

    if (confirmed) {
        sendBulkSMS();
    }
}

function sendBulkSMS() {
    showStatus('📤 Opening Google Messages...', 'info');
    
    // Open Google Messages in new tab if not already open
    chrome.tabs.query({ url: 'https://messages.google.com/*' }, (tabs) => {
        if (tabs.length === 0) {
            chrome.tabs.create({ url: 'https://messages.google.com' });
            showStatus('📱 Google Messages opened. Add contacts there and paste this message:\n\n' + state.message, 'info');
            return;
        }

        // Focus existing tab
        chrome.tabs.update(tabs[0].id, { active: true });
        
        // Initialize delivery tracking
        state.deliveryStatus = state.contacts.map((contact) => ({
            phone: contact.phone,
            name: contact.name || contact.phone,
            status: 'ready'
        }));

        showDeliveryStatus();
        showStatus(`✅ READY TO SEND!\n\nContacts: ${state.contacts.length}\nMessage: "${state.message.substring(0, 50)}${state.message.length > 50 ? '...' : ''}"\n\nGo to Google Messages and manually send to each contact.`, 'success');
    });
}

function showDeliveryStatus() {
    deliveryStatus.style.display = 'block';
    updateDeliveryList();
}

function closeDeliveryStatus() {
    deliveryStatus.style.display = 'none';
}

function updateDeliveryList() {
    if (state.deliveryStatus.length === 0) {
        deliveryList.innerHTML = '<p class="empty-state">Ready to send</p>';
        return;
    }

    deliveryList.innerHTML = state.deliveryStatus
        .map(delivery => `
            <div class="delivery-item ready">
                <div>
                    <div class="delivery-phone">${delivery.name}</div>
                    <div style="font-size: 10px; margin-top: 2px;">${delivery.phone}</div>
                </div>
                <div class="delivery-status-icon">→</div>
            </div>
        `)
        .join('');
}

// Status Messages
function showStatus(message, type = 'info') {
    statusDiv.textContent = message;
    statusDiv.className = `status show ${type}`;
    
    setTimeout(() => {
        statusDiv.classList.remove('show');
    }, 5000);
}

// Scheduling
function scheduleMessage() {
    const scheduledTime = scheduleTime.value;

    if (!scheduledTime) {
        showStatus('Please select a time', 'error');
        return;
    }

    if (!state.message.trim() || state.contacts.length === 0) {
        showStatus('Add contacts and message first', 'error');
        return;
    }

    const time = new Date(scheduledTime);
    const now = new Date();

    if (time <= now) {
        showStatus('Schedule time must be in the future', 'error');
        return;
    }

    state.scheduled.push({
        id: Date.now(),
        time: scheduledTime,
        message: state.message,
        contacts: [...state.contacts],
        count: state.contacts.length
    });

    scheduleTime.value = '';
    updateUI();
    saveData();
    showStatus('✓ Message scheduled', 'success');
}

function updateScheduledList() {
    if (state.scheduled.length === 0) {
        scheduledList.innerHTML = '<p class="empty-state">No scheduled messages</p>';
        return;
    }

    scheduledList.innerHTML = state.scheduled
        .map(scheduled => `
            <div class="scheduled-item">
                <div>
                    <div class="scheduled-time">${new Date(scheduled.time).toLocaleString()}</div>
                    <div style="font-size: 11px; color: #6b7280;">${scheduled.count} recipients • ${scheduled.message.substring(0, 30)}...</div>
                </div>
                <button class="btn btn-small" onclick="cancelScheduled(${scheduled.id})" style="color: #ef4444;">Cancel</button>
            </div>
        `)
        .join('');
}

function cancelScheduled(id) {
    state.scheduled = state.scheduled.filter(s => s.id !== id);
    updateUI();
    saveData();
}

// Data Persistence
function saveData() {
    chrome.storage.local.set({
        bulkSmsState: state
    });
}

function loadData() {
    chrome.storage.local.get(['bulkSmsState'], (result) => {
        if (result.bulkSmsState) {
            Object.assign(state, result.bulkSmsState);
            messageInput.value = state.message;
            updateUI();
            updateCharCount();
        }
    });
}

// Check for scheduled messages
setInterval(() => {
    const now = new Date();
    const toSend = state.scheduled.filter(s => new Date(s.time) <= now);

    toSend.forEach(scheduled => {
        showStatus(`⏰ Scheduled message ready: "${scheduled.message.substring(0, 40)}..."`, 'info');
        state.scheduled = state.scheduled.filter(s => s.id !== scheduled.id);
        saveData();
    });
}, 10000);
