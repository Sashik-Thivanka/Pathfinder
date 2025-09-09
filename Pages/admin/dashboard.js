/**
 * Modern Admin Dashboard JavaScript
 * Handles all dashboard functionality including User Management
 */

// Global variables
let currentApplications = [];
let currentJobs = [];
let currentUsers = [];

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
});

/**
 * Initialize the dashboard
 */
function initializeDashboard() {
    loadDashboardData();
    loadCategories();
    setupEventListeners();
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
    // Form submission
    const addJobForm = document.getElementById('addJobForm');
    if (addJobForm) {
        addJobForm.addEventListener('submit', handleAddJob);
    }
    
    // Modal close events
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
}

/**
 * Load dashboard statistics and recent activity
 */
async function loadDashboardData() {
    try {
        // Load application statistics
        const appResponse = await fetch('../../api/applications.php?action=stats');
        const appData = await appResponse.json();
        
        if (appData.success) {
            updateStatistics(appData.stats);
            displayRecentApplications(appData.stats.recent_applications);
        }

        // Load job statistics
        const jobResponse = await fetch('../../api/jobs.php?action=stats');
        const jobData = await jobResponse.json();
        
        if (jobData.success) {
            const activeJobsElement = document.getElementById('activeJobs');
            if (activeJobsElement) {
                activeJobsElement.textContent = jobData.stats.total_jobs || 0;
            }
        }

        // Load user statistics
        const userResponse = await fetch('../../api/users.php?action=stats');
        const userData = await userResponse.json();
        
        if (userData.success) {
            const totalUsersElement = document.getElementById('totalUsers');
            if (totalUsersElement) {
                totalUsersElement.textContent = userData.stats.total_users || 0;
            }
        }

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showNotification('Failed to load dashboard data', 'error');
    }
}

/**
 * Update statistics cards
 */
function updateStatistics(stats) {
    const totalAppsElement = document.getElementById('totalApplications');
    const pendingAppsElement = document.getElementById('pendingApplications');
    const monthlyAppsElement = document.getElementById('monthlyApplications');
    
    if (totalAppsElement) totalAppsElement.textContent = stats.total_applications || 0;
    if (pendingAppsElement) pendingAppsElement.textContent = stats.pending_applications || 0;
    if (monthlyAppsElement) monthlyAppsElement.textContent = stats.total_applications || 0;
}

/**
 * Display recent applications
 */
function displayRecentApplications(applications) {
    const container = document.getElementById('recentApplications');
    if (!container) return;
    
    if (!applications || applications.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-inbox"></i>
                </div>
                <h3>No Recent Applications</h3>
                <p>New applications will appear here</p>
            </div>
        `;
        return;
    }

    container.innerHTML = applications.map(app => `
        <div class="activity-item">
            <span class="activity-time">${timeAgo(app.applied_at)}</span>
            <p><strong>${escapeHtml(app.full_name)}</strong> applied for <em>${escapeHtml(app.title)}</em></p>
        </div>
    `).join('');
}

/**
 * Show different sections
 */
function showSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNavItem = document.querySelector(`[data-section="${sectionName}"]`);
    if (activeNavItem) {
        activeNavItem.parentElement.classList.add('active');
    }

    // Update sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    const targetSection = document.getElementById(sectionName + 'Section');
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Load section-specific data
    switch(sectionName) {
        case 'applications':
            loadApplications();
            break;
        case 'jobs':
            loadJobs();
            break;
        case 'users':
            loadUsers();
            break;
        case 'dashboard':
            loadDashboardData();
            break;
    }
}

/**
 * Load applications
 */
async function loadApplications() {
    const container = document.getElementById('applicationsList');
    if (!container) return;
    
    container.innerHTML = '<div class="loading-spinner">Loading applications...</div>';
    
    try {
        const response = await fetch('../../api/applications.php?action=list');
        const data = await response.json();
        
        if (data.success) {
            currentApplications = data.applications;
            displayApplications(currentApplications);
        } else {
            showEmptyState(container, 'No applications found', 'Applications will appear here when users apply for jobs');
        }
    } catch (error) {
        console.error('Error loading applications:', error);
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Error Loading Applications</h3>
                <p>Please try again later</p>
                <button class="btn-primary" onclick="loadApplications()">Retry</button>
            </div>
        `;
    }
}

