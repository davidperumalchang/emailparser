/**
 * Email Parser Module
 * Handles parsing of raw email content including:
 * - Headers extraction
 * - MIME multipart parsing
 * - Quoted-printable decoding
 * - Base64 decoding
 * - Attachment extraction
 */

class EmailParser {
    constructor() {
        this.headers = {};
        this.body = null;
        this.htmlBody = null;
        this.textBody = null;
        this.attachments = [];
    }

    /**
     * Main parse function
     * @param {string} rawEmail - The raw email content
     * @returns {object} Parsed email object
     */
    parse(rawEmail) {
        // Reset state
        this.headers = {};
        this.body = null;
        this.htmlBody = null;
        this.textBody = null;
        this.attachments = [];

        // Normalize line endings
        rawEmail = rawEmail.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

        // Split headers and body
        const headerBodySplit = rawEmail.indexOf('\n\n');
        if (headerBodySplit === -1) {
            // No body, just headers
            this.parseHeaders(rawEmail);
            return this.getResult();
        }

        const headerSection = rawEmail.substring(0, headerBodySplit);
        const bodySection = rawEmail.substring(headerBodySplit + 2);

        this.parseHeaders(headerSection);
        this.parseBody(bodySection);

        return this.getResult();
    }

    /**
     * Parse email headers
     * @param {string} headerSection - The header section of the email
     */
    parseHeaders(headerSection) {
        // Unfold headers (headers can span multiple lines if continued with whitespace)
        const unfolded = headerSection.replace(/\n[ \t]+/g, ' ');
        const lines = unfolded.split('\n');

        for (const line of lines) {
            const colonIndex = line.indexOf(':');
            if (colonIndex > 0) {
                const name = line.substring(0, colonIndex).trim().toLowerCase();
                const value = line.substring(colonIndex + 1).trim();
                
                // Handle multiple values for same header
                if (this.headers[name]) {
                    if (Array.isArray(this.headers[name])) {
                        this.headers[name].push(value);
                    } else {
                        this.headers[name] = [this.headers[name], value];
                    }
                } else {
                    this.headers[name] = value;
                }
            }
        }
    }

    /**
     * Parse email body based on content type
     * @param {string} bodySection - The body section of the email
     */
    parseBody(bodySection) {
        const contentType = this.headers['content-type'] || 'text/plain';
        
        if (contentType.includes('multipart/')) {
            this.parseMultipart(bodySection, contentType);
        } else {
            this.parseSinglePart(bodySection, contentType, this.headers['content-transfer-encoding']);
        }
    }

