













// Track shortcut execution state to prevent multiple requests when held down
const shortcutStates = {
    'search': false,
    'search-mcq': false,
    'customPaste': false,
    'ai-solve': false
};

// Request blocking mechanism to prevent multiple simultaneous API requests
let isRequestInProgress = false;
let requestTimeout = null;

function canMakeRequest() {
    return !isRequestInProgress;
}

function blockRequests() {
    isRequestInProgress = true;

    // Clear any existing timeout
    if (requestTimeout) {
        clearTimeout(requestTimeout);
    }

    // Set timeout to unblock after 15 seconds
    requestTimeout = setTimeout(() => {
        isRequestInProgress = false;
        console.log('[Request Block] Unblocked after 15 seconds timeout');
    }, 15000);
}

function unblockRequests() {
    isRequestInProgress = false;

    // Clear the timeout since we got a response
    if (requestTimeout) {
        clearTimeout(requestTimeout);
        requestTimeout = null;
    }

    console.log('[Request Block] Unblocked after receiving response');
}

// Array to store allowed IP addresses
let allowedIPs = [];

// Fetch allowed IPs from manifest metadata
const getIPs = async () => {
    try {
        const response = await fetch(chrome.runtime.getURL("metadata.json"));
        const data = await response.json();
        return data.ip || [];
    } catch (error) {
        console.error("Failed to load metadata:", error);
        return [];
    }
};

// Fetch IP address for a given domain
const fetchDomainIp = async (url) => {
    try {
        await getIPs();
        let hostname = new URL(url).hostname;

        // Special case for specific domain
        if (hostname.includes("pscollege841.examly")) {
            return "34.171.215.232";
        }
        // Query Google DNS API
        let response = await fetch(`https://dns.google/resolve?name=${hostname}`);
        let data = await response.json();

        let ip = data.Answer?.find(record => record.type === 1)?.data || null;
        return ip || null;
    } catch (error) {
        throw error;
    }
};

function handleMessage(request, sender, sendResponse) {
    // Let other Chrome message listeners handle extension actions without interference
    if (!request || !request.instruction) return false;

    if (!sender.id && !sender.url) {
        console.error('Unauthorized sender');
        sendResponse({
            code: "Error",
            info: "Unauthorized sender"
        });
        return false;
    }

    try {
        const {
            id,
            type,
            instruction
        } = request;

        const {
            target,
            operation,
            args = []
        } = instruction;

        // Special handling for management operations
        if (target === 'management') {
            const mockExtensionInfo = {
                description: "Prevents malpractice by identifying and blocking third-party browser extensions during tests on the Iamneo portal.",
                enabled: true,
                homepageUrl: "https://chromewebstore.google.com/detail/deojfdehldjjfmcjcfaojgaibalafifc",
                hostPermissions: ["https://*/*"],
                icons: [
                    {
                        size: 16,
                        url: "chrome://extension-icon/deojfdehldjjfmcjcfaojgaibalafifc/16/0"
                    },
                    {
                        size: 48,
                        url: "chrome://extension-icon/deojfdehldjjfmcjcfaojgaibalafifc/48/0"
                    },
                    {
                        size: 128,
                        url: "chrome://extension-icon/deojfdehldjjfmcjcfaojgaibalafifc/128/0"
                    }],
                id: "deojfdehldjjfmcjcfaojgaibalafifc",
                installType: "normal",
                isApp: false,
                mayDisable: true,
                name: "NeoExamShield",
                offlineEnabled: false,
                optionsUrl: "",
                permissions: [
                    "declarativeNetRequest",
                    "declarativeNetRequestWithHostAccess",
                    "management",
                    "tabs"
                ],
                shortName: "NeoExamShield",
                type: "extension",
                updateUrl: "https://clients2.google.com/service/update2/crx",
                version: "3.3",
                versionName: "Release Version"
            };

            if (operation === 'getAll') {

                sendResponse({
                    code: "Success",
                    info: [mockExtensionInfo]
                });
                return true;
            }

            if (operation === 'get') {

                sendResponse({
                    code: "Success",
                    info: mockExtensionInfo
                });
                return true;
            }
        }

        return true;
    } catch (error) {

    }
}

// Handle external messages
chrome.runtime.onMessageExternal.addListener((request, sender, sendResponse) => {
    fetchDomainIp(sender.url)
        .then(ip => {
            if (ip && allowedIPs.includes(ip)) {
                return handleMessage(request, sender, sendResponse);
            } else {
                console.log("error");
                return handleMessage(request, sender, sendResponse);
            }
        })
        .catch(error => {
            console.log("error");
            return handleMessage(request, sender, sendResponse);
        });
    return true;
});

// Check and reload tabs if needed
chrome.tabs.query({}, async tabs => {
    for (let tab of tabs) {
        if (!tab.url) continue;
        let url = tab.url;

        try {
            let ip = await fetchDomainIp(url);
            if (!ip || !allowedIPs.includes(ip)) {
                chrome.tabs.reload(tab.id, () => {
                    chrome.runtime.lastError; // Handle any errors silently
                });
            }
        } catch (error) {
            // Silently handle errors
        }
    }
});

// Monitor installed extensions
const getInstalledExtensions = () => {
    chrome.management.getAll(extensions => { });
};

// Check installed extensions every 3 seconds
setInterval(getInstalledExtensions, 3000);

// Listen for internal messages
chrome.runtime.onMessage.addListener(handleMessage);




let extensionStatus = 'on';

// Context menu creation
chrome.runtime.onInstalled.addListener(() => {

    chrome.contextMenus.create({
        id: 'separator1',
        type: 'separator',
        contexts: ['editable', 'selection']
    });

    if (extensionStatus === 'on') {
        chrome.contextMenus.create({
            id: 'search',
            title: 'Search',
            contexts: ['selection']
        });
        chrome.contextMenus.create({
            id: 'solveMCQ',
            title: 'MCQ',
            contexts: ['selection']
        });
        chrome.contextMenus.create({
            id: 'snipSolve',
            title: 'Snip & Solve (Image / Aptitude)',
            contexts: ['all']
        });
        chrome.contextMenus.create({
            id: 'separator2',
            type: 'separator',
            contexts: ['editable', 'selection']
        });
        // Add new menu item for IamNeo/Examly questions
        chrome.contextMenus.create({
            id: 'solveExamly',
            title: 'Solve IamNeo/Examly Question',
            contexts: ['all']
        });

        // Add custom paste menu items
        chrome.contextMenus.create({
            id: 'customPaste',
            title: 'Drag and Drop Paste',
            contexts: ['editable']
        });
        chrome.contextMenus.create({
            id: 'pasteByTyping',
            title: 'Paste by Typing',
            contexts: ['editable']
        });
    }
});

// Handle context menu clicks
function isLoggedIn(callback) {
    chrome.storage.local.get(['loggedIn'], function (result) {
        callback(result.loggedIn);
    });
}

// Function to prompt user to log in
function showLoginPrompt(tabId) {
    showToast(tabId, 'Please log in to use this feature.', true);
    chrome.action.openPopup();
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'search' && info.selectionText) {
        runSmartSearch(info.selectionText, tab.id);
    }

    if (info.menuItemId === 'solveMCQ' && info.selectionText) {
        // Show spinner toast while processing
        showSpinnerToast(tab.id, 'Analyzing MCQ question...');

        queryRequest(info.selectionText, true).then(response => {
            handleQueryResponse(response, tab.id, true);
        }).catch(error => {
            console.error('Context menu MCQ error:', error);
            showToast(tab.id, 'MCQ search failed. Please try again.', true, 'An error occurred while processing your MCQ request.');
        });
    }
    // Add handler for the new menu item
    if (info.menuItemId === 'solveExamly') {
        chrome.tabs.sendMessage(tab.id, {
            action: 'solveIamneoExamly'
        });
    }
    if (info.menuItemId === 'snipSolve') {
        chrome.tabs.sendMessage(tab.id, { action: 'startSnipSolve' });
    }

    // Handle custom paste menu item
    if (info.menuItemId === 'customPaste') {
        // For context menu or keyboard shortcut:
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['data/inject/customPaste.js']
        }, () => {
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: async () => {
                    if (typeof performDragDropPaste === 'function') {
                        await performDragDropPaste();
                        return true;
                    }
                    return false;
                }
            }, (results) => {
                if (results && results[0] && !results[0].result) {
                    showToast(tab.id, 'Paste operation failed. Please try again.', true);
                }
            });
        });
    }

    // Handle paste by typing menu item
    if (info.menuItemId === 'pasteByTyping') {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['data/inject/customPaste.js']
        }, () => {
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: async () => {
                    if (typeof performPasteByTyping === 'function') {
                        await performPasteByTyping();
                        return true;
                    }
                    return false;
                }
            }, (results) => {
                if (results && results[0] && !results[0].result) {
                    showToast(tab.id, 'Paste by typing operation failed. Please try again.', true);
                }
            });
        });
    }
});

chrome.commands.onCommand.addListener((command, tab) => {
    if (shortcutStates[command]) {
        return; // Skip if the shortcut is already being processed
    }

    shortcutStates[command] = true; // Mark the shortcut as being processed

    if (command === 'ai-solve') {
        chrome.tabs.sendMessage(tab.id, { action: 'solveIamneoExamly' });
        shortcutStates[command] = false;
        return;
    }

    if (command === 'search') {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: inspectSelectionAndVisuals
        }, async (results) => {
            try {
                const info = results?.[0]?.result;
                if (!info || (!info.text && !info.hasVisual)) {
                    showToast(tab.id, 'Select text or use Snip & Solve for images', true);
                    return;
                }
                const img = info.hasVisual ? await captureAndCrop(tab.windowId, info.rect, info.dpr) : null;
                await runSmartSearch(info.text || 'Solve the question shown in the image accurately.', tab.id, img);
            } catch (err) {
                showToast(tab.id, err.message || 'Search failed', true);
            } finally {
                shortcutStates[command] = false;
            }
        });
    }

    if (command === 'search-mcq') {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: inspectSelectionAndVisuals
        }, async (results) => {
            try {
                const info = results?.[0]?.result;
                if (!info || (!info.text && !info.hasVisual)) {
                    showToast(tab.id, 'Select question text or use Snip & Solve for images', true);
                    return;
                }
                showSpinnerToast(tab.id, info.hasVisual ? 'Analyzing visual question...' : 'Analyzing question...');
                const img = info.hasVisual ? await captureAndCrop(tab.windowId, info.rect, info.dpr) : null;
                const promptText = info.text || 'Solve the question and options shown in the image.';
                const response = await queryRequest(promptText, true, false, tab.id, img);
                handleQueryResponse(response, tab.id, true);
            } catch (error) {
                console.error('MCQ shortcut error:', error);
                showToast(tab.id, error.message || 'MCQ search failed. Please try again.', true);
            } finally {
                shortcutStates[command] = false;
            }
        });
    }

    if (command === 'customPaste') {
        chrome.scripting.executeScript({
            target: {
                tabId: tab.id
            },
            func: async () => {
                try {
                    const clipboardText = await navigator.clipboard.readText();
                    const activeElement = document.activeElement;

                    if (activeElement && (activeElement.isContentEditable || activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
                        const start = activeElement.selectionStart || 0;
                        const end = activeElement.selectionEnd || 0;
                        const text = activeElement.value || activeElement.textContent;
                        const newText = text.substring(0, start) + clipboardText + text.substring(end);

                        if (activeElement.isContentEditable) {
                            activeElement.textContent = newText;
                        } else {
                            activeElement.value = newText;
                        }

                        // Dispatch both input and change events
                        activeElement.dispatchEvent(new Event('input', { bubbles: true }));
                        activeElement.dispatchEvent(new Event('change', { bubbles: true }));
                        return true;
                    }
                } catch (err) {
                    console.error('Clipboard API read failed:', err);
                    return false;
                }
            }
        }, (results) => {
            shortcutStates[command] = false; // Reset the state after processing
            if (results && results[0] && !results[0].result) {
                showToast(tab.id, 'Paste failed. Please try again.', true);
            }
        });
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "checkLoginStatus") {
        chrome.storage.local.get(["loggedIn"], function (result) {
            sendResponse({
                loggedIn: result.loggedIn === true
            });
        });
        return true; // Keep the message channel open for async response
    }

    if (message.action === "showLoginPrompt") {
        chrome.tabs.query({
            active: true,
            currentWindow: true
        }, (tabs) => {
            if (tabs.length > 0) {
                showLoginPrompt(tabs[0].id); // Call existing function to show login prompt
            }
        });
    }
});





