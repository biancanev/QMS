let currentToken = localStorage.getItem('qms_token');
let currentUser = null;

// Show result messages function (ADD THIS)
function showResult(elementId, message, type) {
    console.log('Showing result:', message, type);
    const resultDiv = document.getElementById(elementId);
    if (resultDiv) {
        resultDiv.className = `result ${type}`;
        resultDiv.innerHTML = message;
        resultDiv.style.display = 'block';
        
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                resultDiv.style.display = 'none';
            }, 5000);
        }
    } else {
        console.error('Result element not found:', elementId);
    }
}

// Show user information
function showUserInfo() {
    console.log('Showing user info for:', currentUser);
    
    if (!currentUser) {
        console.error('No current user to display');
        return;
    }
    
    const userInfo = document.getElementById('userInfo');
    const userDetails = document.getElementById('userDetails');
    
    if (!userInfo || !userDetails) {
        console.error('User info elements not found in DOM');
        console.log('Available elements:', {
            userInfo: !!userInfo,
            userDetails: !!userDetails
        });
        return;
    }
    
    const roleLabels = {
        'ADMIN': 'Administrator',
        'QUALITY_MANAGER': 'Quality Manager',
        'ENGINEER': 'Engineer',
        'TECHNICIAN': 'Technician',
        'VIEWER': 'Viewer'
    };
    
    userDetails.innerHTML = `
        <div class="user-detail"><strong>Name:</strong> ${currentUser.firstName} ${currentUser.lastName}</div>
        <div class="user-detail"><strong>Email:</strong> ${currentUser.email}</div>
        <div class="user-detail"><strong>Role:</strong> ${roleLabels[currentUser.role] || currentUser.role}</div>
        <div class="user-detail"><strong>Department:</strong> ${currentUser.department || 'Not specified'}</div>
        <div class="user-detail"><strong>Job Title:</strong> ${currentUser.jobTitle || 'Not specified'}</div>
        <div class="user-detail"><strong>Status:</strong> ${currentUser.status}</div>
        <div class="user-detail"><strong>Last Login:</strong> ${currentUser.lastLogin ? new Date(currentUser.lastLogin).toLocaleString() : 'First login'}</div>
        <div class="user-detail"><strong>Token:</strong> ${currentToken.substring(0, 20)}...</div>
    `;
    
    userInfo.style.display = 'block';
    console.log('User info displayed successfully');
}

// Logout function
function logout() {
    console.log('Logging out user');
    
    currentToken = null;
    currentUser = null;
    localStorage.removeItem('qms_token');
    
    const userInfo = document.getElementById('userInfo');
    if (userInfo) {
        userInfo.style.display = 'none';
    }
    
    showResult('loginResult', '👋 Logged out successfully', 'info');
    
    // Clear any existing results after a delay
    setTimeout(() => {
        const loginResult = document.getElementById('loginResult');
        const registerResult = document.getElementById('registerResult');
        if (loginResult) loginResult.style.display = 'none';
        if (registerResult) registerResult.style.display = 'none';
    }, 3000);
}

// Validate stored token
async function validateToken() {
    console.log('Validating stored token...');
    
    try {
        const response = await fetch('/api/v1/auth/me', {
            headers: {
                'Authorization': `Bearer ${currentToken}`
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            console.log('Token validation successful:', result);
            currentUser = result.user;
            showUserInfo();
        } else {
            console.log('Token validation failed, clearing token');
            logout();
        }
    } catch (error) {
        console.error('Token validation error:', error);
        logout();
    }
}

// Check if user is already logged in
document.addEventListener('DOMContentLoaded', function() {
    if (currentToken) {
        validateToken();
    }
});

// Login form handler - Make sure this is working
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault(); // THIS IS CRITICAL - prevents default form submission
    
    console.log('Login form submitted via JavaScript'); // Add this for debugging
    
    const submitBtn = document.getElementById('loginBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';
    
    try {
        const formData = {
            email: document.getElementById('loginEmail').value.trim(),
            password: document.getElementById('loginPassword').value
        };
        
        console.log('Making POST request to /api/v1/auth/login'); // Debug log
        
        const response = await fetch('/api/v1/auth/login', {
            method: 'POST', // Explicitly POST
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showResult('loginResult', `✅ Login successful! Welcome back, ${result.user.firstName}!`, 'success');
            
            // Store token and user info
            currentToken = result.token;
            currentUser = result.user;
            localStorage.setItem('qms_token', currentToken);
            
            // Clear form
            document.getElementById('loginForm').reset();
            
            // Show user info
            showUserInfo();
            
        } else {
            throw new Error(result.error || 'Login failed');
        }
        
    } catch (error) {
        console.error('Login error:', error);
        showResult('loginResult', `❌ Login failed: ${error.message}`, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
    }
});