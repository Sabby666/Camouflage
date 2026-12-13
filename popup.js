document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    const toast = (id, msg, ok = true) => {
        const el = $(id);
        el.textContent = msg;
        el.className = `toast ${ok ? 'ok' : 'err'}`;
        el.style.display = 'block';
        setTimeout(() => el.style.display = 'none', 3000);
    };

    // Tabs
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
        document.querySelectorAll('.tab, .panel').forEach(el => el.classList.remove('active'));
        t.classList.add('active');
        $(`tab-${t.dataset.tab}`).classList.add('active');
        if (t.dataset.tab === 'tools') loadHistory();
    }));

    // Eye toggle
    $('toggle-key').addEventListener('click', () => {
        const f = $('api-key');
        f.type = f.type === 'password' ? 'text' : 'password';
    });

    const ANTHROPIC_MODELS = [
        'claude-3-5-sonnet-20241022',
        'claude-3-5-haiku-20241022',
        'claude-3-opus-20240229'
    ];

    async function loadModels(provider, key, endpoint, targetVal) {
        if (!key) return;
        const sel = $('model-select');
        const stat = $('status-txt');
        stat.textContent = 'Loading models...';
        stat.style.color = '#2563eb';

        try {
            let list = [];
            if (provider === 'google') {
                const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}&pageSize=50`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                list = (data.models || [])
                    .filter(m => m.supportedGenerationMethods?.includes('generateContent'))
                    .map(m => m.name.replace('models/', ''))
                    .filter(m => !m.includes('2.5-flash') && !m.includes('gemini-pro') && !m.includes('gemini-1.0'));
                
                if (!list.includes('gemini-3.8-flash')) list.unshift('gemini-3.8-flash');
                list.sort((a, b) => {
                    if (a.includes('3.8-flash')) return -1;
                    if (b.includes('3.8-flash')) return 1;
                    return a.localeCompare(b);
                });
            } else if (provider === 'openai') {
                const res = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` } });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                list = (data.data || []).map(m => m.id).filter(id => /^(gpt-|o1|o3|o4)/.test(id)).sort();
            } else if (provider === 'anthropic') {
                list = ANTHROPIC_MODELS;
            } else if (provider === 'deepseek') {
                const res = await fetch('https://api.deepseek.com/models', { headers: { Authorization: `Bearer ${key}` } });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                list = (data.data || []).map(m => m.id);
            } else if (provider === 'custom') {
                const base = (endpoint || '').replace(/\/chat\/completions.*$/, '').replace(/\/+$/, '');
                if (base) {
                    const res = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${key}` } });
                    if (res.ok) {
                        const d = await res.json();
                        list = (d.data || d.models || []).map(m => m.id || m.name);
                    }
                }
            }

            sel.innerHTML = '';
            if (list.length) {
                list.forEach(m => {
                    const opt = document.createElement('option');
                    opt.value = opt.textContent = m;
                    sel.appendChild(opt);
                });
                let chosen = targetVal;
                if (provider === 'google' && (!chosen || chosen.includes('2.5-flash') || chosen.includes('gemini-pro'))) {
                    chosen = 'gemini-3.8-flash';
                }
                if (chosen && list.includes(chosen)) sel.value = chosen;
                sel.style.display = 'block';
                $('model-manual').style.display = 'none';
                stat.textContent = `✓ ${list.length} models ready`;
                stat.style.color = '#059669';
            } else {
                throw new Error('No models found');
            }
        } catch (e) {
            stat.textContent = 'Manual model entry enabled';
            stat.style.color = '#64748b';
            sel.style.display = 'none';
            $('model-manual').style.display = 'block';
        }
    }

    $('ai-provider').addEventListener('change', () => {
        $('custom-endpoint-group').style.display = $('ai-provider').value === 'custom' ? 'block' : 'none';
        loadModels($('ai-provider').value, $('api-key').value.trim(), $('custom-endpoint').value.trim());
    });

    $('api-key').addEventListener('blur', () => {
        loadModels($('ai-provider').value, $('api-key').value.trim(), $('custom-endpoint').value.trim());
    });

    const BYPASS_MAP = {
        'b-tabswitch': 'bypassTabSwitch',
        'b-antidebug': 'bypassAntiDebug',
        'b-screenshare': 'bypassScreenShare',
        'b-paste': 'bypassPaste',
        'b-rightclick': 'bypassRightClick',
        'b-select': 'bypassSelect'
    };

    // Storage load
    chrome.storage.local.get([
        'aiProvider', 'customEndpoint', 'customAPIKey', 'customModelName',
        'customSystemPrompt', 'translateQuestion', 'showConfidence',
        ...Object.values(BYPASS_MAP),
        'smartCodeCopy', 'saveMCQHistory',
        'toastTheme', 'toastPosition', 'toastAutoHide', 'toastShowReason'
    ], d => {
        if (d.aiProvider) $('ai-provider').value = d.aiProvider;
        if (d.customEndpoint) $('custom-endpoint').value = d.customEndpoint;
        if (d.customAPIKey) $('api-key').value = d.customAPIKey;
        if (d.customSystemPrompt) $('system-prompt').value = d.customSystemPrompt;
        if (d.customModelName) $('model-manual').value = d.customModelName;

        $('custom-endpoint-group').style.display = $('ai-provider').value === 'custom' ? 'block' : 'none';
        $('toggle-translate').checked = d.translateQuestion !== false;
        $('toggle-confidence').checked = d.showConfidence !== false;

        Object.entries(BYPASS_MAP).forEach(([elId, key]) => {
            if ($(elId)) $(elId).checked = d[key] !== false;
        });

        $('f-smarter-copy').checked = d.smartCodeCopy !== false;
        $('f-mcqhistory').checked = d.saveMCQHistory !== false;

        $('toast-theme').value = d.toastTheme || 'light';
        $('toast-position').value = d.toastPosition || 'bottom-center';
        $('toast-autohide').value = String(d.toastAutoHide ?? 8000);
        $('toast-show-reason').checked = !!d.toastShowReason;

        if (d.customAPIKey) {
            loadModels(d.aiProvider || 'google', d.customAPIKey, d.customEndpoint || '', d.customModelName || '');
        }
    });

    // Save result display settings immediately on change
    const saveToastPrefs = () => chrome.storage.local.set({
        toastTheme: $('toast-theme').value,
        toastPosition: $('toast-position').value,
        toastAutoHide: parseInt($('toast-autohide').value, 10),
        toastShowReason: $('toast-show-reason').checked
    }, () => toast('tools-toast', 'Display preferences saved!'));

    ['toast-theme', 'toast-position', 'toast-autohide', 'toast-show-reason'].forEach(id => {
        $(id).addEventListener('change', saveToastPrefs);
    });

    $('preview-toast-btn').addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'previewResultToast' });
    });

    // Save AI
    $('save-btn').addEventListener('click', () => {
        const key = $('api-key').value.trim();
        const model = ($('model-select').style.display !== 'none' ? $('model-select').value : $('model-manual').value) || '';
        chrome.storage.local.set({
            useCustomAPI: true,
            aiProvider: $('ai-provider').value,
            customEndpoint: $('custom-endpoint').value.trim(),
            customAPIKey: key,
            customModelName: model,
            customSystemPrompt: $('system-prompt').value.trim(),
            translateQuestion: $('toggle-translate').checked,
            showConfidence: $('toggle-confidence').checked
        }, () => toast('ai-toast', 'Settings saved!'));
    });

    // Test API
    $('test-btn').addEventListener('click', () => {
        const config = {
            useCustomAPI: true,
            aiProvider: $('ai-provider').value,
            customEndpoint: $('custom-endpoint').value.trim(),
            apiKey: $('api-key').value.trim(),
            modelName: $('model-select').value || $('model-manual').value.trim()
        };
        chrome.runtime.sendMessage({ action: 'testCustomAPI', config }, res => {
            toast('ai-toast', res?.success ? 'Connection successful!' : `Error: ${res?.error || 'Failed'}`, !!res?.success);
        });
    });

    // Save Bypasses
    $('save-bypass-btn').addEventListener('click', () => {
        chrome.storage.local.set({
            bypassTabSwitch: $('b-tabswitch').checked,
            bypassAntiDebug: $('b-antidebug').checked,
            bypassScreenShare: $('b-screenshare').checked,
            bypassPaste: $('b-paste').checked,
            bypassRightClick: $('b-rightclick').checked,
            bypassSelect: $('b-select').checked,
            smartCodeCopy: $('f-smarter-copy').checked,
            saveMCQHistory: $('f-mcqhistory').checked
        }, () => toast('bypass-toast', 'Bypasses saved!'));
    });

    // Snip & Solve
    $('snip-solve-btn').addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'startSnipSolve' });
        window.close();
    });

    // Timer controls
    $('timer-start-btn').addEventListener('click', async () => {
        const mins = parseInt($('timer-minutes').value) || 60;
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
            chrome.tabs.sendMessage(tab.id, { action: 'startTimer', minutes: mins }, () => {
                toast('tools-toast', 'Timer HUD launched on page!');
            });
        }
    });

    $('timer-stop-btn').addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
            chrome.tabs.sendMessage(tab.id, { action: 'stopTimer' }, () => {
                toast('tools-toast', 'Timer HUD stopped!');
            });
        }
    });

    // History
    function loadHistory() {
        chrome.storage.local.get({ mcqHistory: [] }, ({ mcqHistory }) => {
            const list = $('hist-list');
            if (!mcqHistory.length) {
                list.innerHTML = '<div style="color:var(--muted); font-size:11px; text-align:center; padding:10px">No history recorded yet</div>';
                return;
            }
            list.innerHTML = mcqHistory.slice(-20).reverse().map(h => `
                <div class="hist-item">
                    <div class="hist-q">${h.question.replace(/</g, '&lt;')}</div>
                    <div class="hist-a">↳ ${h.answer.replace(/</g, '&lt;')}</div>
                </div>
            `).join('');
        });
    }

    $('clear-hist-btn').addEventListener('click', () => {
        chrome.storage.local.set({ mcqHistory: [] }, loadHistory);
    });

    $('clear-all-btn').addEventListener('click', () => {
        chrome.storage.local.clear(() => {
            toast('tools-toast', 'All data cleared!');
            setTimeout(() => location.reload(), 500);
        });
    });
});