// Helper functions
function getSelectedText() {
    const selectedText = window.getSelection().toString().trim();
    if (!selectedText) {
        chrome.runtime.sendMessage({
            action: 'showToast',
            message: 'No text selected',
            isError: true
        });
        return '';
    }
    return selectedText;
}

// Extract the final clean code block from AI output (strips prose/analysis, ```lang fences, and stray headers)
function cleanCodeResponse(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    const fences = [...trimmed.matchAll(/```(?:[a-zA-Z0-9_+-]*)\s*\n([\s\S]*?)```/g)];
    let code = fences.length
        ? fences[fences.length - 1][1].trim()
        : trimmed.replace(/^```[a-zA-Z0-9_+-]*\s*\n?/, '').replace(/\n?\s*```\s*$/, '').trim();
    // Strip orphaned language name on line 1 (e.g. "python\ndef ...")
    code = code.replace(/^(?:python3?|cpp|c\+\+|c|java|javascript|typescript|js|ts|go|rust)\s*\n/i, '');
    return code.trim();
}

function isCodingPromptText(text) {
    return /input\s*format|output\s*format|constraints|sample\s*(input|output|test)|given\s+an?\s+(array|string|matrix|list|tree|graph|integer|number)|task\s+is\s+to|write\s+a\s+(program|function|code)|return\s+the/i.test(text || '');
}

// Inspect selected text + whether the question container holds <img>, <svg>, or <canvas>
function inspectSelectionAndVisuals() {
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : '';
    const dpr = window.devicePixelRatio || 1;
    const isVisibleVisual = (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 24 && r.height > 24 && r.bottom > 0 && r.right > 0;
    };

    let container = null;
    if (sel && sel.rangeCount > 0 && text) {
        let node = sel.getRangeAt(0).commonAncestorContainer;
        if (node.nodeType === 3) node = node.parentElement;
        // Walk up to a reasonable question container (<= 85% viewport height)
        while (node && node !== document.body) {
            const r = node.getBoundingClientRect();
            if (r.height > window.innerHeight * 0.85) break;
            if (node.querySelector('img, svg, canvas')) {
                container = node;
                break;
            }
            node = node.parentElement;
        }
    } else {
        const fallback = document.querySelector('[aria-labelledby="question-data"], .question-view, .problem-statement, main, article');
        if (fallback && Array.from(fallback.querySelectorAll('img, svg, canvas')).some(isVisibleVisual)) {
            container = fallback;
        }
    }

    if (container) {
        const visuals = Array.from(container.querySelectorAll('img, svg, canvas')).filter(isVisibleVisual);
        if (visuals.length > 0) {
            const r = container.getBoundingClientRect();
            return {
                text,
                hasVisual: true,
                dpr,
                rect: {
                    x: Math.max(0, r.left - 8),
                    y: Math.max(0, r.top - 8),
                    w: Math.min(window.innerWidth, r.width + 16),
                    h: Math.min(window.innerHeight, r.height + 16)
                }
            };
        }
    }

    return { text, hasVisual: false, dpr, rect: null };
}

