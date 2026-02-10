/**
 * Email Parser Application
 * Main application logic and UI interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const rawInput = document.getElementById('rawInput');
    const emailPreview = document.getElementById('emailPreview');
    const parseBtn = document.getElementById('parseBtn');
    const loadSampleBtn = document.getElementById('loadSample');
    const clearInputBtn = document.getElementById('clearInput');
    const toggleHeadersBtn = document.getElementById('toggleHeaders');

    // Parser instance
    const parser = new EmailParser();

    // State
    let headersVisible = false;

    // Sample email content
    const sampleEmail = `From no-reply@deriv.com  Fri Jan 16 03:16:13 2026
Return-Path: <no-reply@deriv.com>
X-Original-To: cfd_integration@regentmarkets.com
Delivered-To: nobody@localhost
Received: by qa87.regentmarkets.com (Postfix, from userid 65534)
\tid 126896D6F4; Fri, 16 Jan 2026 03:16:13 +0000 (UTC)
Date: Fri, 16 Jan 2026 03:16:12 +0000
MIME-Version: 1.0
From: no-reply@deriv.com
To: x-marketing@regentmarkets.com, cfd_integration@regentmarkets.com
Subject: IB to SVG Migration Report - Batch B55E02E4
Content-Transfer-Encoding: 7bit
Content-Type: multipart/mixed; boundary=17685333730.3DAb.159204
Message-Id: <20260116031613.126896D6F4@qa87.regentmarkets.com>


--17685333730.3DAb.159204
Date: Fri, 16 Jan 2026 03:16:13 +0000
MIME-Version: 1.0
Content-Type: text/html; charset=utf-8
Content-Transfer-Encoding: quoted-printable

<h1>IB to SVG Migration Report</h1>
<p><strong>Batch ID:</strong> B55E02E4</p>
<p><strong>Initiated by:</strong> qa87</p>
<p><strong>Date:</strong> 16-Jan-26 03:16:12</p>

<hr>
<h2>Summary</h2>
<ul>
<li><strong>Processed this run:</strong> 2</li>

<li style=3D'color: green;'><strong>Total Successful:</strong> 1</li>
<li style=3D'color: red;'><strong>Still Failed:</strong> 1</li>
</ul>
<hr>
<h2>Successfully Migrated IBs</h2>
<p>1 main agent account(s) successfully migrated to SVG.</p>
<p><strong>A CSV file with successful migrations is attached for MyAffiliat=
es processing.</strong></p>
<table border=3D'1' cellpadding=3D'5' cellspacing=3D'0' style=3D'border-col=
lapse: collapse;'>
<tr style=3D'background-color: #4CAF50; color: white;'>
<th style=3D'padding: 8px;'>MyAffiliate ID</th>
<th style=3D'padding: 8px;'>Partner ID</th>
<th style=3D'padding: 8px;'>Original MT5</th>
<th style=3D'padding: 8px;'>New SVG MT5</th>
<th style=3D'padding: 8px;'>Trading Status</th>
<th style=3D'padding: 8px;'>Clients Linked</th>
<th style=3D'padding: 8px;'>Password Reset Email</th>
</tr>
<tr><td style=3D'padding: 8px;'>153789</td><td style=3D'padding: 8px;'>CU16=
145</td><td style=3D'padding: 8px;'>MTR40153006</td><td style=3D'padding: 8=
px;'><strong>MTR40153733</strong></td><td style=3D'padding: 8px; color: gre=
en;'>Enabled</td><td style=3D'padding: 8px;'>2</td><td style=3D'padding: 8p=
x; color: green;'>Sent</td></tr>
</table>
<hr>
<h2>Failed Migrations</h2>
<p style=3D'color: red;'>1 main agent account(s) failed to migrate.</p>
<table border=3D'1' cellpadding=3D'5' cellspacing=3D'0' style=3D'border-col=
lapse: collapse;'>
<tr style=3D'background-color: #f44336; color: white;'>
<th style=3D'padding: 8px;'>MyAffiliate ID</th>
<th style=3D'padding: 8px;'>Partner ID</th>
<th style=3D'padding: 8px;'>Original MT5</th>
<th style=3D'padding: 8px;'>Clients Count</th>
<th style=3D'padding: 8px;'>Error</th>
<th style=3D'padding: 8px;'>Retry Count</th>
</tr>
<tr><td style=3D'padding: 8px;'></td><td style=3D'padding: 8px;'></td><td s=
tyle=3D'padding: 8px;'>MTR40153011</td><td style=3D'padding: 8px;'>2</td><t=
d style=3D'padding: 8px; color: red;'>Could not find user for MT5 login: MT=
R40153011 at /home/git/regentmarkets/bom-events/lib/BOM/Event/Actions/MyAff=
iliate.pm line 1018.
</td><td style=3D'padding: 8px;'>0</td></tr>
</table>
<p><em>You can retry failed records from the BackOffice UI.</em></p>
<hr>
<p><em>This is an automated report. Please do not reply to this email.</em>=
</p>=

--17685333730.3DAb.159204
Date: Fri, 16 Jan 2026 03:16:13 +0000
MIME-Version: 1.0
Content-Type: text/csv;
 name=ib-svg-migration-success-B55E02E4-2026-01-16wcoN.csv
Content-Transfer-Encoding: base64
Content-Disposition: inline;
 filename=ib-svg-migration-success-B55E02E4-2026-01-16wcoN.csv

bXlhZmZpbGlhdGVzX3VzZXJpZCx1c2VyX3ZhcmlhYmxlX25hbWUsbmV3X3VzZXJfdmFyaWFibGVf
dmFsdWUKMTUzNzg5LG10NV9hY2NvdW50LDQwMTUzNzMzCg==

--17685333730.3DAb.159204--
`;

    /**
     * Parse and render the email
     */
    function parseAndRender() {
        const rawContent = rawInput.value.trim();
        
        if (!rawContent) {
            showEmptyState();
            return;
        }

        try {
            const parsed = parser.parse(rawContent);
            renderEmail(parsed);
        } catch (error) {
            showError(error);
        }
    }

    /**
     * Render the parsed email
     * @param {object} email - Parsed email object
     */
    function renderEmail(email) {
        let html = '<div class="email-container">';

        // Headers section (hidden by default)
        html += '<div class="email-headers' + (headersVisible ? ' visible' : '') + '">';
        html += '<table>';
        
        const headerOrder = ['from', 'to', 'cc', 'date', 'subject', 'content-type', 'message-id'];
        const displayedHeaders = new Set();
        
        // Display common headers first in order
        for (const name of headerOrder) {
            if (email.headers[name]) {
                displayedHeaders.add(name);
                const value = Array.isArray(email.headers[name]) 
                    ? email.headers[name].join(', ') 
                    : email.headers[name];
                html += `<tr>
                    <td>${formatHeaderName(name)}</td>
                    <td>${escapeHtml(value)}</td>
                </tr>`;
            }
        }
        
        // Display remaining headers
        for (const [name, value] of Object.entries(email.headers)) {
            if (!displayedHeaders.has(name)) {
                const displayValue = Array.isArray(value) ? value.join(', ') : value;
                html += `<tr>
                    <td>${formatHeaderName(name)}</td>
                    <td>${escapeHtml(displayValue)}</td>
                </tr>`;
            }
        }
        
        html += '</table></div>';

        // Email meta (subject, from, to, date)
        html += '<div class="email-meta">';
        html += `<div class="email-subject">${escapeHtml(email.subject)}</div>`;
        html += '<div class="email-from-to">';
        if (email.from) {
            html += `<span><strong>From:</strong> ${escapeHtml(email.from)}</span>`;
        }
        if (email.to) {
            html += `<span><strong>To:</strong> ${escapeHtml(email.to)}</span>`;
        }
        if (email.cc) {
            html += `<span><strong>Cc:</strong> ${escapeHtml(email.cc)}</span>`;
        }
        html += '</div>';
        if (email.date) {
            html += `<div class="email-date">${escapeHtml(email.date)}</div>`;
        }
        html += '</div>';

        // Email body
        html += '<div class="email-body">';
        if (email.hasHtml) {
            html += `<div class="email-body-html">${email.htmlBody}</div>`;
        } else if (email.hasText) {
            html += `<div class="email-body-text">${escapeHtml(email.textBody)}</div>`;
        } else {
            html += '<p style="color: #888; font-style: italic;">No email body content found.</p>';
        }
        html += '</div>';

        // Attachments - Gmail Style
        if (email.hasAttachments) {
            const attachmentCount = email.attachments.length;
            const attachmentWord = attachmentCount === 1 ? 'attachment' : 'attachments';
            
            html += '<div class="email-attachments">';
            
            // Header bar
            html += '<div class="attachments-header">';
            html += '<div class="attachments-info">';
            html += `<strong>${attachmentCount} ${attachmentWord}</strong>`;
            html += '<span class="separator">•</span>';
            html += '<span class="scan-status">';
            html += `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
            html += 'Scanned by Email Parser';
            html += '<svg viewBox="0 0 24 24" style="opacity: 0.6; margin-left: 2px;"><path d="M11 17h2v-6h-2v6zm1-15C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zM11 9h2V7h-2v2z"/></svg>';
            html += '</span>';
            html += '</div>';
            html += '<div class="attachments-actions">';
            html += `<button onclick="downloadAllAttachments()">`;
            html += `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`;
            html += 'Download all';
            html += '</button>';
            html += '</div>';
            html += '</div>';
            
            // Attachment cards
            html += '<div class="attachment-list">';
            
            for (const attachment of email.attachments) {
                const fileType = getFileType(attachment.contentType, attachment.filename);
                const preview = generatePreview(attachment);
                
                html += `<div class="attachment-card" data-content="${escapeHtml(attachment.content)}" data-filename="${escapeHtml(attachment.filename)}">`;
                html += '<div class="attachment-preview">';
                if (preview) {
                    html += `<div class="attachment-preview-content">${escapeHtml(preview)}</div>`;
                } else {
                    html += `<div class="attachment-preview-icon">${getFileEmoji(fileType)}</div>`;
                }
                html += '</div>';
                html += '<div class="attachment-footer">';
                html += `<div class="attachment-file-icon ${fileType}">${getFileSvgIcon(fileType)}</div>`;
                html += `<span class="attachment-filename" title="${escapeHtml(attachment.filename)}">${escapeHtml(attachment.filename)}</span>`;
                html += '</div>';
                html += '</div>';
            }
            
            html += '</div></div>';
        }

        html += '</div>';

        emailPreview.innerHTML = html;

        // Add click handlers for attachments
        const attachmentCards = emailPreview.querySelectorAll('.attachment-card');
        attachmentCards.forEach(item => {
            item.addEventListener('click', () => {
                const content = item.getAttribute('data-content');
                const filename = item.getAttribute('data-filename');
                downloadAttachment(content, filename);
            });
        });
    }

    /**
     * Get file type from content type or filename
     * @param {string} contentType - The MIME content type
     * @param {string} filename - The filename
     * @returns {string} File type category
     */
    function getFileType(contentType, filename) {
        const ct = contentType.toLowerCase();
        const fn = filename.toLowerCase();
        
        if (ct.includes('csv') || fn.endsWith('.csv')) return 'csv';
        if (ct.includes('spreadsheet') || ct.includes('excel') || fn.endsWith('.xlsx') || fn.endsWith('.xls')) return 'spreadsheet';
        if (ct.includes('pdf') || fn.endsWith('.pdf')) return 'pdf';
        if (ct.includes('image') || fn.match(/\.(jpg|jpeg|png|gif|webp|svg)$/)) return 'image';
        if (ct.includes('text') || fn.endsWith('.txt')) return 'text';
        if (ct.includes('json') || fn.endsWith('.json')) return 'json';
        return 'default';
    }

    /**
     * Generate a preview of the file content
     * @param {object} attachment - The attachment object
     * @returns {string|null} Preview content or null
     */
    function generatePreview(attachment) {
        const fileType = getFileType(attachment.contentType, attachment.filename);
        
        if (fileType === 'csv' || fileType === 'text' || fileType === 'json') {
            // Show first ~500 chars of text content
            const content = attachment.content || '';
            return content.substring(0, 800);
        }
        
        return null;
    }

    /**
     * Get emoji for file type
     * @param {string} fileType - The file type
     * @returns {string} Emoji
     */
    function getFileEmoji(fileType) {
        const emojis = {
            csv: '📊',
            spreadsheet: '📊',
            pdf: '📄',
            image: '🖼️',
            text: '📝',
            json: '{ }',
            default: '📎'
        };
        return emojis[fileType] || emojis.default;
    }

    /**
     * Get SVG icon for file type
     * @param {string} fileType - The file type
     * @returns {string} SVG HTML
     */
    function getFileSvgIcon(fileType) {
        const icons = {
            csv: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z"/><path d="M8 12h8v2H8zm0 4h8v2H8z"/></svg>`,
            spreadsheet: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z"/><path d="M8 12h8v2H8zm0 4h8v2H8z"/></svg>`,
            pdf: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm-1 7V3.5L18.5 9H13z"/></svg>`,
            image: `<svg viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>`,
            text: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`,
            json: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z"/></svg>`,
            default: `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/></svg>`
        };
        return icons[fileType] || icons.default;
    }

    /**
     * Download all attachments (global function)
     */
    window.downloadAllAttachments = function() {
        const cards = emailPreview.querySelectorAll('.attachment-card');
        cards.forEach(card => {
            const content = card.getAttribute('data-content');
            const filename = card.getAttribute('data-filename');
            downloadAttachment(content, filename);
        });
    };

    /**
     * Download an attachment
     * @param {string} content - The attachment content
     * @param {string} filename - The filename
     */
    function downloadAttachment(content, filename) {
        const blob = new Blob([content], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Show empty state
     */
    function showEmptyState() {
        emailPreview.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📬</div>
                <p>Paste raw email content and click "Parse Email" to see the rendered preview</p>
            </div>
        `;
    }

    /**
     * Show error state
     * @param {Error} error - The error object
     */
    function showError(error) {
        emailPreview.innerHTML = `
            <div class="parse-error">
                <h4>⚠️ Parse Error</h4>
                <p>Failed to parse the email content:</p>
                <pre>${escapeHtml(error.message)}</pre>
            </div>
        `;
    }

    /**
     * Escape HTML characters
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Format header name for display
     * @param {string} name - Header name
     * @returns {string} Formatted name
     */
    function formatHeaderName(name) {
        return name.split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join('-');
    }

    /**
     * Toggle headers visibility
     */
    function toggleHeaders() {
        headersVisible = !headersVisible;
        const headersEl = emailPreview.querySelector('.email-headers');
        if (headersEl) {
            headersEl.classList.toggle('visible', headersVisible);
        }
        toggleHeadersBtn.textContent = headersVisible ? 'Hide Headers' : 'Show Headers';
    }

    // Event listeners
    parseBtn.addEventListener('click', parseAndRender);

    loadSampleBtn.addEventListener('click', async () => {
        try {
            console.log('[LoadSample] Fetching sample.txt...');
            // Fetch the sample.txt file
            const response = await fetch('sample.txt');
            console.log('[LoadSample] Response status:', response.status, response.ok);
            if (!response.ok) {
                throw new Error('Failed to load sample.txt: ' + response.status);
            }
            const sampleContent = await response.text();
            console.log('[LoadSample] Loaded', sampleContent.length, 'characters');
            rawInput.value = sampleContent;
            parseAndRender();
        } catch (error) {
            console.error('[LoadSample] Error loading sample:', error);
            // Fallback to hardcoded sample if fetch fails
            console.log('[LoadSample] Falling back to hardcoded sample');
            rawInput.value = sampleEmail;
            parseAndRender();
        }
    });

    clearInputBtn.addEventListener('click', () => {
        rawInput.value = '';
        showEmptyState();
    });

    toggleHeadersBtn.addEventListener('click', toggleHeaders);

    // Parse on Ctrl/Cmd + Enter
    rawInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            parseAndRender();
        }
    });

    // Auto-parse if content is pasted
    rawInput.addEventListener('paste', () => {
        // Small delay to allow paste to complete
        setTimeout(parseAndRender, 100);
    });
});