    /**
     * Parse multipart content
     * @param {string} body - The body content
     * @param {string} contentType - The content type header
     */
    parseMultipart(body, contentType) {
        // Extract boundary
        const boundaryMatch = contentType.match(/boundary=([^\s;]+)/i);
        if (!boundaryMatch) {
            this.textBody = body;
            return;
        }

        let boundary = boundaryMatch[1];
        // Remove quotes if present
        boundary = boundary.replace(/^["']|["']$/g, '');

        // Split by boundary
        const parts = body.split('--' + boundary);
        
        for (let i = 1; i < parts.length; i++) {
            const part = parts[i];
            
            // Skip closing boundary
            if (part.trim() === '--' || part.trim().startsWith('--')) {
                continue;
            }

            this.parseMimePart(part);
        }
    }

    /**
     * Parse a single MIME part
     * @param {string} part - The MIME part content
     */
    parseMimePart(part) {
        // Find the header/body separator
        const separatorIndex = part.indexOf('\n\n');
        if (separatorIndex === -1) return;

        const partHeaders = part.substring(0, separatorIndex);
        const partBody = part.substring(separatorIndex + 2);

        // Parse part headers
        const headers = {};
        const unfoldedHeaders = partHeaders.replace(/\n[ \t]+/g, ' ');
        const lines = unfoldedHeaders.split('\n');
        
        for (const line of lines) {
            const colonIndex = line.indexOf(':');
            if (colonIndex > 0) {
                const name = line.substring(0, colonIndex).trim().toLowerCase();
                const value = line.substring(colonIndex + 1).trim();
                headers[name] = value;
            }
        }

        const contentType = headers['content-type'] || 'text/plain';
        const encoding = headers['content-transfer-encoding'] || '7bit';
        const disposition = headers['content-disposition'] || '';

        // Check if this is an attachment
        if (disposition.includes('attachment') || disposition.includes('inline')) {
            this.parseAttachment(partBody, headers);
            return;
        }

        // Check content type
        if (contentType.includes('multipart/')) {
            // Nested multipart
            this.parseMultipart(partBody, contentType);
        } else if (contentType.includes('text/html')) {
            this.htmlBody = this.decodeContent(partBody, encoding);
        } else if (contentType.includes('text/plain')) {
            this.textBody = this.decodeContent(partBody, encoding);
        } else if (contentType.includes('text/csv') || 
                   contentType.includes('application/') ||
                   contentType.includes('image/')) {
            // Treat as attachment
            this.parseAttachment(partBody, headers);
        }
    }

    /**
     * Parse an attachment
     * @param {string} content - The attachment content
     * @param {object} headers - The part headers
     */
    parseAttachment(content, headers) {
        const contentType = headers['content-type'] || 'application/octet-stream';
        const encoding = headers['content-transfer-encoding'] || '7bit';
        const disposition = headers['content-disposition'] || '';

        // Extract filename
        let filename = 'attachment';
        const filenameMatch = disposition.match(/filename=["']?([^"';\n]+)["']?/i) ||
                             contentType.match(/name=["']?([^"';\n]+)["']?/i);
        if (filenameMatch) {
            filename = filenameMatch[1].trim();
        }

        // Decode content
        let decodedContent = content.trim();
        if (encoding.toLowerCase() === 'base64') {
            try {
                decodedContent = this.decodeBase64(content);
            } catch (e) {
                console.error('Base64 decode error:', e);
                decodedContent = '[Base64 decode error: ' + e.message + ']';
            }
        } else if (encoding.toLowerCase() === 'quoted-printable') {
            decodedContent = this.decodeQuotedPrintable(content);
        }

        this.attachments.push({
            filename: filename,
            contentType: contentType,
            encoding: encoding,
            content: decodedContent,
            rawContent: content.trim(),
            size: decodedContent.length
        });
    }

    /**
     * Decode base64 content with proper UTF-8 support
     * Handles large content by processing in chunks
     * @param {string} base64String - The base64 encoded string
     * @returns {string} Decoded string
     */
    decodeBase64(base64String) {
        // Remove all whitespace (newlines, spaces, tabs)
        const cleanBase64 = base64String.replace(/[\s\r\n]+/g, '');
        
        console.log('[Base64] Input length:', base64String.length, 'Clean length:', cleanBase64.length);
        
        // Validate base64 string
        if (!cleanBase64) {
            return '';
        }

        try {
            // Method 1: Use built-in atob with UTF-8 decoding
            const binaryString = atob(cleanBase64);
            
            console.log('[Base64] Decoded binary length:', binaryString.length);
            
            // Convert binary string to Uint8Array for proper UTF-8 handling
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            
            // Decode UTF-8 bytes to string
            const decoder = new TextDecoder('utf-8');
            const result = decoder.decode(bytes);
            
            console.log('[Base64] Final decoded length:', result.length, 'Lines:', result.split('\n').length);
            
            return result;
        } catch (e) {
            console.log('[Base64] Standard decode failed, trying chunked:', e.message);
            // Fallback: Try chunked decoding for very large content
            return this.decodeBase64Chunked(cleanBase64);
        }
    }

    /**
     * Decode base64 in chunks for large content
     * @param {string} base64String - Clean base64 string (no whitespace)
     * @returns {string} Decoded string
     */
    decodeBase64Chunked(base64String) {
        // Base64 must be decoded in chunks of 4 characters (4 chars = 3 bytes)
        // Use a chunk size that's a multiple of 4
        const chunkSize = 1024 * 64 * 4; // ~256KB chunks (must be multiple of 4)
        const binaryChunks = [];
        
        for (let i = 0; i < base64String.length; i += chunkSize) {
            const chunk = base64String.slice(i, i + chunkSize);
            try {
                const binaryChunk = atob(chunk);
                binaryChunks.push(binaryChunk);
            } catch (e) {
                console.warn('Chunk decode failed at position', i, e);
                break;
            }
        }
        
        const result = binaryChunks.join('');
        
        // Try to decode as UTF-8 if possible
        try {
            const bytes = new Uint8Array(result.length);
            for (let i = 0; i < result.length; i++) {
                bytes[i] = result.charCodeAt(i);
            }
            const decoder = new TextDecoder('utf-8', { fatal: false });
            return decoder.decode(bytes);
        } catch (e) {
            return result;
        }
    }

    /**
     * Parse single part content
     * @param {string} body - The body content
     * @param {string} contentType - The content type
     * @param {string} encoding - The transfer encoding
     */
    parseSinglePart(body, contentType, encoding) {
        const decodedBody = this.decodeContent(body, encoding);
        
        if (contentType.includes('text/html')) {
            this.htmlBody = decodedBody;
        } else {
            this.textBody = decodedBody;
        }
    }

    /**
     * Decode content based on transfer encoding
     * @param {string} content - The encoded content
     * @param {string} encoding - The transfer encoding
     * @returns {string} Decoded content
     */
    decodeContent(content, encoding) {
        if (!encoding) return content;
        
        encoding = encoding.toLowerCase();
        
        if (encoding === 'quoted-printable') {
            return this.decodeQuotedPrintable(content);
        } else if (encoding === 'base64') {
            try {
                return this.decodeBase64(content);
            } catch (e) {
                console.error('Failed to decode base64 content:', e);
                return content;
            }
        }
        
        return content;
    }

    /**
     * Decode quoted-printable encoding
     * @param {string} content - The encoded content
     * @returns {string} Decoded content
     */
    decodeQuotedPrintable(content) {
        // Remove soft line breaks (=\n)
        let decoded = content.replace(/=\n/g, '');
        
        // Decode =XX hex sequences
        decoded = decoded.replace(/=([0-9A-Fa-f]{2})/g, (match, hex) => {
            return String.fromCharCode(parseInt(hex, 16));
        });
        
        return decoded;
    }

    /**
     * Format a header value for display
     * @param {string} name - Header name
     * @returns {string} Formatted header name
     */
    formatHeaderName(name) {
        return name.split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join('-');
    }

    /**
     * Get the parsed result
     * @returns {object} Parsed email object
     */
    getResult() {
        return {
            headers: this.headers,
            subject: this.headers['subject'] || '(No Subject)',
            from: this.headers['from'] || '',
            to: this.headers['to'] || '',
            cc: this.headers['cc'] || '',
            date: this.headers['date'] || '',
            htmlBody: this.htmlBody,
            textBody: this.textBody,
            attachments: this.attachments,
            hasHtml: !!this.htmlBody,
            hasText: !!this.textBody,
            hasAttachments: this.attachments.length > 0
        };
    }

    /**
     * Format file size for display
     * @param {number} bytes - Size in bytes
     * @returns {string} Formatted size
     */
    static formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    /**
     * Get file icon based on content type
     * @param {string} contentType - The content type
     * @returns {string} Emoji icon
     */
    static getFileIcon(contentType) {
        if (contentType.includes('csv') || contentType.includes('spreadsheet')) return '📊';
        if (contentType.includes('pdf')) return '📄';
        if (contentType.includes('image')) return '🖼️';
        if (contentType.includes('text')) return '📝';
        if (contentType.includes('zip') || contentType.includes('compressed')) return '📦';
        return '📎';
    }
}

// Export for use in app.js
window.EmailParser = EmailParser;