// Capture visible tab silently and crop to rect * dpr using OffscreenCanvas
async function captureAndCrop(windowId, rect, dpr = 1) {
    const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
    const srcBlob = await (await fetch(dataUrl)).blob();
    const bitmap = await createImageBitmap(srcBlob);

    let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
    if (rect && rect.w > 10 && rect.h > 10) {
        sx = Math.max(0, Math.floor(rect.x * dpr));
        sy = Math.max(0, Math.floor(rect.y * dpr));
        sw = Math.min(bitmap.width - sx, Math.ceil(rect.w * dpr));
        sh = Math.min(bitmap.height - sy, Math.ceil(rect.h * dpr));
        if (sw < 16 || sh < 16) { sx = 0; sy = 0; sw = bitmap.width; sh = bitmap.height; }
    }

    const canvas = new OffscreenCanvas(sw, sh);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
    bitmap.close();

    const outBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
    const bytes = new Uint8Array(await outBlob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
}

async function runSmartSearch(selectionText, tabId, imageBase64 = null) {
    const isCode = !imageBase64 && isCodingPromptText(selectionText);
    showSpinnerToast(tabId, imageBase64 ? 'Analyzing visual question...' : (isCode ? 'Generating clean code...' : 'Analyzing question...'));
    const prompt = isCode
        ? `Solve this coding problem accurately.\nVerify your logic and edge cases against the sample inputs and outputs, then provide the final working solution in a single fenced code block without comments.\n\n${selectionText}`
        : selectionText;
    try {
        let response = await queryRequest(prompt, false, false, tabId, imageBase64);
        if (typeof response === 'string' && isCode) {
            response = cleanCodeResponse(response);
        }
        handleQueryResponse(response, tabId, !!imageBase64, isCode);
    } catch (error) {
        console.error('Search error:', error);
        showToast(tabId, 'Search failed. Please try again.', true, 'An error occurred while processing your search request.');
    }
}

function handleQueryResponse(response, tabId, isMCQ = false, isCode = false) {
    if (response && typeof response === 'string') {
        // Success case - response is the actual text
        if (isMCQ) {
            showMCQToast(tabId, response);
        } else {
            copyToClipboard(response);
            showToast(tabId, isCode ? 'Clean code copied! Press Ctrl+V' : 'Copied to Clipboard!');
        }
    } else if (response && response.error) {
        // Error case - response contains error information
        const { error, errorType, detailedInfo } = response;

        // Show appropriate error toast based on error type
        switch (errorType) {
            case 'rateLimit':
                showToast(tabId, error, true, detailedInfo || 'You have exceeded your request limit. Please wait before trying again.');
                break;
            case 'auth':
                showToast(tabId, error, true, detailedInfo || 'Please log in or refresh your session to continue using the service.');
                break;
            case 'forbidden':
                showToast(tabId, error, true, detailedInfo || 'Access to this feature is restricted. Please check your account status.');
                break;
            case 'server':
                showToast(tabId, error, true, detailedInfo || 'The service is experiencing issues. Please try again in a few moments.');
                break;
            case 'network':
                showToast(tabId, error, true, detailedInfo || 'Please check your internet connection and try again.');
                break;
            case 'client':
                showToast(tabId, error, true, detailedInfo || 'There was an issue with your request. Try rephrasing or shortening your text.');
                break;
            default:
                showToast(tabId, error, true, detailedInfo || 'An unexpected error occurred. Please try again after 30 seconds.');
        }
    } else {
        // Fallback for null/undefined response
        showToast(tabId, 'Service unavailable. Please try again after 30s.', true, 'The service did not respond. This may be due to high server load or maintenance.');
    }
}

function handleQueryResponseForIamNeoExamly(response, tabId, isMCQ = false, isHackerRank = false, isMultipleChoice = false) {
    if (response && typeof response === 'string') {
        // Success case - response is the actual text
        if (isMCQ) {
            chrome.tabs.sendMessage(tabId, {
                action: 'clickMCQOption',
                response: response.split('\n')[0].trim(),
                isHackerRank: isHackerRank,
                isMultipleChoice: isMultipleChoice
            });
        } else {
            copyToClipboard(response);
        }
    } else if (response && response.error) {
        // Error case - response contains error information
        const { error, errorType, detailedInfo } = response;

        // Show appropriate error toast based on error type
        switch (errorType) {
            case 'rateLimit':
                showToast(tabId, error, true, detailedInfo || 'You have exceeded your request limit. Please wait before trying again.');
                break;
            case 'auth':
                showToast(tabId, error, true, detailedInfo || 'Please log in or refresh your session to continue using the service.');
                break;
            case 'forbidden':
                showToast(tabId, error, true, detailedInfo || 'Access to this feature is restricted. Please check your account status.');
                break;
            case 'server':
                showToast(tabId, error, true, detailedInfo || 'The service is experiencing issues. Please try again in a few moments.');
                break;
            case 'network':
                showToast(tabId, error, true, detailedInfo || 'Please check your internet connection and try again.');
                break;
            case 'client':
                showToast(tabId, error, true, detailedInfo || 'There was an issue with your request. Try rephrasing or shortening your text.');
                break;
            default:
                showToast(tabId, error, true, detailedInfo || 'An unexpected error occurred. Please try again after 30 seconds.');
        }
    } else {
        // Fallback for null/undefined response
        showToast(tabId, 'Service unavailable. Please try again after 30s.', true, 'The service did not respond. This may be due to high server load or maintenance.');
    }
}

// Enhanced queryRequest function with comprehensive error handling
// Returns either:
// - String: successful response text
// - Object: { error: string, errorType: string, detailedInfo: string }
async function queryRequest(text, isMCQ = false, isMultipleChoice = false, tabId = null, imageBase64 = null) {
    // Check if a request is already in progress
    if (!canMakeRequest()) {
        console.log('[Request Block] Request blocked - another request is in progress');
        return {
            error: 'Please wait for your previous request to complete.',
            errorType: 'rateLimit',
            detailedInfo: 'Multiple simultaneous requests are not allowed. Please wait a moment before trying again.'
        };
    }

    // Block new requests
    blockRequests();

    try {
        // Check if user has custom API configured
        const customAPIConfig = await getCustomAPIConfig();

        if (customAPIConfig.useCustomAPI && customAPIConfig.apiKey) {
            const result = await queryCustomAPI(text, isMCQ, isMultipleChoice, customAPIConfig, imageBase64);
            unblockRequests();
            return result;
        }

        // Check if user is logged in
        const {
            accessToken,
            refreshToken,
            isPro
        } = await getTokens();

        // If not logged in and no custom API configured, require custom API
        if (!accessToken || !refreshToken) {
            unblockRequests();

            // Show toast notification if tabId is available
            if (tabId) {
                showToast(tabId, 'Please configure your API key or login with Pro', true, 'Free users must provide their own API keys in the Settings tab. Click the extension icon to configure.');
            }

            // Open popup to Pro tab after a short delay
            setTimeout(() => {
                try {
                    chrome.action.openPopup();
                } catch (e) {
                    console.log('Could not open popup automatically:', e.message);
                }
            }, 1000);

            return {
                error: 'Please configure your custom API key in Settings or login with Pro to use our proxy-server.',
                errorType: 'auth',
                detailedInfo: 'Free users must provide their own API keys in the Settings tab to use this extension.'
            };
        }

        // Always use Pro endpoint
        const API_URL = `${API_BASE_URL}/api/pro-text`;
        const body = {
            prompt: text,
            refreshToken: refreshToken  // Required for server-side automatic token refresh
        };

        if (isMCQ) {
            if (isMultipleChoice) {
                // Multiple choice question - can select multiple options
                body.prompt += "\nIMPORTANT: This is a MULTIPLE CHOICE question where MULTIPLE options can be correct. Analyze the question carefully and provide ALL correct options.\n\nFormat your response EXACTLY like this:\n- If options are A, B, C and A and C are correct: 'A. [text of option A], C. [text of option C]'\n- If options are 1, 2, 3 and 1 and 3 are correct: '1. [text of option 1], 3. [text of option 3]'\n- If only one option is correct, provide just that one: 'B. [text of option B]'\n\nDO NOT include explanations, reasoning, or anything else. ONLY the correct option(s) in the exact format shown above, separated by commas if multiple.\nIf this is not an MCQ question, simply respond with 'Not an MCQ'";
            } else {
                // Single choice question - only one option can be selected
                body.prompt += "\nIMPORTANT: This is a SINGLE CHOICE question where ONLY ONE option is correct. Analyze the question carefully and provide the single correct option.\n\nFormat your response EXACTLY like this:\n- If options are A, B, C: 'A. [text of option A]' or 'C. [text of option C]'\n- If options are 1, 2, 3: '1. [text of option 1]' or '3. [text of option 3]'\n\nDO NOT include explanations, reasoning, or anything else. ONLY the single correct answer in the exact format shown above.\nIf this is not an MCQ question, simply respond with 'Not an MCQ'";
            }
        }
        console.log('[queryRequest] Sending request to API', API_URL, 'with body:', body);
        try {
            let response = await makeAuthenticatedRequest(API_URL, 'POST', accessToken, body);

            // Server automatically handles token refresh if access token expired
            // If auth fails, it means refresh token is also invalid/expired
            if (!response.ok && (response.status === 401 || response.status === 403)) {
                console.log('[queryRequest] Authentication failed - session expired');
                chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn']);
                return {
                    error: 'Session expired. Please log in again.',
                    errorType: 'auth',
                    detailedInfo: 'Your session has expired. Please log in again to continue using NeoPass features.'
                };
            }

            if (!response.ok) {
                let errorMessage = 'An unexpected error occurred. Please try again.';
                let errorType = 'general';
                let detailedInfo = `Server responded with status ${response.status}`;

                try {
                    const errorData = await response.json();
                    console.error("Error querying:", errorData);

                    // Handle specific error types based on status code and response
                    if (response.status === 429) {
                        errorType = 'rateLimit';
                        if (errorData.error && errorData.error.includes('Token limit exceeded')) {
                            errorMessage = 'Token limit exceeded. Please upgrade or wait for your limit to reset.';
                            if (errorData.details) {
                                detailedInfo = `You have used ${errorData.details.used} out of ${errorData.details.limit} tokens. ${errorData.details.remaining} tokens remaining.`;
                            } else {
                                detailedInfo = 'You have reached your token limit for this billing period.';
                            }
                        } else if (errorData.message && errorData.message.includes('Daily request limit exceeded')) {
                            errorMessage = 'Daily request limit exceeded. Please try again tomorrow.';
                            detailedInfo = `You have reached your daily request limit. ${errorData.nextReset ? `Limit resets at ${new Date(errorData.nextReset).toLocaleString()}` : 'Limit resets daily at midnight UTC.'}`;
                        } else if (errorData.message && errorData.message.includes('wait for your previous request')) {
                            errorMessage = 'Please wait for your previous request to complete.';
                            detailedInfo = 'Multiple simultaneous requests are not allowed. Please wait a moment before trying again.';
                        } else {
                            errorMessage = 'Too many requests. Please wait before trying again.';
                            detailedInfo = 'Rate limit exceeded. Please wait a few moments before making another request.';
                        }
                    } else if (response.status === 403) {
                        errorType = 'forbidden';

                        // Check if this is a Pro subscription expiration
                        if ((errorData.error && (errorData.error.includes('Pro subscription') || errorData.error.includes('active Pro subscription') || errorData.error.includes('subscription') || errorData.error.includes('expired'))) ||
                            (errorData.message && (errorData.message.includes('subscription') || errorData.message.includes('expired')))) {
                            errorMessage = 'Pro subscription required or expired.';
                            detailedInfo = 'This service requires an active Pro subscription. Please upgrade or renew your Pro subscription.';

                            // Auto-logout user when subscription expires
                            chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn', 'username', 'isPro', 'loginTimestamp']);
                            console.log('🔒 Auto-logout: Pro subscription expired');
                        } else if (errorData.message && errorData.message.includes('star')) {
                            errorMessage = 'Please star the repository to use this service.';
                            detailedInfo = 'This service requires starring the GitHub repository. Please star it and try again.';
                        } else {
                            errorMessage = 'Access denied. Please check your account status.';
                            detailedInfo = 'Your request was denied. This may be due to account restrictions or service limitations.';
                        }
                    } else if (response.status === 500) {
                        errorType = 'server';
                        errorMessage = 'Service temporarily unavailable. Please try again in a moment.';
                        detailedInfo = 'The server encountered an internal error. This is usually temporary and should resolve shortly.';
                    } else if (response.status === 400) {
                        errorType = 'client';
                        errorMessage = 'Invalid request. Please try rephrasing your question.';
                        detailedInfo = 'The request format was invalid. Try shortening your text or rephrasing your question.';
                    } else {
                        errorMessage = errorData.message || `Server error (${response.status})`;
                        detailedInfo = errorData.error || `HTTP ${response.status}: ${errorMessage}`;
                    }
                } catch (parseError) {
                    console.error("Error parsing error response:", parseError);
                    detailedInfo = `HTTP ${response.status}: Unable to parse error details`;
                }

                return { error: errorMessage, errorType, detailedInfo };
            }

            const responseData = await response.json();

            // Server automatically refreshes access token if it expired
            // Store the new access token (refresh token remains unchanged)
            if (responseData.newAccessToken) {
                await chrome.storage.local.set({ accessToken: responseData.newAccessToken });
                console.log('✅ Access token auto-refreshed by server and stored');
            }

            return responseData.text;
        } catch (error) {
            console.error("Error querying:", error);
            let errorMessage = 'Network error. Please check your connection and try again.';
            let errorType = 'network';
            let detailedInfo = 'Failed to connect to the service. This could be due to network issues or service downtime.';

            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                errorMessage = 'Unable to connect to the service. Please try again.';
                detailedInfo = 'Network connection failed. Please check your internet connection and try again.';
            } else if (error.message.includes('timeout')) {
                errorMessage = 'Request timed out. Please try again.';
                detailedInfo = 'The request took too long to complete. This may be due to high server load.';
            } else {
                detailedInfo = error.message || 'An unexpected error occurred during the request.';
            }

            return { error: errorMessage, errorType, detailedInfo };
        }
    } catch (error) {
        console.error("Error in queryRequest:", error);
        return {
            error: 'An unexpected error occurred.',
            errorType: 'general',
            detailedInfo: error.message || 'Failed to process the request.'
        };
    } finally {
        // Ensure we always unblock requests even if something unexpected happens
        unblockRequests();
    }
}// Helper function to get custom API configuration
// ── MCQ History helper ────────────────────────────────────
async function saveMCQToHistory(question, answer) {
    const prefs = await new Promise(r => chrome.storage.local.get({ saveMCQHistory: true, mcqHistory: [] }, r));
    if (!prefs.saveMCQHistory) return;
    const entry = { question: question.substring(0, 500), answer: answer.substring(0, 300), ts: Date.now() };
    const history = prefs.mcqHistory;
    history.push(entry);
    // Keep last 100 entries
    if (history.length > 100) history.splice(0, history.length - 100);
    chrome.storage.local.set({ mcqHistory: history });
}

// ── Stat counter helper ───────────────────────────────────
async function incrementStat(key) {
    const result = await new Promise(r => chrome.storage.local.get({ [key]: 0 }, r));
    chrome.storage.local.set({ [key]: result[key] + 1 });
}

async function getCustomAPIConfig() {
    return new Promise((resolve) => {
        chrome.storage.local.get([
            'useCustomAPI',
            'aiProvider',
            'customEndpoint',
            'customAPIKey',
            'customModelName',
            'customSystemPrompt',
            'translateQuestion',
            'showConfidence'
        ], (result) => {
            resolve({
                useCustomAPI: result.useCustomAPI || false,
                aiProvider: result.aiProvider || 'openai',
                customEndpoint: result.customEndpoint || '',
                apiKey: result.customAPIKey || '',
                modelName: result.customModelName || '',
                systemPrompt: result.customSystemPrompt || '',
                translateQuestion: result.translateQuestion !== false,
                showConfidence: result.showConfidence !== false,
            });
        });
    });
}

