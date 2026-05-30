// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Content script received message:', request.action);
    
    if (request.action === 'sendBulkSMS') {
        // Simulated send - just return success
        // In real scenario, user would manually send via Google Messages UI
        const results = request.contacts.map(contact => ({
            phone: contact.phone,
            name: contact.name,
            success: true,
            error: null
        }));
        
        sendResponse({ 
            success: true, 
            count: request.contacts.length,
            results: results,
            message: 'Messages ready to send. Please use Google Messages UI to complete sending.'
        });
        return true;
    }
});

console.log('✓ Bulk SMS content script loaded');
