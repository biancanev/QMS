console.log('JavaScript loaded successfully');

// Load recent documents on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, loading documents...');
    loadDocuments();
    
    // Verify all required elements exist
    const form = document.getElementById('uploadForm');
    const submitBtn = document.getElementById('submitBtn');
    
    if (!form) {
        console.error('Upload form not found!');
        return;
    }
    
    if (!submitBtn) {
        console.error('Submit button not found!');
        return;
    }
    
    console.log('All required elements found, setting up form handler');
});

document.getElementById('uploadForm')?.addEventListener('submit', async function(e) {
    console.log('Form submission started');
    e.preventDefault(); // This is crucial - prevents default form submission
    
    const submitBtn = document.getElementById('submitBtn');
    
    if (!submitBtn) {
        console.error('Submit button not found during submission!');
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading...';
    
    showResult('Uploading document...', 'loading');
    
    // Validate required fields
    const title = document.getElementById('title')?.value;
    const documentType = document.getElementById('documentType')?.value;
    const fileInput = document.getElementById('document');
    
    if (!title || !documentType || !fileInput?.files[0]) {
        showResult('Please fill in all required fields and select a file', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Upload Document';
        return;
    }
    
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', document.getElementById('description')?.value || '');
    formData.append('documentType', documentType);
    formData.append('category', document.getElementById('category')?.value || '');
    formData.append('document', fileInput.files[0]);
    
    const tags = document.getElementById('tags')?.value;
    if (tags && tags.trim()) {
        formData.append('tags', JSON.stringify(tags.split(',').map(t => t.trim())));
    }
    
    console.log('FormData prepared, making request...');
    
    try {
        const response = await fetch('/api/v1/documents', {
            method: 'POST',
            body: formData
        });
        
        console.log('Response received:', response.status);
        const result = await response.json();
        console.log('Response data:', result);
        
        if (response.ok) {
            showResult('Document uploaded successfully! Document Number: ' + result.document.documentNumber, 'success');
            document.getElementById('uploadForm')?.reset();
            loadDocuments(); // Refresh the document list
        } else {
            showResult('Error: ' + (result.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        console.error('Network error:', error);
        showResult('Network error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Upload Document';
    }
});

function showResult(message, type) {
    console.log('Showing result:', message, type);
    const resultDiv = document.getElementById('result');
    if (resultDiv) {
        resultDiv.innerHTML = `<div class="${type}">${message}</div>`;
    }
}

async function loadDocuments() {
    console.log('Loading documents...');
    try {
        const response = await fetch('/api/v1/documents');
        const data = await response.json();
        console.log('Documents loaded:', data);
        
        const documentsDiv = document.getElementById('documents');
        if (!documentsDiv) {
            console.error('Documents div not found');
            return;
        }
        
        if (data.documents && data.documents.length > 0) {
            documentsDiv.innerHTML = data.documents.map(doc => `
                <div style="border: 1px solid #ddd; padding: 10px; margin: 10px 0; border-radius: 4px;">
                    <h4>${doc.title} (${doc.documentNumber})</h4>
                    <p><strong>Type:</strong> ${doc.documentType} | <strong>Status:</strong> ${doc.status}</p>
                    <p><strong>File:</strong> ${doc.fileName}</p>
                    <p><strong>Created:</strong> ${new Date(doc.createdAt).toLocaleString()}</p>
                </div>
            `).join('');
        } else {
            documentsDiv.innerHTML = '<p>No documents uploaded yet.</p>';
        }
    } catch (error) {
        console.error('Error loading documents:', error);
        const documentsDiv = document.getElementById('documents');
        if (documentsDiv) {
            documentsDiv.innerHTML = '<p>Error loading documents.</p>';
        }
    }
}