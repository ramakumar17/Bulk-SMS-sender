// Service Worker for Bulk SMS Extension

// Handle installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('Bulk SMS Extension installed');
        // Set default settings
        chrome.storage.local.set({
            settings: {
                delayBetweenMessages: 500,
                retryFailed: true,
                maxRetries: 3
            }
        });
    } else if (details.reason === 'update') {
        console.log('Bulk SMS Extension updated');
    }
});

// Listen for messages from content and popup scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'logSMS') {
        // Log SMS activity
        chrome.storage.local.get(['smsLogs'], (result) => {
            const logs = result.smsLogs || [];
            logs.push({
                timestamp: new Date().toISOString(),
                recipient: request.recipient,
                message: request.message.substring(0, 50) + '...',
                status: request.status,
                tabId: sender.tab?.id
            });
            
            // Keep only last 100 logs
            if (logs.length > 100) {
                logs.shift();
            }
            
            chrome.storage.local.set({ smsLogs: logs });
        });
    }

    if (request.action === 'getSettings') {
        chrome.storage.local.get(['settings'], (result) => {
            sendResponse(result.settings || {});
        });
        return true;
    }
});

// Periodic check for scheduled messages
chrome.alarms.create('checkScheduledMessages', { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'checkScheduledMessages') {
        checkAndSendScheduledMessages();
    }
});

/**
 * Check for scheduled messages that need to be sent
 */
function checkAndSendScheduledMessages() {
    chrome.storage.local.get(['bulkSmsState'], (result) => {
        if (!result.bulkSmsState || !result.bulkSmsState.scheduled) {
            return;
        }

        const state = result.bulkSmsState;
        const now = new Date();
        const toSend = state.scheduled.filter(s => new Date(s.time) <= now);

        toSend.forEach(scheduled => {
            // Find Google Messages tab
            chrome.tabs.query({ url: 'https://messages.google.com/*' }, (tabs) => {
                if (tabs.length > 0) {
                    const tab = tabs[0];
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'sendBulkSMS',
                        contacts: scheduled.contacts,
                        message: scheduled.message
                    }, () => {
                        if (chrome.runtime.lastError) {
                            console.log('Failed to send scheduled message');
                            return;
                        }
                        
                        // Remove the scheduled message
                        state.scheduled = state.scheduled.filter(s => s.id !== scheduled.id);
                        chrome.storage.local.set({ bulkSmsState: state });
                    });
                }
            });
        });
    });
}

// Context menu for quick access
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'bulkSmsExtension',
        title: 'Send with Bulk SMS',
        contexts: ['selection'],
        visible: true
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'bulkSmsExtension') {
        // Open the popup with selected text as message
        chrome.storage.local.get(['bulkSmsState'], (result) => {
            const state = result.bulkSmsState || {};
            state.message = info.selectionText;
            chrome.storage.local.set({ bulkSmsState: state });
            
            // Open extension popup
            chrome.action.openPopup();
        });
    }
});

// Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url?.includes('messages.google.com')) {
        // Inject content script into Google Messages page
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
        }).catch(err => console.log('Failed to inject content script:', err));
    }
});

console.log('Service Worker loaded');