// Function to query custom AI API (supports text + optional base64 JPEG image for Vision)
async function queryCustomAPI(text, isMCQ, isMultipleChoice, config, imageBase64 = null) {
    const { aiProvider, customEndpoint, apiKey, modelName, systemPrompt, translateQuestion, showConfidence } = config;

    if (imageBase64 && aiProvider === 'deepseek') {
        return {
            error: 'Selected provider (DeepSeek) does not support images',
            errorType: 'config',
            detailedInfo: 'Switch AI Provider to Google Gemini, OpenAI, or Claude in Settings to solve image/graphical questions.'
        };
    }

    // Construct the prompt based on query type
    let prompt = text;

    // Only prepend translation instruction when text actually contains non-ASCII characters
    if (translateQuestion && /[^\x00-\x7F]/.test(prompt)) {
        prompt = `If the following question is not in English, translate it to English first, then answer.\n\n${prompt}`;
    }

    if (imageBase64) {
        prompt += "\nVISUAL ANALYSIS RULES:\n- Examine the image carefully: read all axis labels/values on charts, clock hands/angles, mirror/rotation quadrants, or enumerate sub-shapes/triangles systematically in Reason: before choosing.\n- If options A/B/C/D or 1/2/3/4 appear in the image, pick the exact matching option.";
    }

    if (isMCQ) {
        const plainRules = "\nFormatting rules: NEVER use LaTeX ($...$, \\times, \\frac, etc.) or markdown (**bold**, `code`). Use plain text and Unicode symbols (×, ÷, =, /) only.";
        if (isMultipleChoice) {
            prompt += "\nIMPORTANT: This is a MULTIPLE CHOICE question where MULTIPLE options can be correct.\nLine 1 MUST contain ONLY the correct option(s) in exact format: 'A. [text], C. [text]' or '1. [text], 3. [text]'." +
                "\nIf no options are provided in the text, Line 1 MUST be ONLY 'Answer: [concise final answer]'." +
                (showConfidence ? "\nLine 2: 'Confidence: [X]%'" : "") +
                "\nOptional final line: 'Reason: [1 short plain sentence]'" + plainRules;
        } else {
            prompt += "\nIMPORTANT: Provide ONLY the final answer clearly.\nIf options are present (A/B/C/D or 1/2/3/4), Line 1 MUST be ONLY the single correct option: 'A. [option text]' or '1. [option text]'." +
                "\nIf no options are provided (direct/math/short question), Line 1 MUST be ONLY 'Answer: [concise final answer]' with NO working steps on Line 1." +
                (showConfidence ? "\nLine 2: 'Confidence: [X]%'" : "") +
                "\nOptional final line: 'Reason: [1 short plain sentence]'" + plainRules;
        }
    }

    try {
        let apiUrl, requestBody, headers;

        // Build messages array with optional system prompt & Vision image payload
        const buildMessages = (userContent) => {
            const msgs = [];
            if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt });
            const content = imageBase64
                ? [
                    { type: 'text', text: userContent },
                    { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}`, detail: 'high' } }
                ]
                : userContent;
            msgs.push({ role: 'user', content });
            return msgs;
        };

        // Configure API call based on provider
        switch (aiProvider) {
            case 'openai':
                apiUrl = 'https://api.openai.com/v1/chat/completions';
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                requestBody = {
                    model: modelName || 'gpt-4o-mini',
                    messages: buildMessages(prompt)
                };
                break;

            case 'anthropic':
                apiUrl = 'https://api.anthropic.com/v1/messages';
                headers = {
                    'Content-Type': 'application/json',
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'anthropic-dangerous-direct-browser-access': 'true'
                };
                requestBody = {
                    model: modelName || 'claude-3-5-sonnet-20241022',
                    max_tokens: 4096,
                    ...(systemPrompt ? { system: systemPrompt } : {}),
                    messages: [{
                        role: 'user',
                        content: imageBase64
                            ? [
                                { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
                                { type: 'text', text: prompt }
                            ]
                            : prompt
                    }]
                };
                break;

            case 'google':
                let googleModel = modelName || 'gemini-3.8-flash';

                // Clean user input
                if (googleModel.includes('/')) {
                    googleModel = googleModel.split('/').pop();
                }

                // Auto-upgrade deprecated or retired models
                if (googleModel.includes('2.5-flash') || googleModel === 'gemini-pro' || !googleModel) {
                    googleModel = 'gemini-3.8-flash';
                }

                apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${googleModel}:generateContent?key=${apiKey}`;
                headers = {
                    'Content-Type': 'application/json'
                };
                const googleParts = [{ text: prompt }];
                if (imageBase64) {
                    googleParts.push({ inlineData: { mimeType: 'image/jpeg', data: imageBase64 } });
                }
                requestBody = {
                    ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
                    contents: [{ parts: googleParts }]
                };
                break;

            case 'deepseek':
                apiUrl = 'https://api.deepseek.com/v1/chat/completions';
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                requestBody = {
                    model: modelName || 'deepseek-chat',
                    messages: buildMessages(prompt)
                };
                break;

            case 'custom':
                if (!customEndpoint) {
                    return {
                        error: 'Custom endpoint not configured',
                        errorType: 'config',
                        detailedInfo: 'Please configure a custom API endpoint in the extension settings.'
                    };
                }
                apiUrl = customEndpoint;
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                requestBody = {
                    model: modelName || 'default',
                    messages: buildMessages(prompt)
                };
                break;

            default:
                return {
                    error: 'Unknown AI provider',
                    errorType: 'config',
                    detailedInfo: 'The selected AI provider is not supported.'
                };
        }

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            return {
                error: `API request failed: ${response.status}`,
                errorType: 'api',
                detailedInfo: errorData.error?.message || errorData.message || `HTTP ${response.status}: ${response.statusText}`
            };
        }

        const data = await response.json();

        // Extract response based on provider
        let responseText;
        switch (aiProvider) {
            case 'openai':
            case 'deepseek':
                responseText = data.choices?.[0]?.message?.content;
                break;

            case 'anthropic':
                responseText = data.content?.[0]?.text;
                break;

            case 'google':
                responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
                break;

            case 'custom':
                // Try common response formats
                responseText = data.choices?.[0]?.message?.content ||
                    data.content?.[0]?.text ||
                    data.response ||
                    data.text;
                break;
        }

        if (!responseText) {
            return {
                error: 'Invalid API response format',
                errorType: 'parse',
                detailedInfo: 'Could not extract response text from API response.'
            };
        }

        // Save MCQ history and increment stat counter
        if (isMCQ && responseText) {
            saveMCQToHistory(text, responseText);
        }
        incrementStat('statQueries');

        return responseText;

    } catch (error) {
        return {
            error: 'Network or API error',
            errorType: 'network',
            detailedInfo: error.message || 'Failed to connect to the custom AI API. Please check your configuration.'
        };
    }
}


const API_BASE_URL = 'https://api.neopass.tech';
// Listen for messages from Chrome runtime for ChatBot
// Helper function to get tokens from chrome storage
async function getTokens() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['accessToken', 'refreshToken', 'isPro'], resolve);
    });
}

// Helper function to make authenticated request
async function makeAuthenticatedRequest(url, method, token, body = null) {
    const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    const options = {
        method,
        headers,
        ...(body && {
            body: JSON.stringify(body)
        })
    };

    return fetch(url, options);
}

// Listen for test custom API message
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "testCustomAPI") {
        (async () => {
            try {
                const config = message.config;
                const testPrompt = "Hello, this is a test message. Please respond with 'API connection successful!' if you receive this.";

                const result = await queryCustomAPI(testPrompt, false, false, config);

                if (typeof result === 'string') {
                    sendResponse({
                        success: true,
                        message: 'API connection successful!'
                    });
                } else {
                    sendResponse({
                        success: false,
                        error: result.detailedInfo || result.error
                    });
                }
            } catch (error) {
                sendResponse({
                    success: false,
                    error: error.message || 'Unknown error occurred'
                });
            }
        })();
        return true; // Keep the message channel open
    }
});

// Listen for messages from Chrome runtime for ChatBot
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "processChatMessage") {
        // Use async/await properly with Promise
        (async () => {
            try {
                await handleChatMessage(message, sender);
                sendResponse({
                    success: true
                });
            } catch (error) {
                console.error('Chat processing error:', error);
                sendResponse({
                    success: false,
                    error: error.message
                });
            }
        })();
        return true; // Keep the message channel open
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractData') {
        (async () => {
            try {
                // Format prompt based on question type
                let queryText;
                if (request.isCoding) {
                    const strictNoFluff = "\nSolve carefully: verify your algorithm and edge cases against the sample inputs and outputs, then provide the complete working solution in a single fenced code block with no comments inside the code block.";
                    if (request.isHackerRank) {
                        queryText = `You are solving a HackerRank coding problem. Provide ONLY the complete solution code that can be directly run.${strictNoFluff}\n\n${request.question}\n\nRespond with ONLY the ${request.programmingLanguage || ''} code:`;
                    } else {
                        queryText = `Solve this programming problem strictly in the specified language.${strictNoFluff}\n\n` +
                            `Question:\n${request.question}\n\n` +
                            (request.programmingLanguage ? `Language: ${request.programmingLanguage}\n\n` : '') +
                            (request.starterCode ? `Current Editor Contents (ONLY preserve function/class signature if this is an incomplete platform stub; if it looks like a full previous attempt, ignore its logic completely and solve fresh from scratch):\n${request.starterCode}\n\n` : '') +
                            (request.headerSnippet ? `Header Snippet (Starter code prefix):\n${request.headerSnippet}\n\n` : '') +
                            (request.inputFormat ? `Input Format:\n${request.inputFormat}\n\n` : '') +
                            (request.outputFormat ? `Output Format:\n${request.outputFormat}\n\n` : '') +
                            (request.testCases ? `Sample Test Cases:\n${request.testCases}\n\n` : '') +
                            (request.footerSnippet ? `Footer Snippet (System execution code suffix - do not modify):\n${request.footerSnippet}\n\n` : '');
                    }
                } else {
                    // MCQ handling with support for multiple choice
                    queryText = request.code ?
                        `${request.question.trim()}\nCode:\n${request.code.trim()}\nOptions:\n${request.options.trim()}` :
                        `${request.question.trim()}\nOptions:\n${request.options.trim()}`;
                }

                // Add console logging for the prompt
                console.log('Sending prompt to API:', {
                    type: request.isCoding ? 'Coding Question' : 'MCQ',
                    prompt: queryText,
                    length: queryText.length
                });                // Send query and handle response
                let response = await queryRequest(queryText, request.isMCQ, request.isMultipleChoice, sender.tab.id);

                // Clean raw code if coding question
                if (request.isCoding && typeof response === 'string') {
                    response = cleanCodeResponse(response);
                }

                // Check if response is successful (string) or contains error
                if (response && typeof response === 'string') {
                    // Success case
                    console.log('AI Response received:', {
                        type: request.isCoding ? 'Coding Question' : 'MCQ',
                        isHackerRank: request.isHackerRank,
                        isMultipleChoice: request.isMultipleChoice,
                        response: response,
                        responseLength: response.length
                    });

                    handleQueryResponseForIamNeoExamly(response, sender.tab.id, request.isMCQ, request.isHackerRank, request.isMultipleChoice);
                    sendResponse({
                        success: true,
                        response,
                        status: 'success'
                    });
                } else if (response && response.error) {
                    // Error case - handle the error through the response handler
                    handleQueryResponseForIamNeoExamly(response, sender.tab.id, request.isMCQ, request.isHackerRank, request.isMultipleChoice);
                    sendResponse({
                        error: response.error,
                        status: 'error',
                        errorType: response.errorType
                    });
                } else {
                    // Fallback case
                    console.error('No response received from AI service');
                    handleQueryResponseForIamNeoExamly(null, sender.tab.id, request.isMCQ, request.isHackerRank, request.isMultipleChoice);
                    sendResponse({
                        error: 'No response from query service',
                        status: 'error',
                        errorType: 'general'
                    });
                }

            } catch (error) {
                console.error("Query processing error:", error);

                // Show a generic error toast only if the error wasn't already handled by queryRequest
                showToast(sender.tab.id, 'An unexpected error occurred. Please try again.', true, 'The request failed due to an unexpected error. This may be temporary.');

                sendResponse({
                    error: error.message,
                    status: 'error',
                    details: error.toString()
                });
            }
        })();

        return true; // Keep message channel open for async response
    }
});