/**
 * Display applications
 */
function displayApplications(applications) {
    const container = document.getElementById('applicationsList');
    if (!container) return;
    
    if (!applications || applications.length === 0) {
        showEmptyState(container, 'No Applications', 'Applications will appear here when users apply for jobs');
        return;
    }

    container.innerHTML = applications.map(app => `
        <div class="application-card">
            <div class="application-header">
                <div class="applicant-info">
                    <h4>${escapeHtml(app.full_name)}</h4>
                    <p class="job-title">${escapeHtml(app.job_title)} at ${escapeHtml(app.company)}</p>
                    <p class="application-date">Applied ${timeAgo(app.applied_at)}</p>
                </div>
                <div class="application-status">
                    <span class="status-badge ${app.status}">${capitalizeFirst(app.status)}</span>
                </div>
            </div>
            <div class="application-actions">
                <select class="status-select" onchange="updateApplicationStatus(${app.id}, this.value)">
                    <option value="pending" ${app.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="reviewed" ${app.status === 'reviewed' ? 'selected' : ''}>Reviewed</option>
                    <option value="shortlisted" ${app.status === 'shortlisted' ? 'selected' : ''}>Shortlisted</option>
                    <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                    <option value="hired" ${app.status === 'hired' ? 'selected' : ''}>Hired</option>
                </select>
                <button class="btn-primary btn-sm" onclick="viewApplicationDetails(${app.id})">
                    <i class="fas fa-eye"></i>
                    View Details
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Load users
 */
async function loadUsers() {
    const container = document.getElementById('usersList');
    if (!container) return;
    
    container.innerHTML = '<div class="loading-spinner">Loading users...</div>';
    
    try {
        const response = await fetch('../../api/users.php?action=list');
        const data = await response.json();
        
        if (data.success) {
            currentUsers = data.users;
            displayUsers(currentUsers);
        } else {
            showEmptyState(container, 'No users found', 'Registered users will appear here');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Error Loading Users</h3>
                <p>Please try again later</p>
                <button class="btn-primary" onclick="loadUsers()">Retry</button>
            </div>
        `;
    }
}

/**
 * Display users
 */