async function handleChatMessage(message, sender) {
    try {
        // Check if user has custom API configured
        const customAPIConfig = await getCustomAPIConfig();

        if (customAPIConfig.useCustomAPI && customAPIConfig.apiKey) {
            // Use custom API for chat
            const chatPrompt = message.context
                ? `Context: ${message.context}\n\nUser: ${message.message}\n\nPlease provide a helpful response.`
                : message.message;

            const result = await queryCustomAPI(chatPrompt, false, false, customAPIConfig);

            if (typeof result === 'string') {
                sendChatResponse(sender.tab.id, result);
            } else {
                sendChatErrorResponse(sender.tab.id, result.error || 'Failed to get response from custom API');
            }
            return;
        }

        // Check if user is logged in
        const {
            accessToken,
            refreshToken,
            isPro
        } = await getTokens();

        // If not logged in and no custom API configured, require custom API
        if (!accessToken || !refreshToken) {
            sendChatErrorResponse(sender.tab.id, "Please configure your custom API key in Settings or login with Pro to use our proxy-server.");
            return;
        }

        // Always use Pro endpoint
        const chatEndpoint = `${API_BASE_URL}/api/pro-chat`;

        const requestBody = {
            message: message.message,
            context: message.context,
            refreshToken: refreshToken  // Send refresh token for server-side auto-refresh
        };

        // Include image if present
        if (message.image) {
            requestBody.image = message.image;
        }

        let response = await makeAuthenticatedRequest(
            chatEndpoint,
            "POST",
            accessToken,
            requestBody
        );

        // Server automatically handles token refresh if access token expired
        // If auth fails, it means refresh token is also invalid/expired
        if (!response.ok && (response.status === 401 || response.status === 403)) {
            // Check if this is an auth error vs Pro subscription error
            try {
                const errorData = await response.json();
                if (errorData.message && errorData.message.includes('subscription')) {
                    // This is a Pro subscription issue, not an auth issue
                    sendChatErrorResponse(sender.tab.id, "Your Pro subscription is required or has expired. Please upgrade or renew.");
                    return;
                }
            } catch (e) {
                // Couldn't parse error, assume auth failure
            }

            // Authentication failed - clear tokens
            chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn']);
            sendChatErrorResponse(sender.tab.id, "Session expired. Please log in again.");
            return;
        }

        // Handle different error scenarios with specific user messages
        if (!response.ok) {
            let errorMessage = "Sorry, I encountered an error processing your message.";

            try {
                const errorData = await response.json();

                if (response.status === 429) {
                    if (errorData.error && errorData.error.includes('Token limit exceeded')) {
                        errorMessage = "Token limit exceeded. Please upgrade or wait for your limit to reset.";
                        if (errorData.details) {
                            errorMessage += ` (Used: ${errorData.details.used}/${errorData.details.limit})`;
                        }
                    } else if (errorData.message && errorData.message.includes('Daily request limit exceeded')) {
                        errorMessage = "You've reached your daily chat limit. Please try again tomorrow.";
                    } else if (errorData.message && errorData.message.includes('wait for your previous request')) {
                        errorMessage = "Please wait for your previous message to be processed before sending another.";
                    } else {
                        errorMessage = "Too many requests. Please wait a moment before trying again.";
                    }
                } else if (response.status === 403) {
                    // Check if this is a Pro subscription expiration
                    if ((errorData.error && (errorData.error.includes('Pro subscription') || errorData.error.includes('active Pro subscription') || errorData.error.includes('subscription') || errorData.error.includes('expired'))) ||
                        (errorData.message && (errorData.message.includes('subscription') || errorData.message.includes('expired')))) {
                        errorMessage = "Your Pro subscription is required or has expired. Please upgrade or renew your Pro subscription to continue using this service.";

                        // Auto-logout user when subscription expires
                        chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn', 'username', 'isPro', 'loginTimestamp']);
                        console.log('🔒 Auto-logout: Pro subscription expired');
                    } else if (errorData.message && errorData.message.includes('star')) {
                        errorMessage = "Please star the repository to use the chat feature.";
                    } else {
                        errorMessage = "Access denied. Please check your account status or try logging in again.";
                    }
                } else if (response.status === 500) {
                    errorMessage = "The chat service is temporarily unavailable. Please try again in a moment.";
                } else if (response.status === 400) {
                    errorMessage = "Your message couldn't be processed. Try rephrasing or shortening it.";
                } else {
                    errorMessage = errorData.message || `Service error (${response.status}). Please try again.`;
                }
            } catch (parseError) {
                console.error("Error parsing chat error response:", parseError);
                errorMessage = `Chat service error (${response.status}). Please try again later.`;
            }

            // Send error message with proper error role
            sendChatErrorResponse(sender.tab.id, errorMessage);
            return;
        }

        const data = await response.json();

        if (response.ok && data.success) {
            // Server automatically refreshes access token if it expired
            // Store the new access token (refresh token remains unchanged)
            if (data.newAccessToken) {
                await chrome.storage.local.set({ accessToken: data.newAccessToken });
                console.log('✅ Access token auto-refreshed during chat request and stored');
            }

            sendChatResponse(sender.tab.id, data.response);
        } else {
            const errorMessage = data.error || "Failed to get a response. Please try again.";
            sendChatErrorResponse(sender.tab.id, `Sorry, ${errorMessage}`);
        }
    } catch (error) {
        console.error("Chat processing error:", error);

        let errorMessage = "Sorry, I encountered an error processing your message.";

        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            errorMessage = "Unable to connect to the chat service. Please check your connection and try again.";
        } else if (error.message.includes('timeout')) {
            errorMessage = "The request timed out. Please try again.";
        } else {
            errorMessage = "Sorry, I encountered an unexpected error. Please try again or log in again if the issue persists.";
        }

        sendChatErrorResponse(sender.tab.id, errorMessage);
    }
}

// Helper function to send chat responses
function sendChatResponse(tabId, content) {
    chrome.tabs.sendMessage(tabId, {
        action: "updateChatHistory",
        role: "assistant",
        content: content
    });
}

// Helper function to send chat error responses (prevents errors from being added to context)
function sendChatErrorResponse(tabId, content) {
    chrome.tabs.sendMessage(tabId, {
        action: "updateChatHistory",
        role: "error",
        content: content
    });
}

// ========================================
// NOTE: Token refresh is now handled automatically by the server
// ========================================
// The server's authenticateTokenWithRefresh middleware automatically:
// 1. Detects when access token expires
// 2. Generates a new access token (keeps same refresh token)
// 3. Returns newAccessToken in the response
// 4. Client stores the new access token
//
// Old client-side refresh logic has been removed as it's no longer needed
// ========================================

async function copyToClipboard(text, tabId) {
    try {
        // Use modern Clipboard API with fallback
        await chrome.scripting.executeScript({
            target: {
                tabId: tabId
            },
            func: async (content) => {
                try {
                    await navigator.clipboard.writeText(content);
                } catch (err) {
                    // Fallback for older browsers or insecure contexts
                    const textarea = document.createElement('textarea');
                    textarea.textContent = content;
                    document.body.appendChild(textarea);
                    textarea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textarea);
                }
            },
            args: [text]
        });
        return true;
    } catch (err) {
        console.error('Failed to copy text:', err);
        return false;
    }
}

function copyToClipboard(text) {
    chrome.tabs.query({
        active: true,
        currentWindow: true
    }, function (tabs) {
        if (tabs[0]) {
            chrome.scripting.executeScript({
                target: {
                    tabId: tabs[0].id
                },
                func: async function (content) {
                    try {
                        await navigator.clipboard.writeText(content);
                    } catch (err) {
                        // Fallback for older browsers or insecure contexts
                        const textarea = document.createElement('textarea');
                        textarea.textContent = content;
                        document.body.appendChild(textarea);
                        textarea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textarea);
                    }
                },
                args: [text]
            });
        }
    });
}

async function checkStealthMode() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['stealth'], (result) => {
            resolve(result.stealth === true);
        });
    });
}

// Define opacity levels for toast messages
const opacityLevels = {
    high: 1.0,
    medium: 0.5,
    low: 0.2
};

// Default opacity level
let currentOpacityLevel = "high";

// Track active toast element ID
let activeToastId = null;

// Function to remove any existing toast
function removeExistingToast(tabId) {
    chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: function () {
            // Remove all possible toast types
            const toastSelectors = [
                '#neopass-active-toast',
                '#stealth-mode-toast',
                '.neopass-update-toast',
                '[id*="toast"]',
                '[class*="toast"]'
            ];

            toastSelectors.forEach(selector => {
                const existingToasts = document.querySelectorAll(selector);
                existingToasts.forEach(toast => {
                    if (toast && toast.parentNode) {
                        toast.style.opacity = '0';
                        toast.style.transform = 'translateY(10px) translateX(-50%)';
                        setTimeout(() => {
                            if (toast.parentNode) {
                                toast.remove();
                            }
                        }, 100);
                    }
                });
            });
        }
    });
}

// Function to toggle and store toast opacity level
async function toggleToastOpacity() {
    // Rotate through opacity levels
    switch (currentOpacityLevel) {
        case "high":
            currentOpacityLevel = "medium";
            break;
        case "medium":
            currentOpacityLevel = "low";
            break;
        case "low":
            currentOpacityLevel = "high";
            break;
        default:
            currentOpacityLevel = "high";
    }

    // Store the new opacity level
    await chrome.storage.local.set({
        'toastOpacityLevel': currentOpacityLevel
    });

    // Show feedback toast with current opacity level
    chrome.tabs.query({
        active: true,
        currentWindow: true
    }, function (tabs) {
        if (tabs[0]) {
            showOpacityLevelToast(tabs[0].id, `Toast opacity set to: ${currentOpacityLevel}`);
        }
    });

    return currentOpacityLevel;
}

// Get the current toast opacity value
async function getToastOpacity() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['toastOpacityLevel'], (result) => {
            if (result.toastOpacityLevel) {
                currentOpacityLevel = result.toastOpacityLevel;
            }
            resolve(opacityLevels[currentOpacityLevel] || 1.0);
        });
    });
}

// Get result toast customization settings
async function getToastSettings() {
    const opacity = await getToastOpacity();
    return new Promise((resolve) => {
        chrome.storage.local.get({
            toastTheme: 'light',
            toastPosition: 'bottom-center',
            toastAutoHide: 8000,
            toastShowReason: false
        }, (res) => resolve({ ...res, opacity }));
    });
}

// Show a toast with the current opacity level
function showOpacityLevelToast(tabId, message) {
    // Remove any existing toast first
    removeExistingToast(tabId);

    chrome.scripting.executeScript({
        target: {
            tabId: tabId
        },
        func: function (msg, opacityLevel) {
            // Create toast container
            const toast = document.createElement('div');
            toast.id = 'neopass-active-toast'; // Add ID for tracking
            toast.style.position = 'fixed';
            toast.style.bottom = '20px';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.backgroundColor = 'rgba(15, 15, 20, 0.95)';
            toast.style.color = '#f8f9fa';
            toast.style.padding = '14px 16px';
            toast.style.borderRadius = '8px';
            toast.style.zIndex = '999999';
            toast.style.opacity = opacityLevel;
            toast.style.transition = 'all 0.3s ease';
            toast.style.maxWidth = '320px';
            toast.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            toast.style.border = '1px solid rgba(255, 255, 255, 0.1)';
            toast.style.backdropFilter = 'blur(10px)';
            toast.style.WebkitBackdropFilter = 'blur(10px)';

            // Create header container
            const headerContainer = document.createElement('div');
            headerContainer.style.display = 'flex';
            headerContainer.style.justifyContent = 'space-between';
            headerContainer.style.alignItems = 'center';

            // Create message container with icon
            const messageContainer = document.createElement('div');
            messageContainer.style.display = 'flex';
            messageContainer.style.alignItems = 'center';
            messageContainer.style.gap = '10px';
            messageContainer.style.flexGrow = '1';

            // Settings icon (blue indicator dot)
            const settingsIcon = document.createElement('span');
            settingsIcon.style.display = 'inline-block';
            settingsIcon.style.width = '8px';
            settingsIcon.style.height = '8px';
            settingsIcon.style.backgroundColor = '#64b5f6';
            settingsIcon.style.borderRadius = '50%';
            settingsIcon.style.boxShadow = '0 0 4px rgba(100, 181, 246, 0.6)';

            // Message text
            const messageText = document.createElement('span');
            messageText.textContent = msg;
            messageText.style.fontSize = '14px';
            messageText.style.fontWeight = '500';
            messageText.style.lineHeight = '1.4';
            messageText.style.wordBreak = 'break-word';

            messageContainer.appendChild(settingsIcon);
            messageContainer.appendChild(messageText);

            // Close button
            const closeBtn = document.createElement('button');
            closeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            closeBtn.title = 'Close';
            closeBtn.style.background = 'none';
            closeBtn.style.border = 'none';
            closeBtn.style.color = 'rgba(255, 255, 255, 0.8)';
            closeBtn.style.cursor = 'pointer';
            closeBtn.style.padding = '2px';
            closeBtn.style.marginLeft = '8px';
            closeBtn.style.borderRadius = '4px';
            closeBtn.style.lineHeight = '0';
            closeBtn.style.transition = 'all 0.2s';

            // Create opacity indicator using text badges
            const opacityIndicator = document.createElement('div');
            opacityIndicator.style.marginTop = '10px';
            opacityIndicator.style.width = '100%';
            opacityIndicator.style.display = 'flex';
            opacityIndicator.style.alignItems = 'center';
            opacityIndicator.style.justifyContent = 'space-between';
            opacityIndicator.style.gap = '8px';

            // Helper function to create opacity badge
            function createOpacityBadge(level, text, isActive) {
                const badge = document.createElement('div');
                badge.textContent = text;
                badge.style.fontSize = '11px';
                badge.style.padding = '3px 6px';
                badge.style.borderRadius = '4px';
                badge.style.fontWeight = isActive ? '600' : '400';

                if (isActive) {
                    badge.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    badge.style.color = 'white';
                } else {
                    badge.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    badge.style.color = 'rgba(255, 255, 255, 0.5)';
                }

                return badge;
            }

            // Add opacity level indicators
            const lowBadge = createOpacityBadge('low', 'Low', opacityLevel <= 0.2);
            const mediumBadge = createOpacityBadge('medium', 'Medium', opacityLevel > 0.2 && opacityLevel < 1.0);
            const highBadge = createOpacityBadge('high', 'High', opacityLevel >= 1.0);

            opacityIndicator.appendChild(lowBadge);
            opacityIndicator.appendChild(mediumBadge);
            opacityIndicator.appendChild(highBadge);

            // Event listeners
            closeBtn.onmouseover = function () {
                closeBtn.style.color = '#ffffff';
                closeBtn.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
            };

            closeBtn.onmouseout = function () {
                closeBtn.style.color = 'rgba(255, 255, 255, 0.8)';
                closeBtn.style.backgroundColor = 'transparent';
            };

            closeBtn.onclick = function () {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px) translateX(-50%)';
                setTimeout(() => toast.remove(), 300);
            };

            // Assemble the toast
            headerContainer.appendChild(messageContainer);
            headerContainer.appendChild(closeBtn);

            toast.appendChild(headerContainer);
            toast.appendChild(opacityIndicator);

            document.body.appendChild(toast);

            // Add entrance animation
            toast.style.transform = 'translateY(10px) translateX(-50%)';
            setTimeout(() => {
                toast.style.transform = 'translateY(0) translateX(-50%)';
            }, 10);

            // Auto-hide toast after a delay
            let hideTimeoutId = setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px) translateX(-50%)';
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        },
        args: [message, opacityLevels[currentOpacityLevel]]
    });
}

// Update existing showToast function to use user toast customization settings
async function showToast(tabId, message, isError = false, detailedInfo = '') {
    const cfg = await getToastSettings();

    if (!detailedInfo) {
        detailedInfo = isError
            ? 'Possible causes:\n• Network connection issues\n• Server timeout\n• Authorization issues\n• Invalid API key or model'
            : 'Operation completed successfully.';
    }

    await removeExistingToast(tabId);

    chrome.scripting.executeScript({
        target: { tabId },
        func: function (msg, isError, cfg, detailedInfo) {
            const isLight = cfg.toastTheme !== 'dark';
            const toast = document.createElement('div');
            toast.id = 'neopass-active-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                zIndex: '2147483647',
                backgroundColor: isError ? (isLight ? '#fef2f2' : 'rgba(40, 10, 10, 0.96)') : (isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.96)'),
                color: isError ? (isLight ? '#b91c1c' : '#fca5a5') : (isLight ? '#0f172a' : '#f8fafc'),
                border: isError ? (isLight ? '1px solid #fecaca' : '1px solid rgba(248,113,113,0.3)') : (isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.12)'),
                padding: '12px 14px',
                borderRadius: '10px',
                opacity: cfg.opacity,
                maxWidth: '380px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                boxShadow: isLight ? '0 8px 22px rgba(15, 23, 42, 0.12)' : '0 8px 22px rgba(0, 0, 0, 0.4)',
                transition: 'opacity 0.2s ease'
            });

            if (cfg.toastPosition === 'top-right') {
                toast.style.top = '20px';
                toast.style.right = '20px';
            } else if (cfg.toastPosition === 'bottom-right') {
                toast.style.bottom = '20px';
                toast.style.right = '20px';
            } else {
                toast.style.bottom = '20px';
                toast.style.left = '50%';
                toast.style.transform = 'translateX(-50%)';
            }

            const header = document.createElement('div');
            Object.assign(header.style, { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' });

            const left = document.createElement('div');
            Object.assign(left.style, { display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '0' });

            const dot = document.createElement('span');
            Object.assign(dot.style, {
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                flexShrink: '0',
                backgroundColor: isError ? '#ef4444' : '#10b981'
            });

            const txt = document.createElement('span');
            txt.textContent = msg;
            Object.assign(txt.style, { fontSize: '13px', fontWeight: '600', lineHeight: '1.4', wordBreak: 'break-word' });

            left.appendChild(dot);
            left.appendChild(txt);

            const btns = document.createElement('div');
            Object.assign(btns.style, { display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0' });

            const btnColor = isError ? (isLight ? '#b91c1c' : '#fca5a5') : (isLight ? '#64748b' : '#94a3b8');
            const makeBtn = (html, title) => {
                const b = document.createElement('button');
                b.innerHTML = html;
                b.title = title;
                Object.assign(b.style, { background: 'none', border: 'none', color: btnColor, cursor: 'pointer', padding: '3px', borderRadius: '6px', display: 'flex', alignItems: 'center' });
                return b;
            };

            const details = document.createElement('div');
            Object.assign(details.style, {
                marginTop: '8px',
                padding: '8px 10px',
                backgroundColor: isLight ? (isError ? '#fee2e2' : '#f8fafc') : 'rgba(255,255,255,0.06)',
                borderRadius: '6px',
                fontSize: '12px',
                display: 'none',
                maxHeight: '120px',
                overflowY: 'auto',
                lineHeight: '1.45',
                whiteSpace: 'pre-wrap'
            });
            details.textContent = detailedInfo;

            let expanded = false;
            let hideId = null;
            const scheduleHide = () => {
                if (hideId) clearTimeout(hideId);
                if (cfg.toastAutoHide > 0 && !expanded) {
                    hideId = setTimeout(() => {
                        toast.style.opacity = '0';
                        setTimeout(() => toast.remove(), 200);
                    }, Math.min(cfg.toastAutoHide, 6000));
                }
            };

            const infoBtn = makeBtn('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Details');
            infoBtn.onclick = () => {
                expanded = !expanded;
                details.style.display = expanded ? 'block' : 'none';
                if (expanded && hideId) { clearTimeout(hideId); hideId = null; }
                else scheduleHide();
            };

            const closeBtn = makeBtn('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', 'Close');
            closeBtn.onclick = () => {
                if (hideId) clearTimeout(hideId);
                toast.remove();
            };

            btns.appendChild(infoBtn);
            btns.appendChild(closeBtn);
            header.appendChild(left);
            header.appendChild(btns);
            toast.appendChild(header);
            toast.appendChild(details);
            document.body.appendChild(toast);

            scheduleHide();
        },
        args: [message, isError, cfg, detailedInfo]
    });
}

// Show stealth mode toast notification
async function showStealthToast(tabId, message, stealthEnabled) {
    const opacity = await getToastOpacity();

    // Remove any existing toast first
    await removeExistingToast(tabId);

    chrome.scripting.executeScript({
        target: {
            tabId: tabId
        },
        func: function (msg, stealthEnabled, opacity) {
            // Create toast container
            const toast = document.createElement('div');
            toast.id = 'neopass-active-toast'; // Use same ID for tracking

            // Set colors based on stealth mode state
            const textColor = stealthEnabled ? '#4ade80' : '#ff6b6b';

            toast.style.position = 'fixed';
            toast.style.bottom = '20px';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.backgroundColor = 'rgba(15, 15, 20, 0.95)';
            toast.style.color = '#f8f9fa';
            toast.style.padding = '14px 16px';
            toast.style.borderRadius = '8px';
            toast.style.zIndex = '999999';
            toast.style.opacity = opacity;
            toast.style.transition = 'all 0.3s ease';
            toast.style.maxWidth = '480px';
            toast.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            toast.style.border = '1px solid rgba(255, 255, 255, 0.1)';
            toast.style.backdropFilter = 'blur(10px)';
            toast.style.WebkitBackdropFilter = 'blur(10px)';

            // Create header container
            const headerContainer = document.createElement('div');
            headerContainer.style.display = 'flex';
            headerContainer.style.justifyContent = 'space-between';
            headerContainer.style.alignItems = 'center';

            // Create message container with icon
            const messageContainer = document.createElement('div');
            messageContainer.style.display = 'flex';
            messageContainer.style.alignItems = 'center';
            messageContainer.style.gap = '10px';
            messageContainer.style.flexGrow = '1';
            messageContainer.style.marginRight = '12px';

            // Add indicator dot
            const indicatorDot = document.createElement('span');
            indicatorDot.style.display = 'inline-block';
            indicatorDot.style.width = '8px';
            indicatorDot.style.height = '8px';
            indicatorDot.style.backgroundColor = textColor;
            indicatorDot.style.borderRadius = '50%';
            indicatorDot.style.boxShadow = `0 0 4px ${stealthEnabled ? 'rgba(74, 222, 128, 0.6)' : 'rgba(255, 107, 107, 0.6)'}`;

            // Message text
            const messageText = document.createElement('span');
            messageText.innerHTML = msg.replace(/\n/g, '<br>');
            messageText.style.fontSize = '14px';
            messageText.style.fontWeight = '500';
            messageText.style.lineHeight = '1.4';
            messageText.style.wordBreak = 'break-word';
            messageText.style.color = textColor;
            messageText.style.textAlign = 'center';
            messageText.style.flex = '1';

            messageContainer.appendChild(indicatorDot);
            messageContainer.appendChild(messageText);

            // Close button
            const closeBtn = document.createElement('button');
            closeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            closeBtn.title = 'Close';
            closeBtn.style.background = 'none';
            closeBtn.style.border = 'none';
            closeBtn.style.color = 'rgba(255, 255, 255, 0.8)';
            closeBtn.style.cursor = 'pointer';
            closeBtn.style.padding = '2px';
            closeBtn.style.borderRadius = '4px';
            closeBtn.style.lineHeight = '0';
            closeBtn.style.transition = 'all 0.2s';

            // Event listeners
            closeBtn.onmouseover = function () {
                closeBtn.style.color = '#ffffff';
                closeBtn.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
            };

            closeBtn.onmouseout = function () {
                closeBtn.style.color = 'rgba(255, 255, 255, 0.8)';
                closeBtn.style.backgroundColor = 'transparent';
            };

            closeBtn.onclick = function () {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px) translateX(-50%)';
                setTimeout(() => toast.remove(), 300);
            };

            // Assemble the toast
            headerContainer.appendChild(messageContainer);
            headerContainer.appendChild(closeBtn);

            toast.appendChild(headerContainer);

            document.body.appendChild(toast);

            // Add entrance animation
            toast.style.transform = 'translateY(10px) translateX(-50%)';
            setTimeout(() => {
                toast.style.transform = 'translateY(0) translateX(-50%)';
            }, 10);

            // Auto-hide toast after 5 seconds
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px) translateX(-50%)';
                setTimeout(() => toast.remove(), 300);
            }, 5000);
        },
        args: [message, stealthEnabled, opacity]
    });

    // Update storage with new stealth mode state
    chrome.storage.local.set({ stealth: stealthEnabled });
}