function displayUsers(users) {
    const container = document.getElementById('usersList');
    if (!container) return;
    
    if (!users || users.length === 0) {
        showEmptyState(container, 'No Users', 'Registered users will appear here');
        return;
    }

    container.innerHTML = users.map(user => `
        <div class="user-card">
            <div class="user-header">
                <div class="user-info">
                    <h4>${escapeHtml(user.full_name)}</h4>
                    <p class="user-email">
                        <i class="fas fa-envelope"></i>
                        ${escapeHtml(user.email)}
                    </p>
                    <p class="user-phone">
                        <i class="fas fa-phone"></i>
                        ${escapeHtml(user.phone || 'No phone number')}
                    </p>
                    <p class="user-date">
                        <i class="fas fa-calendar-alt"></i>
                        Registered ${user.registered_ago}
                    </p>
                </div>
                <div class="user-stats">
                    <div class="stat-item">
                        <span class="stat-number">${user.application_count}</span>
                        <span class="stat-label">Applications</span>
                    </div>
                </div>
            </div>
            <div class="user-actions">
                <button class="btn-primary btn-sm" onclick="viewUserDetails(${user.id})">
                    <i class="fas fa-eye"></i>
                    View Details
                </button>
                <button class="btn-danger btn-sm" onclick="confirmDeleteUser(${user.id}, '${escapeHtml(user.full_name)}')">
                    <i class="fas fa-trash-alt"></i>
                    Delete Account
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * View user details
 */
async function viewUserDetails(userId) {
    try {
        const response = await fetch(`../../api/users.php?action=get&id=${userId}`);
        const data = await response.json();
        
        if (data.success) {
            showUserDetailsModal(data.user);
        } else {
            showNotification('Failed to load user details', 'error');
        }
    } catch (error) {
        console.error('Error loading user details:', error);
        showNotification('Error loading user details', 'error');
    }
}

/**
 * Show user details modal
 */
function showUserDetailsModal(user) {
    const modal = document.getElementById('userModal') || createUserModal();
    const details = document.getElementById('userDetails');
    
    details.innerHTML = `
        <div class="user-details">
            <div class="user-details-section">
                <h4><i class="fas fa-user"></i> Personal Information</h4>
                <div class="details-grid">
                    <div class="detail-item">
                        <strong>Full Name:</strong> ${escapeHtml(user.full_name)}
                    </div>
                    <div class="detail-item">
                        <strong>Email:</strong> <a href="mailto:${escapeHtml(user.email)}">${escapeHtml(user.email)}</a>
                    </div>
                    <div class="detail-item">
                        <strong>Phone:</strong> 
                        ${user.phone ? `<a href="tel:${escapeHtml(user.phone)}">${escapeHtml(user.phone)}</a>` : 'Not provided'}
                    </div>
                    <div class="detail-item">
                        <strong>Registration Date:</strong> ${formatDate(user.created_at)}
                    </div>
                </div>
            </div>
            
            <div class="user-details-section">
                <h4><i class="fas fa-chart-bar"></i> Account Statistics</h4>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-number">${user.application_count}</div>
                        <div class="stat-label">Total Applications</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${user.hired_count || 0}</div>
                        <div class="stat-label">Successful Hires</div>
                    </div>
                </div>
            </div>
            
            ${user.recent_applications && user.recent_applications.length > 0 ? `
            <div class="user-details-section">
                <h4><i class="fas fa-briefcase"></i> Recent Applications</h4>
                <div class="applications-list">
                    ${user.recent_applications.map(app => `
                        <div class="application-item">
                            <div class="app-info">
                                <strong>${escapeHtml(app.job_title)}</strong> at ${escapeHtml(app.company)}
                            </div>
                            <div class="app-meta">
                                <span class="status-badge ${app.status}">${capitalizeFirst(app.status)}</span>
                                <span class="app-date">${timeAgo(app.applied_at)}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}
            
            <div class="user-actions-section">
                <button class="btn-danger" onclick="confirmDeleteUser(${user.id}, '${escapeHtml(user.full_name)}')">
                    <i class="fas fa-trash-alt"></i>
                    Delete User Account
                </button>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
    modal.style.display = 'flex';
}

/**
 * Create user modal if it doesn't exist
 */
function createUserModal() {
    const modal = document.createElement('div');
    modal.id = 'userModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>User Details</h3>
                <button class="modal-close" onclick="closeModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body" id="userDetails">
                <!-- User details will be loaded here -->
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

/**
 * Confirm user deletion
 */
function confirmDeleteUser(userId, userName) {
    const confirmed = confirm(
        `Are you sure you want to delete the account for "${userName}"?\n\n` +
        `This action will:\n` +
        `• Permanently delete the user's profile\n` +
        `• Remove all their job applications\n` +
        `• Cannot be undone\n\n` +
        `Type "DELETE" to confirm this action.`
    );
    
    if (confirmed) {
        const doubleConfirm = prompt(
            `To confirm deletion of "${userName}"'s account, please type "DELETE" (in capital letters):`
        );
        
        if (doubleConfirm === 'DELETE') {
            deleteUser(userId);
        } else if (doubleConfirm !== null) {
            showNotification('Account deletion cancelled - confirmation text did not match', 'warning');
        }
    }
}

/**
 * Delete user account
 */
async function deleteUser(userId) {
    try {
        const formData = new FormData();
        formData.append('action', 'delete');
        formData.append('id', userId);

        const response = await fetch('../../api/users.php', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message || 'User account deleted successfully', 'success');
            
            // Close modal if open
            closeModal();
            
            // Reload users list
            loadUsers();
            
            // Reload dashboard data to update statistics
            loadDashboardData();
        } else {
            showNotification(data.message || 'Failed to delete user account', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showNotification('Error deleting user account', 'error');
    }
}

/**
 * Search users
 */
function searchUsers(query) {
    if (!query.trim()) {
        displayUsers(currentUsers);
        return;
    }
    
    const filtered = currentUsers.filter(user => 
        user.full_name.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase()) ||
        (user.phone && user.phone.includes(query))
    );
    
    displayUsers(filtered);
}

// Add debounced search for users
const debouncedSearchUsers = debounce(searchUsers, 300);

/**
 * Filter applications by status
 */
function filterApplications() {
    const statusFilter = document.getElementById('statusFilter');
    if (!statusFilter) return;
    
    const status = statusFilter.value;
    
    let filtered = currentApplications;
    if (status !== 'all') {
        filtered = currentApplications.filter(app => app.status === status);
    }
    
    displayApplications(filtered);
}

/**
 * Update application status
 */
async function updateApplicationStatus(applicationId, newStatus) {
    try {
        const formData = new FormData();
        formData.append('action', 'update_status');
        formData.append('id', applicationId);
        formData.append('status', newStatus);

        const response = await fetch('../../api/applications.php', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            // Update the application in current list
            const app = currentApplications.find(a => a.id == applicationId);
            if (app) {
                app.status = newStatus;
            }
            
            // Update the status badge in UI
            const card = document.querySelector(`[onchange*="${applicationId}"]`).closest('.application-card');
            const badge = card.querySelector('.status-badge');
            badge.className = `status-badge ${newStatus}`;
            badge.textContent = capitalizeFirst(newStatus);
            
            showNotification('Application status updated successfully', 'success');
        } else {
            showNotification(data.message || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification('Error updating status', 'error');
    }
}

/**
 * View application details in modal
 */
async function viewApplicationDetails(applicationId) {
    try {
        const response = await fetch(`../../api/applications.php?action=get&id=${applicationId}`);
        const data = await response.json();
        
        if (data.success) {
            showApplicationModal(data.application);
        } else {
            showNotification('Failed to load application details', 'error');
        }
    } catch (error) {
        console.error('Error loading application details:', error);
        showNotification('Error loading application details', 'error');
    }
}

/**
 * Show application details modal
 */
function showApplicationModal(application) {
    const modal = document.getElementById('applicationModal');
    const details = document.getElementById('applicationDetails');
    
    if (!modal || !details) return;
    
    details.innerHTML = `
        <div class="application-details">
            <h4><i class="fas fa-briefcase"></i> Job Information</h4>
            <p><strong>Position:</strong> ${escapeHtml(application.job_title)}</p>
            <p><strong>Company:</strong> ${escapeHtml(application.company)}</p>
            <p><strong>Location:</strong> ${escapeHtml(application.location)}</p>
            
            <h4><i class="fas fa-user"></i> Applicant Information</h4>
            <p><strong>Name:</strong> ${escapeHtml(application.full_name)}</p>
            <p><strong>Email:</strong> <a href="mailto:${escapeHtml(application.email)}">${escapeHtml(application.email)}</a></p>
            <p><strong>Phone:</strong> <a href="tel:${escapeHtml(application.phone)}">${escapeHtml(application.phone)}</a></p>
            <p><strong>Address:</strong> ${escapeHtml(application.address)}</p>
            
            <h4><i class="fas fa-info-circle"></i> Application Details</h4>
            <p><strong>Status:</strong> <span class="status-badge ${application.status}">${capitalizeFirst(application.status)}</span></p>
            <p><strong>Applied:</strong> ${formatDate(application.applied_at)} (${timeAgo(application.applied_at)})</p>
            
            <h4><i class="fas fa-comment"></i> Additional Information</h4>
            <p>${escapeHtml(application.additional_info).replace(/\n/g, '<br>')}</p>
            
            <h4><i class="fas fa-paperclip"></i> Uploaded Documents</h4>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 200px;">
                    <p><i class="fas fa-file-pdf"></i> <strong>CV/Resume:</strong></p>
                    <p style="font-size: 0.9rem; color: var(--text-secondary);">${application.cv_file}</p>
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <p><i class="fas fa-file-alt"></i> <strong>Cover Letter:</strong></p>
                    <p style="font-size: 0.9rem; color: var(--text-secondary);">${application.motivation_file}</p>
                </div>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
    modal.style.display = 'flex';
}

/**
 * Load jobs
 */
async function loadJobs() {
    const container = document.getElementById('jobsList');
    if (!container) return;
    
    container.innerHTML = '<div class="loading-spinner">Loading jobs...</div>';
    
    try {
        const response = await fetch('../../api/jobs.php?action=list');
        const data = await response.json();
        
        if (data.success) {
            currentJobs = data.jobs;
            displayJobs(currentJobs);
        } else {
            showEmptyState(container, 'No jobs found', 'Create your first job posting to get started');
        }
    } catch (error) {
        console.error('Error loading jobs:', error);
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Error Loading Jobs</h3>
                <p>Please try again later</p>
                <button class="btn-primary" onclick="loadJobs()">Retry</button>
            </div>
        `;
    }
}

/**
 * Display jobs
 */
function displayJobs(jobs) {
    const container = document.getElementById('jobsList');
    if (!container) return;
    
    if (!jobs || jobs.length === 0) {
        showEmptyState(container, 'No Jobs Posted', 'Create your first job posting to get started');
        return;
    }

    container.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-info">
                    <h4>${escapeHtml(job.title)}</h4>
                    <p class="job-company">${escapeHtml(job.company)} • ${escapeHtml(job.location)}</p>
                    <p class="job-date">
                        <i class="fas fa-calendar-alt"></i>
                        Posted ${timeAgo(job.created_at)}
                    </p>
                </div>
                <div class="job-status">
                    <span class="status-badge ${job.is_active ? 'shortlisted' : 'rejected'}">
                        ${job.is_active ? 'Active' : 'Inactive'}
                    </span>
                </div>
            </div>
            <div class="job-meta">
                <p><strong>Type:</strong> ${escapeHtml(job.job_type)}</p>
                <p><strong>Category:</strong> ${escapeHtml(job.category_name || 'General')}</p>
                <p><strong>Salary:</strong> ${job.salary_range}</p>
            </div>
            <div class="job-actions">
                <button class="btn-${job.is_active ? 'warning' : 'success'} btn-sm" 
                        onclick="toggleJobStatus(${job.id}, ${job.is_active})">
                    <i class="fas fa-${job.is_active ? 'pause' : 'play'}"></i>
                    ${job.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button class="btn-danger btn-sm" onclick="deleteJob(${job.id})">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Toggle job status (active/inactive)
 */
async function toggleJobStatus(jobId, currentStatus) {
    const newStatus = currentStatus ? 0 : 1;
    const action = currentStatus ? 'deactivate' : 'activate';
    
    if (!confirm(`Are you sure you want to ${action} this job?`)) return;
    
    try {
        const formData = new FormData();
        formData.append('action', 'update');
        formData.append('id', jobId);
        formData.append('is_active', newStatus);

        const response = await fetch('../../api/jobs.php', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`Job ${action}d successfully`, 'success');
            loadJobs(); // Reload jobs list
        } else {
            showNotification(`Failed to ${action} job`, 'error');
        }
    } catch (error) {
        console.error(`Error ${action}ing job:`, error);
        showNotification(`Error ${action}ing job`, 'error');
    }
}

/**
 * Delete job
 */
async function deleteJob(jobId) {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) return;
    
    try {
        const formData = new FormData();
        formData.append('action', 'delete');
        formData.append('id', jobId);

        const response = await fetch('../../api/jobs.php', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification('Job deleted successfully', 'success');
            loadJobs(); // Reload jobs list
        } else {
            showNotification('Failed to delete job', 'error');
        }
    } catch (error) {
        console.error('Error deleting job:', error);
        showNotification('Error deleting job', 'error');
    }
}

/**
 * Load categories for the add job form
 */
async function loadCategories() {
    try {
        const response = await fetch('../../api/jobs.php?action=categories');
        const data = await response.json();
        
        if (data.success) {
            const select = document.getElementById('categorySelect');
            if (select) {
                select.innerHTML = '<option value="">Select Category</option>' +
                    data.categories.map(cat => 
                        `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`
                    ).join('');
            }
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

/**
 * Handle add job form submission
 */
async function handleAddJob(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitButton = form.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    
    // Show loading state
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding Job...';
    
    try {
        const formData = new FormData(form);
        formData.append('action', 'add');
        
        const response = await fetch('../../api/jobs.php', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification('Job added successfully!', 'success');
            form.reset();
            showSection('jobs'); // Switch to jobs section
        } else {
            showNotification(data.message || 'Failed to add job', 'error');
        }
    } catch (error) {
        console.error('Error adding job:', error);
        showNotification('Error adding job', 'error');
    } finally {
        // Reset button state
        submitButton.disabled = false;
        submitButton.innerHTML = originalText;
    }
}

/**
 * Clear the add job form
 */
function clearForm() {
    const form = document.getElementById('addJobForm');
    if (form) {
        form.reset();
    }
}

/**
 * Close modal
 */
function closeModal() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.classList.remove('active');
        modal.style.display = 'none';
    });
}

/**
 * Admin logout
 */
function adminLogout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear any stored session data
        localStorage.removeItem('admin_session');
        sessionStorage.clear();
        
        // Call server logout
        fetch('../../includes/session.php?action=logout')
            .then(() => {
                window.location.href = '../auth/signin.html';
            })
            .catch(() => {
                // Even if server call fails, redirect to login
                window.location.href = '../auth/signin.html';
            });
    }
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    showAdvancedNotification(message, type);
}

/**
 * Show empty state
 */
function showEmptyState(container, title, description) {
    container.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">
                <i class="fas fa-inbox"></i>
            </div>
            <h3>${title}</h3>
            <p>${description}</p>
        </div>
    `;
}

/**
 * Utility Functions
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function timeAgo(datetime) {
    const now = new Date();
    const past = new Date(datetime);
    const diffInSeconds = Math.floor((now - past) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return Math.floor(diffInSeconds / 60) + ' minutes ago';
    if (diffInSeconds < 86400) return Math.floor(diffInSeconds / 3600) + ' hours ago';
    if (diffInSeconds < 604800) return Math.floor(diffInSeconds / 86400) + ' days ago';
    if (diffInSeconds < 2592000) return Math.floor(diffInSeconds / 604800) + ' weeks ago';
    return Math.floor(diffInSeconds / 2592000) + ' months ago';
}

function formatDate(datetime) {
    return new Date(datetime).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Enhanced notification system
 */
function showAdvancedNotification(message, type = 'info', duration = 4000) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border: 1px solid #dee2e6;
        border-left: 4px solid ${getNotificationColor(type)};
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        padding: 1rem;
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        min-width: 300px;
        max-width: 500px;
        animation: slideInRight 0.3s ease;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, duration);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function getNotificationColor(type) {
    const colors = {
        success: '#28a745',
        error: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8'
    };
    return colors[type] || '#17a2b8';
}

/**
 * Performance optimization: Debounce function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export functions for users
function exportUsers() {
    if (currentUsers.length === 0) {
        showNotification('No users to export', 'warning');
        return;
    }
    
    const csvContent = "data:text/csv;charset=utf-8," 
        + "Name,Email,Phone,Registration Date,Applications Count\n"
        + currentUsers.map(user => 
            `"${user.full_name}","${user.email}","${user.phone || ''}","${user.created_at}","${user.application_count}"`
        ).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "users.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Users exported successfully', 'success');
}

// Auto-refresh functionality
let autoRefreshInterval;

function startAutoRefresh() {
    autoRefreshInterval = setInterval(() => {
        const activeSection = document.querySelector('.content-section.active');
        if (activeSection) {
            const sectionId = activeSection.id;
            if (sectionId === 'dashboardSection') {
                loadDashboardData();
            } else if (sectionId === 'applicationsSection') {
                loadApplications();
            } else if (sectionId === 'jobsSection') {
                loadJobs();
            } else if (sectionId === 'usersSection') {
                loadUsers();
            }
        }
    }, 300000); // 5 minutes
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// Initialize auto-refresh when page loads
document.addEventListener('DOMContentLoaded', function() {
    startAutoRefresh();
});

// Clean up when page unloads
window.addEventListener('beforeunload', function() {
    stopAutoRefresh();
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
        switch(e.key) {
            case '1':
                e.preventDefault();
                showSection('dashboard');
                break;
            case '2':
                e.preventDefault();
                showSection('applications');
                break;
            case '3':
                e.preventDefault();
                showSection('jobs');
                break;
            case '4':
                e.preventDefault();
                showSection('users');
                break;
            case '5':
                e.preventDefault();
                showSection('add-job');
                break;
        }
    }
});