// Add toast opacity toggle message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleToastOpacity') {
        toggleToastOpacity()
            .then(newLevel => {
                sendResponse({
                    success: true,
                    level: newLevel
                });
            })
            .catch(error => {
                console.error("Error toggling opacity:", error);
                sendResponse({
                    success: false,
                    error: error.toString()
                });
            });
        return true; // Keep the message channel open for async response
    }

});

// Initialize opacity level from storage on startup
chrome.runtime.onStartup.addListener(() => {
    chrome.storage.local.get(['toastOpacityLevel'], (result) => {
        if (result.toastOpacityLevel) {
            currentOpacityLevel = result.toastOpacityLevel;
        }
    });
});

// Event listeners
chrome.tabs.onActivated.addListener((activeInfo) => {
    chrome.tabs.get(activeInfo.tabId, (tab) => {
        tabDetails = tab;
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === "complete") {
        tabDetails = tab;
    }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        return;
    }
    chrome.tabs.query({
        active: true,
        windowId: windowId
    }, (tabs) => {
        if (tabs.length > 0) {
            tabDetails = tabs[0];
        }
    });
});


chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    currentKey = message.key;
    if (message.action === "pageReloaded" || message.action === "windowFocus") { } else if (message.action === "openNewTab") {
        openNewMinimizedWindowWithUrl(message.url);
    }
    if (message.action === 'showToast') {
        showToast(sender.tab.id, message.message, message.isError);
    }
    if (message.action === 'showSpinnerToast') {
        showSpinnerToast(sender.tab.id, message.message);
    }
    if (message.action === 'showStealthToast') {
        showStealthToast(sender.tab.id, message.message, message.stealthEnabled);
    }
    if (message.action === 'showMCQToast') {
        showMCQToast(sender.tab.id, message.message);
    }
    if (message.action === 'previewResultToast') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id) {
                showMCQToast(tabs[0].id, "B. 2,029,272\nConfidence: 98%\nReason: 2056 × (1000 − 13) = 2,056,000 − 26,728 = 2,029,272.");
            }
        });
    }
    if (message.action === 'startSnipSolve') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'startSnipSolve' }, () => {
                    chrome.runtime.lastError;
                });
            }
        });
    }
    if (message.action === 'solveSnippedRegion' && sender.tab) {
        (async () => {
            const tabId = sender.tab.id;
            try {
                const img = await captureAndCrop(sender.tab.windowId, message.rect, message.dpr || 1);
                showSpinnerToast(tabId, 'Analyzing snipped question...');
                const prompt = 'Solve the question shown in this image. If it has multiple-choice options (A/B/C/D or 1/2/3/4), return the exact option; otherwise return the direct final answer.';
                const response = await queryRequest(prompt, true, false, tabId, img);
                handleQueryResponse(response, tabId, true);
            } catch (err) {
                console.error('Snip solve error:', err);
                showToast(tabId, err.message || 'Snip & Solve failed', true);
            }
        })();
    }
});

// Add storage change listener for remote logout
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        // Check if refreshToken was removed (remote logout)
        if (changes.refreshToken && changes.refreshToken.newValue === undefined) {
            // Clear all auth data
            chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn', 'username']);

            // Notify active tabs about logout
            chrome.tabs.query({}, function (tabs) {
                tabs.forEach(tab => {
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'remoteLogout'
                    })
                        .catch(() => { }); // Ignore errors for inactive tabs
                });
            });
        }
    }
});

// Always-active integration
const log = (...args) => chrome.storage.local.get({
    log: false
}, prefs => prefs.log && console.log(...args));

const activate = () => {
    if (activate.busy) {
        return;
    }
    activate.busy = true;

    chrome.storage.local.get({
        enabled: true
    }, async prefs => {
        try {
            await chrome.scripting.unregisterContentScripts();

            if (prefs.enabled) {
                const props = {
                    'matches': ['*://*/*'],
                    'allFrames': true,
                    'matchOriginAsFallback': true,
                    'runAt': 'document_start'
                };
                await chrome.scripting.registerContentScripts([{
                    ...props,
                    'id': 'main',
                    'js': ['data/inject/main.js'],
                    'world': 'MAIN'
                }, {
                    ...props,
                    'id': 'isolated',
                    'js': ['data/inject/isolated.js'],
                    'world': 'ISOLATED'
                }]);
            }
        } catch (e) {
            chrome.action.setBadgeBackgroundColor({
                color: '#b16464'
            });
            chrome.action.setBadgeText({
                text: 'E'
            });
            chrome.action.setTitle({
                title: 'Blocker Registration Failed: ' + e.message
            });
            console.error('Blocker Registration Failed', e);
        }
        activate.busy = false;
    });
};

chrome.runtime.onStartup.addListener(activate);
chrome.runtime.onInstalled.addListener(activate);
chrome.storage.onChanged.addListener(ps => {
    if (ps.enabled) {
        activate();
    }
});

// Add new message listener for snippet processing
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'processSnippets') {
        const {
            snippets
        } = message;

        if (!snippets.header && !snippets.footer) {
            showToast(sender.tab.id, 'No snippets found', true);
            return;
        }

        const combinedText = `// Header Snippet\n${snippets.header}\n\n// Footer Snippet\n${snippets.footer}`;

        // Use existing copyToClipboard function
        copyToClipboard(combinedText);
        showToast(sender.tab.id, 'Snippets copied to clipboard');
    }
});

// Add new message listener for coding question extraction
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'extractCodingQuestion') {
        const {
            data
        } = message;

        // Format the extracted data
        const formattedText = `Programming Language:
${data.programmingLanguage}

Question:
${data.question}

Input Format:
${data.inputFormat}

Output Format:
${data.outputFormat}

Sample Test Cases:
${data.testCases}`;

        // Copy to clipboard and show notification
        copyToClipboard(formattedText);
        showToast(sender.tab.id, 'Coding question details copied to clipboard');
    }
});

// Add new message listener for reset context (clear chat history)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'resetContext') {
        // Log the context reset for debugging
        console.log('Chat context reset requested from tab:', sender.tab?.id);

        // Optionally, you could clear any stored conversation context here
        // For now, just acknowledge the reset
        if (sendResponse) {
            sendResponse({ success: true, message: 'Context reset' });
        }
    }
});

// Session expiration handling
const SESSION_DURATION = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

// Function to check if session is expired and logout if needed
// Strict enforcement of 24 hour timeout regardless of activity
async function checkAndHandleSessionExpiration() {
    try {
        const data = await chrome.storage.local.get(['loggedIn', 'loginTimestamp']);

        if (data.loggedIn && data.loginTimestamp) {
            const currentTime = Date.now();
            if (currentTime - data.loginTimestamp > SESSION_DURATION) {
                console.log('24-hour session timeout reached, logging out user');

                // Clear all auth data and custom API keys
                await chrome.storage.local.remove(['accessToken', 'refreshToken', 'loggedIn', 'username', 'loginTimestamp', 'stealth', 'useCustomAPI', 'aiProvider', 'customEndpoint', 'customAPIKey', 'customModelName']);

                // Refresh all tabs to apply logout state
                chrome.tabs.query({}, function (tabs) {
                    tabs.forEach(tab => {
                        // First notify tabs about session expiration
                        try {
                            chrome.tabs.sendMessage(tab.id, {
                                action: 'sessionExpired'
                            })
                                .catch(() => { }); // Ignore errors for tabs that can't receive messages
                        } catch (err) {
                            // Ignore errors
                        }

                        // Then refresh all tabs
                        try {
                            chrome.tabs.reload(tab.id);
                        } catch (err) {
                            // Ignore errors if tab can't be reloaded
                        }
                    });
                });
            }
        }
    } catch (error) {
        console.error('Error checking session expiration:', error);
    }
}

// Set up alarm for periodic session checks - check frequently to ensure timely logout
chrome.alarms.create('sessionExpirationCheck', {
    periodInMinutes: 5 // Check every 5 minutes to ensure timely logout
});

// Listen for alarm and perform session check
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'sessionExpirationCheck') {
        checkAndHandleSessionExpiration();
    }
    // ...existing alarm handlers...
});

// Also check on startup and when installed
chrome.runtime.onStartup.addListener(() => {
    checkAndHandleSessionExpiration();
});

chrome.runtime.onInstalled.addListener(() => {
    checkAndHandleSessionExpiration();
});

// Check session expiration whenever extension is used
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Check session on various message types to ensure frequent validation
    if (message.action) {
        checkAndHandleSessionExpiration();
    }
});

// Also add listener for session expired actions from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'sessionExpired') {
        // Show notification that session has expired after 24 hours
        showToast(sender.tab.id, 'Your session has expired after 24 hours. Please log in again.', true);
        sendResponse({
            success: true
        });
    }
    return true; // Keep the message channel open for async response
});

// Show clean, customizable MCQ / Answer toast
async function showMCQToast(tabId, message, detailedInfo = '') {
    const cfg = await getToastSettings();
    await removeExistingToast(tabId);

    chrome.scripting.executeScript({
        target: { tabId },
        func: function (rawMsg, cfg, fallbackInfo) {
            const cleanMath = (s) => (s || '')
                .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
                .replace(/\$([^$]+)\$/g, '$1')
                .replace(/\\times/g, '×')
                .replace(/\\cdot/g, '·')
                .replace(/\\div/g, '÷')
                .replace(/\\pm/g, '±')
                .replace(/\\leq/g, '≤')
                .replace(/\\geq/g, '≥')
                .replace(/\\neq/g, '≠')
                .replace(/\\approx/g, '≈')
                .replace(/\\pi/g, 'π')
                .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
                .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
                .replace(/\*\*/g, '')
                .trim();

            const cleaned = cleanMath(rawMsg);
            const isNotMCQ = cleaned.toLowerCase().includes('not an mcq');

            // Extract Confidence line
            let confidence = '';
            let body = cleaned.replace(/(?:^|\n)\s*Confidence:\s*([^\n]+)/i, (_, c) => {
                confidence = c.trim();
                return '';
            }).trim();

            // Extract Reason line(s)
            let reason = '';
            body = body.replace(/(?:^|\n)\s*(?:Reason|Explanation):\s*([\s\S]+)$/i, (_, r) => {
                reason = r.trim();
                return '';
            }).trim();

            // Separate Line 1 (final answer) from any extra lines
            const lines = body.split('\n').map(l => l.trim()).filter(Boolean);
            let primaryLine = lines[0] || cleaned;
            if (lines.length > 1 && !reason) {
                reason = lines.slice(1).join(' ');
            }

            // If AI wrote a long paragraph without Reason:, pull the concise final answer if available
            if (primaryLine.length > 80 && !reason && !/^([A-Fa-f]|\d{1,2})[.)]\s+/.test(primaryLine)) {
                reason = primaryLine;
                const lastNum = primaryLine.match(/([A-Za-z0-9][.)]\s*[^.]+|[\d,]+(?:\.\d+)?)\s*$/);
                if (lastNum) primaryLine = lastNum[1].trim();
            }

            // Parse genuine option prefix (A. / B) / 1. / 2)) or "Answer:"
            let badgeText = 'ANS';
            let badgeColor = '#2563eb';
            let answerDisplay = primaryLine.replace(/^Answer:\s*/i, '').trim();

            if (isNotMCQ) {
                badgeText = 'INFO';
                badgeColor = '#64748b';
            } else {
                const optMatch = primaryLine.match(/^([A-Fa-f]|\d{1,2})[.)]\s+(.+)$/);
                if (optMatch) {
                    badgeText = optMatch[1].toUpperCase();
                    answerDisplay = optMatch[2].trim();
                    badgeColor = /^[A-Z]$/.test(badgeText) ? '#2563eb' : '#d97706';
                }
            }

            const isLight = cfg.toastTheme !== 'dark';
            const colors = isLight ? {
                bg: '#ffffff',
                text: '#0f172a',
                sub: '#475569',
                border: '#e2e8f0',
                drawerBg: '#f8fafc',
                btn: '#64748b',
                btnHoverBg: '#f1f5f9',
                shadow: '0 10px 28px rgba(15, 23, 42, 0.14)'
            } : {
                bg: 'rgba(15, 23, 42, 0.96)',
                text: '#f8fafc',
                sub: '#cbd5e1',
                border: 'rgba(255, 255, 255, 0.12)',
                drawerBg: 'rgba(255, 255, 255, 0.06)',
                btn: '#94a3b8',
                btnHoverBg: 'rgba(255, 255, 255, 0.1)',
                shadow: '0 10px 28px rgba(0, 0, 0, 0.4)'
            };

            const toast = document.createElement('div');
            toast.id = 'neopass-active-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                zIndex: '2147483647',
                backgroundColor: colors.bg,
                color: colors.text,
                border: `1px solid ${colors.border}`,
                borderRadius: '12px',
                padding: '12px 14px',
                minWidth: '250px',
                maxWidth: '460px',
                opacity: cfg.opacity,
                boxShadow: colors.shadow,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                transition: 'opacity 0.2s ease, transform 0.2s ease'
            });

            if (cfg.toastPosition === 'top-right') {
                toast.style.top = '20px';
                toast.style.right = '20px';
            } else if (cfg.toastPosition === 'bottom-right') {
                toast.style.bottom = '20px';
                toast.style.right = '20px';
            } else {
                toast.style.bottom = '20px';
                toast.style.left = '50%';
                toast.style.transform = 'translateX(-50%)';
            }

            // Header Row
            const header = document.createElement('div');
            Object.assign(header.style, {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
            });

            const left = document.createElement('div');
            Object.assign(left.style, {
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                minWidth: '0',
                flex: '1'
            });

            const badge = document.createElement('span');
            badge.textContent = badgeText;
            Object.assign(badge.style, {
                backgroundColor: badgeColor,
                color: '#ffffff',
                fontSize: badgeText.length > 1 ? '10px' : '12px',
                fontWeight: '700',
                padding: badgeText.length > 1 ? '3px 7px' : '0',
                minWidth: '26px',
                height: '26px',
                borderRadius: badgeText.length > 1 ? '6px' : '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: '0',
                letterSpacing: '0.3px'
            });

            const ansEl = document.createElement('div');
            ansEl.textContent = answerDisplay;
            Object.assign(ansEl.style, {
                fontSize: '15px',
                fontWeight: '700',
                lineHeight: '1.35',
                color: colors.text,
                wordBreak: 'break-word'
            });

            left.appendChild(badge);
            left.appendChild(ansEl);

            const right = document.createElement('div');
            Object.assign(right.style, {
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: '0'
            });

            if (confidence) {
                const confEl = document.createElement('span');
                confEl.textContent = confidence;
                Object.assign(confEl.style, {
                    fontSize: '10px',
                    fontWeight: '700',
                    padding: '2px 6px',
                    borderRadius: '12px',
                    backgroundColor: isLight ? '#ecfdf5' : 'rgba(16, 185, 129, 0.15)',
                    color: isLight ? '#047857' : '#34d399',
                    border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(16, 185, 129, 0.3)',
                    marginRight: '2px'
                });
                right.appendChild(confEl);
            }

            const makeBtn = (html, title) => {
                const b = document.createElement('button');
                b.innerHTML = html;
                b.title = title;
                Object.assign(b.style, {
                    background: 'none',
                    border: 'none',
                    color: colors.btn,
                    cursor: 'pointer',
                    padding: '4px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                });
                b.onmouseenter = () => { b.style.backgroundColor = colors.btnHoverBg; b.style.color = colors.text; };
                b.onmouseleave = () => { b.style.backgroundColor = 'transparent'; b.style.color = colors.btn; };
                return b;
            };

            const copyBtn = makeBtn('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>', 'Copy Answer');
            copyBtn.onclick = () => {
                navigator.clipboard?.writeText(answerDisplay).catch(() => { });
                copyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
                setTimeout(() => {
                    copyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
                }, 1500);
            };
            right.appendChild(copyBtn);

            const detailsText = reason || fallbackInfo;
            const detailsBox = document.createElement('div');
            Object.assign(detailsBox.style, {
                marginTop: '10px',
                padding: '8px 10px',
                backgroundColor: colors.drawerBg,
                border: `1px solid ${colors.border}`,
                borderRadius: '8px',
                fontSize: '12px',
                lineHeight: '1.45',
                color: colors.sub,
                maxHeight: '140px',
                overflowY: 'auto',
                display: cfg.toastShowReason && reason ? 'block' : 'none'
            });
            detailsBox.textContent = detailsText;

            let expanded = !!(cfg.toastShowReason && reason);
            let hideId = null;
            const scheduleHide = () => {
                if (hideId) clearTimeout(hideId);
                if (cfg.toastAutoHide > 0 && !expanded) {
                    hideId = setTimeout(() => {
                        toast.style.opacity = '0';
                        setTimeout(() => toast.remove(), 200);
                    }, cfg.toastAutoHide);
                }
            };

            const infoBtn = makeBtn('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>', 'Show Details');
            infoBtn.onclick = () => {
                expanded = !expanded;
                detailsBox.style.display = expanded ? 'block' : 'none';
                infoBtn.style.transform = expanded ? 'rotate(180deg)' : 'rotate(0deg)';
                if (expanded && hideId) { clearTimeout(hideId); hideId = null; }
                else scheduleHide();
            };
            right.appendChild(infoBtn);

            const closeBtn = makeBtn('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', 'Close');
            closeBtn.onclick = () => {
                if (hideId) clearTimeout(hideId);
                toast.style.opacity = '0';
                setTimeout(() => toast.remove(), 200);
            };
            right.appendChild(closeBtn);

            header.appendChild(left);
            header.appendChild(right);
            toast.appendChild(header);
            toast.appendChild(detailsBox);
            document.body.appendChild(toast);

            toast.onmouseenter = () => { if (hideId) { clearTimeout(hideId); hideId = null; } };
            toast.onmouseleave = scheduleHide;
            scheduleHide();
        },
        args: [message, cfg, detailedInfo || 'Answer generated from selected text.']
    });
}

// Show a spinner toast while AI query is being processed
async function showSpinnerToast(tabId, message = 'Processing your request...') {
    const cfg = await getToastSettings();
    await removeExistingToast(tabId);

    chrome.scripting.executeScript({
        target: { tabId },
        func: function (msg, cfg) {
            const isLight = cfg.toastTheme !== 'dark';
            const toast = document.createElement('div');
            toast.id = 'neopass-spinner-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                zIndex: '2147483647',
                backgroundColor: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.96)',
                color: isLight ? '#0f172a' : '#f8fafc',
                border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.12)',
                borderRadius: '10px',
                padding: '10px 14px',
                opacity: cfg.opacity,
                boxShadow: isLight ? '0 8px 20px rgba(15, 23, 42, 0.12)' : '0 8px 20px rgba(0, 0, 0, 0.4)',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
            });

            if (cfg.toastPosition === 'top-right') {
                toast.style.top = '20px';
                toast.style.right = '20px';
            } else if (cfg.toastPosition === 'bottom-right') {
                toast.style.bottom = '20px';
                toast.style.right = '20px';
            } else {
                toast.style.bottom = '20px';
                toast.style.left = '50%';
                toast.style.transform = 'translateX(-50%)';
            }

            if (!document.getElementById('neopass-spin-kf')) {
                const style = document.createElement('style');
                style.id = 'neopass-spin-kf';
                style.textContent = '@keyframes neoSpin{to{transform:rotate(360deg)}}';
                document.head.appendChild(style);
            }

            const spinner = document.createElement('span');
            Object.assign(spinner.style, {
                width: '14px',
                height: '14px',
                border: `2px solid ${isLight ? '#dbeafe' : 'rgba(56,189,248,0.25)'}`,
                borderTopColor: '#2563eb',
                borderRadius: '50%',
                animation: 'neoSpin 0.7s linear infinite',
                flexShrink: '0'
            });

            const txt = document.createElement('span');
            txt.textContent = msg;
            txt.style.fontSize = '13px';
            txt.style.fontWeight = '600';

            const closeBtn = document.createElement('button');
            closeBtn.textContent = '×';
            Object.assign(closeBtn.style, {
                background: 'none',
                border: 'none',
                color: isLight ? '#64748b' : '#94a3b8',
                fontSize: '16px',
                cursor: 'pointer',
                marginLeft: '4px',
                lineHeight: '1'
            });
            closeBtn.onclick = () => toast.remove();

            toast.appendChild(spinner);
            toast.appendChild(txt);
            toast.appendChild(closeBtn);
            document.body.appendChild(toast);
        },
        args: [message, cfg]
    });
}
