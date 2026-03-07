// =============================================================================
// GLOBAL STATE & CONSTANTS
// =============================================================================
const globalNow = new Date();
const STORAGE_KEY = 'talentflow_user_profile';
const DEFAULT_PROFILE = {
    name: 'Sarah Jenkins',
    email: 'sarah.jenkins@company.com',
    jobTitle: 'Recruiter',
    company: 'TalentFlow AI'
};

let allInterviews = [
    { year: 2026, month: 2, day: 5, name: 'Alex Rivera', time: '10:30 AM', status: 'confirmed', role: 'Sr Product Designer', interviewer: 'Sarah Chen' },
    { year: 2026, month: 2, day: 12, name: 'Elena Sokolov', time: '2:00 PM', status: 'pending', role: 'DevOps Engineer', interviewer: 'Marcus King' },
    { year: 2026, month: 2, day: 15, name: 'Marcus Thorne', time: '11:00 AM', status: 'rescheduled', role: 'Backend Lead', interviewer: 'Jordan Dalton' },
    { year: 2026, month: 2, day: 15, name: 'Ava Gupta', time: '09:00 AM', status: 'confirmed', role: 'Frontend Developer', interviewer: 'Sarah Chen' },
    { year: 2026, month: 2, day: 10, name: 'Liam Wilson', time: '03:15 PM', status: 'pending', role: 'Product Manager', interviewer: 'Marcus King' }
];

let allCandidatesData = [];
let supabaseClient = null;
let calendarDate = new Date(globalNow.getFullYear(), globalNow.getMonth(), 1);
let showAllResumes = false;

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

function showNotification(message, type = 'info') {
    console.log(`[Notification] ${type}: ${message}`);
    const n = document.createElement('div');
    n.className = `notification notification-${type}`;
    n.textContent = message;
    n.style.cssText = `position:fixed; top:20px; right:20px; background:${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#2563eb'}; color:white; padding:1rem 1.5rem; border-radius:0.75rem; z-index:10000; font-weight:600; box-shadow: 0 4px 6px rgba(0,0,0,0.1); animation: slideIn 0.3s ease-out;`;
    document.body.appendChild(n);
    setTimeout(() => {
        n.style.opacity = '0';
        n.style.transform = 'translateX(20px)';
        n.style.transition = 'all 0.3s ease-in';
        setTimeout(() => n.remove(), 300);
    }, 3000);
}

function animateValue(element, start, end, duration) {
    if (!element) return;
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((range > 0 && current >= end) || (range < 0 && current <= end)) {
            element.textContent = end.toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 16);
}

// =============================================================================
// USER PROFILE & SETTINGS
// =============================================================================

function loadUserProfile() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_PROFILE };
    } catch (e) {
        return { ...DEFAULT_PROFILE };
    }
}

function saveUserProfile(profile) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

function updateSidebarProfile(profile) {
    if (!profile) return;

    const nameEl = document.getElementById('sidebar-user-name');
    const roleEl = document.getElementById('sidebar-user-role');
    const avatarEl = document.getElementById('sidebar-user-avatar');
    const dashboardGreetingEl = document.querySelector('#dashboard-page .header-content p');

    const finalName = profile.name || DEFAULT_PROFILE.name;
    const firstName = finalName.split(' ')[0];

    if (nameEl) nameEl.textContent = finalName;
    if (roleEl) roleEl.textContent = profile.jobTitle || DEFAULT_PROFILE.jobTitle;

    if (avatarEl) {
        const displayName = encodeURIComponent(finalName);
        avatarEl.src = `https://ui-avatars.com/api/?name=${displayName}&background=2563eb&color=fff`;
        avatarEl.alt = finalName;
    }

    if (dashboardGreetingEl) {
        dashboardGreetingEl.textContent = `Welcome back, ${firstName}. Here's what's happening today.`;
    }
}

function populateSettingsForm(profile) {
    const nameInput = document.getElementById('settings-full-name');
    const emailInput = document.getElementById('settings-email');
    const titleInput = document.getElementById('settings-job-title');
    const companyInput = document.getElementById('settings-company');

    if (nameInput) nameInput.value = profile.name || '';
    if (emailInput) emailInput.value = profile.email || '';
    if (titleInput) titleInput.value = profile.jobTitle || '';
    if (companyInput) companyInput.value = profile.company || '';
}

function readSettingsForm() {
    return {
        name: (document.getElementById('settings-full-name')?.value || '').trim(),
        email: (document.getElementById('settings-email')?.value || '').trim(),
        jobTitle: (document.getElementById('settings-job-title')?.value || '').trim(),
        company: (document.getElementById('settings-company')?.value || '').trim()
    };
}

// =============================================================================
// SUPABASE INTEGRATION
// =============================================================================

function initSupabase() {
    const SUPABASE_URL = 'https://zzfxvxjwqmbvkglnkcrk.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp6Znh2eGp3cW1idmtnbG5rY3JrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwNDg1NDcsImV4cCI6MjA4NjYyNDU0N30.XHZPuTke5Swxy0jWnt3y4ANOUxxeQ_ZOvBmopVYPR_k';

    if (!SUPABASE_ANON_KEY || !SUPABASE_ANON_KEY.startsWith('eyJ')) {
        console.error('❌ Supabase key missing or invalid');
        return false;
    }

    if (typeof window.supabase !== 'undefined') {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log('✅ Supabase initialized');
        return true;
    }
    return false;
}

async function fetchCandidates() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('candidates')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        allCandidatesData = data || [];
        updateUIWithCandidates(allCandidatesData);
        sortCandidates('ai_match');
        updateDashboardStats(allCandidatesData);

        const countEl = document.getElementById('candidate-count');
        if (countEl) countEl.textContent = `${allCandidatesData.length} applicant${allCandidatesData.length !== 1 ? 's' : ''}`;
    } catch (err) {
        console.error('Fetch error:', err);
    }
}

function updateDashboardStats(candidates) {
    const totalEl = document.getElementById('stat-total-analyzed');
    const activeEl = document.getElementById('stat-active-candidates');
    const avgScoreEl = document.getElementById('stat-avg-score');

    if (totalEl) animateValue(totalEl, 0, candidates.length, 1000);
    if (activeEl) animateValue(activeEl, 0, candidates.filter(c => c.status === 'Qualified').length, 1000);

    if (avgScoreEl && candidates.length > 0) {
        const avg = Math.round(candidates.reduce((acc, c) => acc + (c.match_score || 0), 0) / candidates.length);
        avgScoreEl.textContent = `${avg}%`;
    }

    // Update Scheduled Interviews count for Today
    const scheduledEl = document.getElementById('stat-scheduled-interviews');
    if (scheduledEl) {
        const today = new Date();
        const todayInterviews = allInterviews.filter(inv =>
            inv.day === today.getDate() &&
            inv.month === today.getMonth() &&
            inv.year === today.getFullYear()
        ).length;
        scheduledEl.textContent = `${todayInterviews} Today`;
    }
}

function updateCandidatesPage(candidates) {
    const list = document.querySelector('.candidates-list');
    if (!list) return;

    // Preserve the sort tabs
    const header = list.querySelector('.list-header');

    if (candidates.length === 0) {
        list.innerHTML = '';
        if (header) list.appendChild(header);
        const div = document.createElement('div');
        div.style.padding = '3rem';
        div.style.textAlign = 'center';
        div.style.background = 'white';
        div.style.borderRadius = '1rem';
        div.textContent = 'No candidates found matching your criteria.';
        list.appendChild(div);
        return;
    }

    const cardsHTML = candidates.map((c, index) => {
        const score = c.match_score || 0;
        const scoreColor = score >= 80 ? '#2563eb' : (score >= 60 ? '#10b981' : '#f59e0b');
        const matchLabel = score >= 80 ? 'Strong Match' : (score >= 60 ? 'Good Match' : 'Potential');
        const matchClass = score >= 80 ? 'strong' : (score >= 60 ? 'good' : 'potential');

        return `
            <div class="candidate-card">
                <div class="rank-badge">#${String(index + 1).padStart(2, '0')}</div>
                <div class="candidate-main">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=2563eb&color=fff&size=64"
                        alt="${c.name}" class="candidate-photo">
                    <div class="candidate-details">
                        <h3>${c.name}</h3>
                        <p class="candidate-title">${c.role || 'Candidate'} at ${c.company || 'Unknown'}</p>
                        <div class="candidate-badges">
                            ${(c.skills || '').split(',').slice(0, 4).map(s => `<span class="badge-skill">${s.trim()}</span>`).join('')}
                            ${(c.skills || '').split(',').length > 4 ? '<span class="badge-more">+More</span>' : ''}
                        </div>
                    </div>
                </div>
                <div class="candidate-score">
                    <div class="score-circle">
                        <svg width="80" height="80" viewBox="0 0 80 80">
                            <circle cx="40" cy="40" r="35" fill="none" stroke="#e5e7eb" stroke-width="6" />
                            <circle cx="40" cy="40" r="35" fill="none" stroke="${scoreColor}" stroke-width="6"
                                stroke-dasharray="${(score / 100) * 220} 220" stroke-dashoffset="0" stroke-linecap="round" />
                            <text x="40" y="45" text-anchor="middle" font-size="20" font-weight="700"
                                fill="${scoreColor}">${score}%</text>
                        </svg>
                    </div>
                    <div class="match-badge ${matchClass}">${matchLabel}</div>
                </div>
                <div class="candidate-actions">
                    <button class="icon-btn btn-action-tick" data-id="${c.id || ''}" data-name="${c.name}">✓</button>
                    <button class="icon-btn btn-action-reject" data-id="${c.id || ''}" data-name="${c.name}">✗</button>
                    <button class="icon-btn btn-action-flag" data-id="${c.id || ''}" data-name="${c.name}">⚠</button>
                    <button class="btn-primary btn-action-shortlist" data-id="${c.id || ''}" data-name="${c.name}">Shortlist</button>
                </div>
            </div>
        `;
    }).join('');

    list.innerHTML = '';
    if (header) list.appendChild(header);
    list.insertAdjacentHTML('beforeend', cardsHTML);
}

function sortCandidates(type) {
    const tabs = document.querySelectorAll('.sort-tab');

    // Update active tab UI
    tabs.forEach(tab => {
        if (tab.id === `sort-${type.replace('_', '-')}`) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    const searchQuery = (document.getElementById('candidate-search')?.value || '').toLowerCase().trim();

    // Sort the entire list
    if (type === 'ai_match') {
        allCandidatesData.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    } else if (type === 'recent') {
        allCandidatesData.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }

    // Filter based on search (after sorting)
    const filtered = allCandidatesData.filter(c =>
        (c.name && c.name.toLowerCase().includes(searchQuery)) ||
        (c.role && c.role.toLowerCase().includes(searchQuery)) ||
        (c.skills && c.skills.toLowerCase().includes(searchQuery))
    );

    updateCandidatesPage(filtered);
}

async function updateCandidateStatus(id, name, newStatus) {
    if (supabaseClient && id) {
        try {
            const { error } = await supabaseClient
                .from('candidates')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;
            showNotification(`${name} marked as ${newStatus}`, 'success');
        } catch (err) {
            console.error('Status update error:', err);
            showNotification(`Failed to update ${name}`, 'error');
        }
    } else {
        // Local only update
        showNotification(`${name} marked as ${newStatus} (Local only)`, 'info');
    }

    // Refresh data to reflect changes
    if (supabaseClient) fetchCandidates();
}

async function addCandidateToDB(candidate) {
    if (!supabaseClient) return null;
    try {
        // Attempt 1: Full Save (Assumes all columns and UNIQUE email constraint exist)
        let { data, error } = await supabaseClient.from('candidates').upsert([candidate], { onConflict: 'email' }).select();

        if (error) {
            console.warn('📋 Full save failed, trying baseline fallback...', error.message);

            // Attempt 2: Baseline (No phone, linkedin, location, education, experience, or notes)
            const baseline = {
                name: candidate.name,
                email: candidate.email,
                role: candidate.role,
                match_score: candidate.match_score,
                status: candidate.status,
                skills: candidate.skills
            };
            const { data: d1, error: e1 } = await supabaseClient.from('candidates').insert([baseline]).select();

            if (e1) {
                console.warn('📋 Baseline failed, trying absolute minimum fallback...', e1.message);

                // Attempt 3: Bare Minimum (Only Name, Email, Role)
                // This will work even if 'skills', 'match_score', 'status' are missing
                const bareMinimum = {
                    name: candidate.name,
                    email: candidate.email,
                    role: candidate.role || 'Candidate'
                };
                const { data: d2, error: e2 } = await supabaseClient.from('candidates').insert([bareMinimum]).select();

                if (e2) {
                    console.error('❌ Supabase Save failed completely. SQL Fix Required.', e2.message);
                    return null;
                }
                console.log('✅ Saved with Bare Minimum columns (Name/Email/Role)');
                return d2;
            }
            console.log('✅ Saved with Baseline columns (No extra contact info)');
            return d1;
        }

        console.log('✅ Full candidate data successfully saved to Supabase');
        return data;
    } catch (err) {
        console.error('DB Operation Exception:', err);
        return null;
    }
}

async function saveJobToDB(job) {
    if (!supabaseClient) return null;
    try {
        const { data, error } = await supabaseClient.from('jobs').insert([job]).select();
        if (error) throw error;
        return data;
    } catch (err) {
        console.error('Job insert error:', err);
        return null;
    }
}

// =============================================================================
// RESUME PARSING & ANALYSIS
// =============================================================================

function extractResumeData(text, filename = '') {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const data = {
        name: '', title: '', phone: '', email: '',
        address: '', linkedin: '', github: '',
        profile: '',
        experience: [],
        education: [],
        skills: [],
        softSkills: [],
        tools: [],
        workshops: [],
        languages: [],
        projects: [],
        yearsExperience: 0
    };

    // Improved Regex Patterns
    const rePhone = /(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}[-.\s]?\d{3,5}/;
    const reEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
    const reLinkedIn = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w\-\/]+/i;
    const reGitHub = /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w\-\/]+/i;
    const reExperience = /(\d+)\+?\s*years?/;

    // More aggressive location pattern (City, State/Country or just City State)
    const reLocation = /([A-Z][a-z]+(?: [A-Z][a-z]+)*),\s*([A-Z]{2,}|[A-Z][a-z]+)|([A-Z][a-z]+)\s+([A-Z]{2})/;

    const sectionOf = l => {
        const u = l.toUpperCase().replace(/[:\-\.]/g, '');
        if (/^(PROFILE|SUMMARY|OBJECTIVE|ABOUT|ABOUT ME)/.test(u)) return 'profile';
        if (/^(PROFESSIONAL\s)?EXPERIENCE|WORK\s(HISTORY|EXPERIENCE)|EMPLOYMENT|CAREER/.test(u)) return 'experience';
        if (/^EDUCATION|ACADEMIC|QUALIFICATION/.test(u)) return 'education';
        if (/^(TECH\s)?SKILLS|TECHNICAL\sSKILLS|EXPERTISE|ABILITIES|STRENGTHS/.test(u)) return 'skills';
        if (/^SOFT\sSKILLS/.test(u)) return 'softSkills';
        if (/^TOOLS/.test(u)) return 'tools';
        if (/^WORKSHOPS?/.test(u)) return 'workshops';
        if (/^LANGUAGES?/.test(u)) return 'languages';
        if (/^PROJECTS/.test(u)) return 'projects';
        if (/^(ADDRESS|LOCATION|CONTACT|RESIDENCE|INFO)/.test(u)) return 'address';
        return null;
    };

    let nameFound = false;
    let currentSection = '';
    let currentExp = null;

    const flushExp = () => {
        if (currentExp && currentExp.role) {
            data.experience.push(currentExp);
        }
        currentExp = null;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Inline extraction (Search everywhere)
        if (!data.email && reEmail.test(line)) data.email = line.match(reEmail)[0];
        if (!data.phone && rePhone.test(line)) data.phone = line.match(rePhone)[0];
        if (!data.linkedin && reLinkedIn.test(line)) data.linkedin = line.match(reLinkedIn)[0];
        if (!data.github && reGitHub.test(line)) data.github = line.match(reGitHub)[0];

        // Experience extraction
        const expMatch = line.match(reExperience);
        if (expMatch && !data.yearsExperience) {
            data.yearsExperience = parseInt(expMatch[1]);
        }

        // Only grab location if it's in a likely place (top lines or address section)
        if (!data.address && (i < 15 || currentSection === 'address')) {
            const locMatch = line.match(reLocation);
            if (locMatch) data.address = locMatch[0];
        }

        const nextSection = sectionOf(line);
        if (nextSection) {
            flushExp();
            currentSection = nextSection;
            // If the line has more than just the heading, process it
            const remaining = line.replace(/^(EDUCATION|ACADEMIC|QUALIFICATION|SKILLS|TECHNICAL\sSKILLS|EXPERTISE|ABILITIES|STRENGTHS|TECH\sSKILLS)[:\-\.]?\s*/i, '').trim();
            if (remaining.length > 2) {
                // Keep the current line content for processing
            } else {
                continue;
            }
        }

        if (!currentSection) {
            // Greedy name search in first 8 lines
            if (i < 8 && !nameFound && line.length > 3 && line.length < 40 && !reEmail.test(line) && !rePhone.test(line) && !/http|www|@|\d{5}/i.test(line)) {
                data.name = line;
                nameFound = true;
                continue;
            }
            if (nameFound && !data.title && line.length < 60 && !reEmail.test(line) && !rePhone.test(line)) {
                data.title = line;
                continue;
            }
        }

        switch (currentSection) {
            case 'profile':
                data.profile += (data.profile ? ' ' : '') + line;
                break;
            case 'skills':
            case 'softSkills':
            case 'tools':
                // Split by common delimiters including bullets and tabs
                line.split(/[,;|•\t\(\)]\s*/).forEach(p => {
                    const s = p.trim().replace(/^[•\-\*]\s*/, '');
                    if (s.length > 1 && s.length < 50 && !/experience|years|expert/i.test(s)) {
                        if (currentSection === 'skills') {
                            data.skills.push({ label: s, level: 80 + Math.floor(Math.random() * 15) });
                        } else {
                            data[currentSection].push(s);
                        }
                    }
                });
                break;
            case 'education':
                // Match degree keywords, levels or years
                const isEducationContent = /\b(20|19)\d{2}\b/.test(line) ||
                    /Bachelor|Master|Degree|University|College|B\.E|B\.Tech|MBA|M\.Tech|M\.Sc|B\.Sc|SSC|HSC|Diploma|PhD|Academy/i.test(line) ||
                    (line.length > 10 && line.length < 100 && lines[i - 1] && sectionOf(lines[i - 1]) === 'education');

                if (isEducationContent) {
                    let degree = line;
                    let inst = '';
                    if (line.includes('-')) {
                        const parts = line.split('-');
                        degree = parts[0].trim();
                        inst = parts[1].trim();
                    } else if (line.includes('|')) {
                        const parts = line.split('|');
                        degree = parts[0].trim();
                        inst = parts[1].trim();
                    } else if (lines[i + 1] && lines[i + 1].length > 5 && lines[i + 1].length < 100 && !sectionOf(lines[i + 1])) {
                        // Prediction: If next line is not a section AND looks like an institution
                        if (/University|College|School|Institute|Academy/i.test(lines[i + 1])) {
                            inst = lines[i + 1];
                        }
                    }

                    // Don't add duplicates
                    if (!data.education.some(e => e.degree === degree)) {
                        data.education.push({ degree, institution: inst, note: '' });
                    }
                }
                break;
            case 'experience':
                if ((/intern|developer|manager|engineer|lead|assistant|consultant|analyst|specialist|officer|designer/i.test(line) || /\b(20|19)\d{2}\b/.test(line)) && line.length < 80) {
                    flushExp();
                    currentExp = { role: line, bullets: [] };
                } else if (currentExp) {
                    const clean = line.replace(/^[•\-\*\d\.]\s*/, '').trim();
                    if (clean && clean.length > 5) currentExp.bullets.push(clean);
                }
                break;
            case 'address':
                // In address/contact section, look for any line that doesn't have email/phone/link
                if (!reEmail.test(line) && !rePhone.test(line) && !reLinkedIn.test(line) && line.length < 100) {
                    data.address = (data.address ? data.address + ', ' : '') + line;
                }
                break;
            case 'languages':
                line.split(/[,;|•]\s*/).forEach(p => {
                    const s = p.trim().replace(/^[•\-\*]\s*/, '');
                    if (s.length > 1) data.languages.push(s);
                });
                break;
            case 'workshops':
            case 'projects':
                data[currentSection].push(line.replace(/^[•\-\*]\s*/, ''));
                break;
        }
    }
    flushExp();

    if (!data.name) data.name = filename.replace(/\.(pdf|docx?|txt)$/i, '').replace(/[-_]/g, ' ') || 'Candidate';
    if (!data.title) data.title = 'Professional Specialist';
    if (data.profile.length > 800) data.profile = data.profile.substring(0, 797) + '...';

    return data;
}


async function readFileText(file) {
    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                fullText += content.items.map(it => it.str).join(' ') + '\n';
            }
            return fullText;
        } catch (e) { console.error('PDF Read Error', e); }
    }
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsText(file);
    });
}

function rectifyText(text) {
    if (!text) return '';

    // Capitalize section headers (lines that look like headers)
    const headers = ['experience', 'skills', 'education', 'profile', 'summary', 'projects', 'certifications', 'languages'];
    let lines = text.split('\n');
    lines = lines.map(line => {
        const trimmed = line.trim();
        if (headers.includes(trimmed.toLowerCase())) {
            return '\n' + trimmed.toUpperCase();
        }
        return line;
    });

    return lines.join('\n')
        .replace(/\. ([a-z])/g, (m, l) => `. ${l.toUpperCase()}`)
        .replace(/ {2,}/g, ' ')
        .trim();
}

function generateAIReview(parsed, score) {
    const issues = [];   // { type: 'error'|'warning'|'tip'|'good', text, suggestion }
    let resumeScore = 0;
    const maxScore = 100;

    // --- CONTACT INFO checks ---
    if (!parsed.email) {
        issues.push({ type: 'error', icon: '📧', text: 'No email address found', suggestion: 'Add a professional email address at the top of your resume (e.g., firstname.lastname@gmail.com).' });
    } else { resumeScore += 8; }

    if (!parsed.phone) {
        issues.push({ type: 'error', icon: '📞', text: 'No phone number found', suggestion: 'Add your phone number in international format (e.g., +91 98765 43210) near the top of your resume.' });
    } else { resumeScore += 8; }

    if (!parsed.linkedin) {
        issues.push({ type: 'warning', icon: '🔗', text: 'LinkedIn profile missing', suggestion: 'Add your LinkedIn URL (linkedin.com/in/yourname). Recruiters check LinkedIn 87% of the time before interviewing.' });
    } else { resumeScore += 7; }

    if (!parsed.address) {
        issues.push({ type: 'tip', icon: '📍', text: 'Location not specified', suggestion: 'Add your city and state (e.g., Chennai, Tamil Nadu) so recruiters know your availability for local/remote roles.' });
    } else { resumeScore += 4; }

    // --- PROFILE / SUMMARY checks ---
    if (!parsed.profile || parsed.profile.length < 30) {
        issues.push({ type: 'error', icon: '👤', text: 'No professional summary / objective', suggestion: 'Add a 3–4 sentence summary at the top describing your role, years of experience, key strengths, and what you are looking for. Example: "Results-driven software engineer with 2+ years of experience in full-stack development…"' });
    } else if (parsed.profile.length < 100) {
        issues.push({ type: 'warning', icon: '👤', text: 'Summary is too short', suggestion: 'Expand your summary to at least 3 sentences. Include your top skills, a key achievement, and your career goal.' });
        resumeScore += 5;
    } else {
        resumeScore += 12;
        issues.push({ type: 'good', icon: '✅', text: 'Professional summary present', suggestion: '' });
    }



    // --- SKILLS checks ---
    if (parsed.skills.length === 0) {
        issues.push({ type: 'error', icon: '⚒️', text: 'No skills section found', suggestion: 'Add a "Technical Skills" section listing your tools and technologies. Format: "Programming: Python, Java, JavaScript | Frameworks: React, Django | Databases: MySQL, MongoDB"' });
    } else if (parsed.skills.length < 5) {
        issues.push({ type: 'warning', icon: '⚒️', text: `Only ${parsed.skills.length} skills listed — too few`, suggestion: 'Expand your skills section to at least 8–12 relevant skills. Include programming languages, frameworks, tools, databases, and soft skills.' });
        resumeScore += 5;
    } else if (parsed.skills.length < 10) {
        issues.push({ type: 'tip', icon: '⚒️', text: 'Skills list could be broader', suggestion: 'Consider adding more relevant tools: cloud (AWS/Azure), version control (Git), testing frameworks, or domain-specific tools.' });
        resumeScore += 10;
    } else {
        resumeScore += 15;
        issues.push({ type: 'good', icon: '✅', text: `Strong skills section (${parsed.skills.length} skills)`, suggestion: '' });
    }

    // --- EDUCATION checks ---
    if (parsed.education.length === 0) {
        issues.push({ type: 'warning', icon: '🎓', text: 'Education section not found', suggestion: 'Add your highest qualification with: Degree name, Institution, Year of graduation, and CGPA/Percentage if above 7.0/70%.' });
    } else {
        resumeScore += 8;
        issues.push({ type: 'good', icon: '✅', text: 'Education section present', suggestion: '' });
    }

    // --- LENGTH / FORMAT checks ---
    const wordCount = (parsed.profile + ' ' + parsed.experience.map(e => e.role + ' ' + e.bullets.join(' ')).join(' ')).split(/\s+/).length;
    if (wordCount < 100) {
        issues.push({ type: 'error', icon: '📄', text: 'Resume is very short / sparse', suggestion: 'Your resume appears too brief. A good resume should have 300–600 words for freshers and 500–800 for experienced candidates. Expand each section with more detail.' });
    } else if (wordCount > 800) {
        issues.push({ type: 'tip', icon: '📄', text: 'Resume may be too long', suggestion: 'Keep your resume to 1–2 pages. Remove outdated or irrelevant information and focus on the most recent 5 years of experience.' });
        resumeScore += 3;
    } else {
        resumeScore += 5;
    }

    return {
        resumeScore: Math.min(resumeScore, maxScore),
        issues: issues.filter(i => i.type !== 'good' || true)  // keep good items too
    };
}

function renderAIReview(candidate) {
    let parsed = candidate._parsedData;

    // Fallback for Supabase records that lack the full _parsedData object
    if (!parsed) {
        parsed = {
            email: candidate.email,
            phone: candidate.phone,
            linkedin: candidate.linkedin_url,
            address: candidate.location,
            profile: candidate.notes || '',
            experience: candidate.full_experience || [],
            education: candidate.education ? [{ degree: candidate.education }] : [],
            skills: candidate.skills ? candidate.skills.split(',').map(s => ({ label: s.trim() })) : []
        };
    }

    const review = generateAIReview(parsed, candidate.match_score || 0);

    const badge = document.getElementById('ai-review-score-badge');
    const verdictBar = document.getElementById('ai-verdict-bar');
    const suggList = document.getElementById('ai-suggestions-list');
    const checklist = document.getElementById('ai-section-checklist');

    if (!badge || !verdictBar || !suggList || !checklist) return;

    // Score badge
    const rs = review.resumeScore;
    badge.textContent = `Resume Score: ${rs}/100`;
    badge.style.background = rs >= 75 ? '#dcfce7' : rs >= 50 ? '#fef3c7' : '#fee2e2';
    badge.style.color = rs >= 75 ? '#166534' : rs >= 50 ? '#92400e' : '#991b1b';

    // Verdict bar
    const verdict = rs >= 75 ? { bg: '#f0fdf4', border: '#86efac', color: '#166534', text: '🎉 Strong Resume — Well structured with good content coverage.' }
        : rs >= 50 ? { bg: '#fffbeb', border: '#fcd34d', color: '#92400e', text: '⚠️ Decent Resume — A few key areas need improvement before applying.' }
            : { bg: '#fef2f2', border: '#fca5a5', color: '#991b1b', text: '❌ Needs Work — Several critical sections are missing or incomplete.' };
    verdictBar.style.cssText = `border-radius:10px;padding:0.9rem 1rem;margin-bottom:1rem;font-size:0.875rem;font-weight:500;background:${verdict.bg};border:1px solid ${verdict.border};color:${verdict.color};`;
    verdictBar.textContent = verdict.text;

    // Suggestions
    suggList.innerHTML = '';
    const problems = review.issues.filter(i => i.type !== 'good');
    const goods = review.issues.filter(i => i.type === 'good');

    if (problems.length === 0) {
        suggList.innerHTML = '<p style="color:#166534;font-size:0.875rem;font-weight:500;">✅ No major issues found. Resume looks complete!</p>';
    } else {
        // Priority order: error > warning > tip
        ['error', 'warning', 'tip'].forEach(pType => {
            problems.filter(i => i.type === pType).forEach(issue => {
                const colors = {
                    error: { bg: '#fef2f2', border: '#fca5a5', tag: '#dc2626', tagBg: '#fee2e2', label: 'Critical' },
                    warning: { bg: '#fffbeb', border: '#fcd34d', tag: '#d97706', tagBg: '#fef3c7', label: 'Suggestion' },
                    tip: { bg: '#eff6ff', border: '#93c5fd', tag: '#2563eb', tagBg: '#dbeafe', label: 'Tip' }
                }[pType];
                const el = document.createElement('div');
                el.style.cssText = `background:${colors.bg};border:1px solid ${colors.border};border-radius:10px;padding:0.85rem 1rem;margin-bottom:0.6rem;`;
                el.innerHTML = `
                    <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.35rem;">
                        <span style="font-size:1rem;">${issue.icon}</span>
                        <span style="font-weight:600;font-size:0.875rem;color:var(--gray-900);flex:1;">${issue.text}</span>
                        <span style="font-size:0.7rem;font-weight:700;padding:0.15rem 0.55rem;border-radius:999px;background:${colors.tagBg};color:${colors.tag};">${colors.label}</span>
                    </div>
                    <div style="font-size:0.8125rem;color:var(--gray-600);line-height:1.55;padding-left:1.6rem;">${issue.suggestion}</div>`;
                suggList.appendChild(el);
            });
        });
    }

    // Section completeness checklist
    const sections = [
        { label: 'Contact Email', ok: !!parsed.email },
        { label: 'Phone Number', ok: !!parsed.phone },
        { label: 'LinkedIn URL', ok: !!parsed.linkedin },
        { label: 'Location', ok: !!parsed.address },
        { label: 'Summary / Objective', ok: !!(parsed.profile && parsed.profile.length > 30) },
        { label: 'Education', ok: parsed.education && parsed.education.length > 0 },
        { label: 'Technical Skills', ok: parsed.skills && parsed.skills.length >= 5 },
    ];
    checklist.innerHTML = sections.map(s => `
        <div style="display:flex;align-items:center;gap:0.45rem;font-size:0.8125rem;padding:0.3rem 0.5rem;border-radius:6px;background:${s.ok ? '#f0fdf4' : '#fef2f2'};color:${s.ok ? '#166534' : '#991b1b'};">
            <span>${s.ok ? '✅' : '❌'}</span><span>${s.label}</span>
        </div>`).join('');

    // Good items as a subtle row at the bottom
    if (goods.length > 0) {
        const goodRow = document.createElement('div');
        goodRow.style.cssText = 'margin-top:0.75rem;display:flex;flex-wrap:wrap;gap:0.4rem;';
        goodRow.innerHTML = goods.map(g => `<span style="background:#f0fdf4;color:#166534;border:1px solid #86efac;font-size:0.75rem;padding:0.2rem 0.6rem;border-radius:999px;">${g.icon} ${g.text}</span>`).join('');
        suggList.appendChild(goodRow);
    }
}

async function analyzeAndRectifyFile(file, row) {
    const raw = await readFileText(file);
    const fixed = rectifyText(raw);
    const parsed = extractResumeData(fixed, file.name);

    // Debug extraction
    console.log('📄 Extracted Data:', {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone,
        location: parsed.address,
        linkedin: parsed.linkedin,
        education: parsed.education,
        skillsCount: parsed.skills.length
    });

    const score = 70 + Math.min(30, Math.floor(fixed.length / 200));

    // Use the dynamic AI review engine for suggestions
    const reviewResult = generateAIReview(parsed, score);
    const suggestions = reviewResult.issues
        .filter(i => i.type === 'error' || i.type === 'warning')
        .map(i => i.suggestion)
        .slice(0, 3);

    // If no major issues, add some general improvements
    if (suggestions.length === 0) {
        suggestions.push("Add quantifiable achievements with metrics", "Include more industry-specific keywords");
    }

    // Build the full candidate record
    const candidateObj = {
        name: parsed.name || file.name.replace(/\.(pdf|docx?|txt)$/i, ''),
        email: parsed.email || `${file.name.replace(/\s+/g, '_').replace(/\.(pdf|docx?|txt)$/i, '')}@uploaded.com`,
        phone: parsed.phone || '',
        linkedin_url: parsed.linkedin || '',
        location: parsed.address || '',
        role: parsed.title || 'Candidate',
        experience: parsed.yearsExperience ? `${parsed.yearsExperience} years` : (parsed.experience.length > 0 ? parsed.experience[0].role : 'Fresher'),
        full_experience: parsed.experience,
        education: parsed.education.length > 0 ?
            (parsed.education[0].degree + (parsed.education[0].institution ? ` at ${parsed.education[0].institution}` : '')) : 'Not specified',
        match_score: score,
        status: 'Analyzed',
        skills: parsed.skills.map(s => s.label).join(', '),
        notes: parsed.profile || '',
        created_at: new Date().toISOString(),
        _parsedData: parsed   // keep full parsed object for AI review
    };

    // Add to in-memory store immediately (for this session's View Report)
    allCandidatesData.unshift(candidateObj);

    // Save to Supabase with all extracted fields in their proper columns
    if (supabaseClient) {
        const dbRecord = {
            name: candidateObj.name,
            email: candidateObj.email,
            phone: candidateObj.phone || null,
            linkedin_url: candidateObj.linkedin_url || null,
            location: candidateObj.location || null,
            role: candidateObj.role,
            experience: candidateObj.experience,
            education: candidateObj.education || null,
            match_score: candidateObj.match_score,
            status: candidateObj.status,
            skills: candidateObj.skills,
            notes: candidateObj.notes || null
        };
        addCandidateToDB(dbRecord).then(saved => {
            if (saved && saved[0]) {
                candidateObj.id = saved[0].id;
                showNotification(`Successfully stored ${candidateObj.name} in database`, 'success');
            } else {
                showNotification(`Stored locally, but database sync failed`, 'warning');
            }
        });
    }

    const scoreFill = row.querySelector('.score-fill');
    const scoreVal = row.querySelector('.score-value');
    const actionBtn = row.querySelector('.action-btn');
    const roleEl = row.querySelector('.candidate-role');
    const nameEl = row.querySelector('.candidate-name');

    setTimeout(() => {
        if (nameEl) nameEl.textContent = candidateObj.name;
        if (scoreFill) scoreFill.style.width = `${score}%`;
        if (scoreVal) scoreVal.textContent = `${score}%`;
        if (roleEl) roleEl.textContent = candidateObj.role;
        if (actionBtn) {
            actionBtn.textContent = 'View Report';
            actionBtn._candidateData = candidateObj; // Attach full parsed object
            delete actionBtn.dataset.rectified;
        }
        row.querySelector('.status-cell').innerHTML = '<span class="badge-status qualified">Analyzed</span>';
        updateDashboardStats(allCandidatesData);
    }, 1000);
}

// =============================================================================
// UI: CALENDAR & SCHEDULER
// =============================================================================

function renderCalendar() {
    const grid = document.getElementById('calendar-days-grid');
    const header = document.getElementById('calendar-current-month');
    if (!grid || !header) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    header.textContent = `${months[month]} ${year}`;

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startShift = (new Date(year, month, 1).getDay() + 6) % 7;
    const interviews = allInterviews.filter(inv => inv.year === year && inv.month === month);

    grid.innerHTML = '';
    for (let i = 0; i < startShift; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day other-month';
        grid.appendChild(empty);
    }

    const today = new Date();
    for (let i = 1; i <= daysInMonth; i++) {
        const isToday = today.getDate() === i && today.getMonth() === month && today.getFullYear() === year;
        const dayEl = document.createElement('div');
        dayEl.className = `calendar-day ${isToday ? 'today' : ''}`;
        dayEl.innerHTML = `<span class="day-number">${i}</span>`;
        dayEl.onclick = () => openScheduleModal(i, months[month], year);

        interviews.filter(inv => inv.day === i).forEach(ev => {
            const evEl = document.createElement('div');
            evEl.className = `calendar-event ${ev.status}`;
            evEl.innerHTML = `<span class="event-time">${ev.time}</span> <span class="event-name">${ev.name}</span>`;
            dayEl.appendChild(evEl);
        });
        grid.appendChild(dayEl);
    }
}

function openScheduleModal(day, monthName, year, preFill = '') {
    const modal = document.getElementById('schedule-interview-modal');
    if (!modal) return;

    document.getElementById('schedule-day-val').value = day;
    document.getElementById('schedule-date-label').textContent = `${monthName} ${day}, ${year}`;
    const sel = document.getElementById('schedule-candidate');
    if (preFill && sel) {
        let exists = false;
        for (let i = 0; i < sel.options.length; i++) if (sel.options[i].value === preFill) { sel.value = preFill; exists = true; break; }
        if (!exists) { const opt = new Option(preFill, preFill); sel.add(opt); sel.value = preFill; }
    }

    const suggest = document.getElementById('ai-time-suggestions');
    if (suggest) {
        suggest.innerHTML = '';
        ['09:00 AM', '02:30 PM', '04:00 PM'].forEach(t => {
            const chip = document.createElement('div');
            chip.className = 'time-suggestion-chip';
            chip.textContent = t;
            chip.onclick = () => { document.getElementById('schedule-time').value = t; showNotification(`Selected ${t}`, 'info'); };
            suggest.appendChild(chip);
        });
    }
    modal.style.display = 'flex';
}

function renderUpcomingInterviews() {
    const list = document.getElementById('analytics-upcoming-interviews-list');
    if (!list) return;

    const monthsShort = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

    list.innerHTML = allInterviews.slice(0, 3).map(inv => `
        <div class="interview-item">
            <div class="interview-date">
                <div class="date-month">${monthsShort[inv.month] || '---'}</div>
                <div class="date-day">${inv.day}</div>
            </div>
            <div class="interview-details">
                <div class="interview-name">${inv.name}</div>
                <div class="interview-role">${inv.role}</div>
                <div class="interview-status ${inv.status}">${inv.status}</div>
            </div>
            <div class="interview-time">${inv.time}</div>
        </div>
    `).join('');
}

// =============================================================================
// PDF GENERATION
// =============================================================================

function downloadRectifiedPDF(candidate) {
    if (!window.jspdf) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text("TALENTFLOW AI", 20, 20);
    doc.setFontSize(10);
    doc.text("RECTIFIED RESUME REPORT", 20, 30);
    doc.setTextColor(50, 50, 50);
    doc.text(`Candidate: ${candidate.name}`, 20, 55);
    doc.text(`Role: ${candidate.role}`, 20, 65);
    doc.save(`${candidate.name}_Rectified.pdf`);
    showNotification('PDF Generated!', 'success');
}

// =============================================================================
// MAIN UI LOGIC & NAVIGATION
// =============================================================================

function updateUIWithCandidates(candidates) {
    const tbody = document.querySelector('.analysis-table tbody');
    if (!tbody) return;

    const displayedCandidates = showAllResumes ? candidates : candidates.slice(0, 5);

    // Clear existing rows
    tbody.innerHTML = '';

    if (displayedCandidates.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--gray-500);">No resumes found. Upload one above to get started.</td></tr>';
    } else {
        displayedCandidates.forEach(c => {
            const score = c.match_score || 0;
            const scoreColor = score >= 80 ? '#10b981' : (score >= 60 ? '#f59e0b' : '#ef4444');
            let statusClass = 'pending';
            const s = (c.status || '').toLowerCase();
            if (s.includes('selected') || s.includes('shortlisted') || s.includes('qualified')) statusClass = 'selected';
            else if (s.includes('rejected')) statusClass = 'rejected';
            else if (s.includes('review')) statusClass = 'review';
            else if (s.includes('analyzed')) statusClass = 'analyzed';
            const initials = c.name ? c.name.substring(0, 2).toUpperCase() : '??';
            const dateStr = c.created_at ? new Date(c.created_at).toLocaleDateString() : 'N/A';

            const tr = document.createElement('tr');

            // --- Candidate Cell ---
            const tdCandidate = document.createElement('td');
            tdCandidate.innerHTML = `
                <div class="candidate-info">
                    <div class="candidate-avatar" style="background: var(--primary-blue); color: white;">${initials}</div>
                    <div>
                        <div class="candidate-name">${c.name || 'Unknown'}</div>
                        <div class="candidate-role">${c.role || 'Candidate'}</div>
                    </div>
                </div>`;

            // --- Score Cell ---
            const tdScore = document.createElement('td');
            tdScore.innerHTML = `
                <div class="score-container">
                    <div class="score-bar"><div class="score-fill" style="width:${score}%;background:${scoreColor};"></div></div>
                    <span class="score-value" style="color:${scoreColor};">${score}%</span>
                </div>`;

            // --- Other Cells ---
            const tdStatus = document.createElement('td');
            tdStatus.className = 'status-cell';
            tdStatus.innerHTML = `<span class="badge-status ${statusClass}">${c.status || 'Analyzed'}</span>`;

            const tdDate = document.createElement('td');
            tdDate.textContent = dateStr;

            // --- Action Cell ---
            const tdAction = document.createElement('td');
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.textContent = 'View Report';
            btn._candidateData = c;
            tdAction.appendChild(btn);

            tr.appendChild(tdCandidate);
            tr.appendChild(tdScore);
            tr.appendChild(tdStatus);
            tr.appendChild(tdDate);
            tr.appendChild(tdAction);
            tbody.appendChild(tr);
        });
    }

    // Update the View All link text
    const viewAllLink = document.querySelector('.view-all-link');
    if (viewAllLink) {
        viewAllLink.textContent = showAllResumes ? 'View Less' : 'View All';
    }
}


function showProfileModal(candidate) {
    const modal = document.getElementById('view-profile-modal');
    if (!modal) { console.error('Profile modal not found'); return; }

    const nameEl = document.getElementById('view-profile-name');
    const roleEl = document.getElementById('view-profile-role');
    const scoreText = document.getElementById('view-profile-score-text');
    const notesEl = document.getElementById('view-profile-notes');
    const scoreFill = document.getElementById('view-profile-score-circle');
    const avatarEl = document.getElementById('view-profile-avatar');

    // Contact info elements
    const emailEl = document.getElementById('view-profile-email');
    const phoneEl = document.getElementById('view-profile-phone');
    const locationEl = document.getElementById('view-profile-location');
    const eduEl = document.getElementById('view-profile-edu');
    const linkedinEl = document.getElementById('view-profile-linkedin');
    const skillsContainer = document.getElementById('view-profile-skills-tags');

    const modalShortlistBtn = document.getElementById('shortlist-profile-btn');
    if (modalShortlistBtn) {
        modalShortlistBtn.dataset.id = candidate.id || '';
        modalShortlistBtn.dataset.name = candidate.name || '';
    }

    if (nameEl) nameEl.textContent = candidate.name || 'Candidate';
    if (roleEl) roleEl.textContent = candidate.role || 'Role';
    if (scoreText) scoreText.textContent = `${candidate.match_score || 0}%`;
    if (notesEl) notesEl.textContent = candidate.notes || 'No notes available for this candidate.';

    if (scoreFill) {
        const offset = 283 - (283 * (candidate.match_score || 0) / 100);
        scoreFill.style.strokeDashoffset = offset;
    }

    if (avatarEl) {
        avatarEl.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(candidate.name || 'C')}&background=2563eb&color=fff&size=120`;
    }

    // Fix match label - show real score label, not hardcoded 'Evaluating...'
    const matchLabelEl = document.getElementById('view-profile-match-label');
    if (matchLabelEl) {
        const s = candidate.match_score || 0;
        matchLabelEl.textContent = s >= 80 ? '🌟 Excellent Match' : s >= 60 ? '👍 Good Match' : s >= 40 ? '⚠️ Partial Match' : '❌ Low Match';
        matchLabelEl.style.color = s >= 80 ? '#10b981' : s >= 60 ? '#f59e0b' : '#ef4444';
    }

    // Populate contact info — handle old DB records gracefully
    const hasRealEmail = candidate.email && !candidate.email.includes('@analyzed.com') && !candidate.email.includes('@uploaded.com');
    const hasAnyContact = hasRealEmail || candidate.phone || candidate.location || candidate.linkedin_url;

    // Show re-upload notice for old records
    const existingBanner = document.getElementById('reupload-notice');
    if (existingBanner) existingBanner.remove();
    if (!hasAnyContact) {
        const contactCard = document.querySelector('#view-profile-email')?.closest('.info-card');
        if (contactCard) {
            const banner = document.createElement('div');
            banner.id = 'reupload-notice';
            banner.style.cssText = 'background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:0.6rem 0.8rem;margin-bottom:0.75rem;font-size:0.8rem;color:#92400e;';
            banner.innerHTML = '💡 <strong>Tip:</strong> Re-upload this resume file to extract full contact info.';
            contactCard.insertBefore(banner, contactCard.firstChild.nextSibling);
        }
    }

    if (emailEl) {
        if (hasRealEmail) {
            emailEl.textContent = candidate.email;
            emailEl.style.color = ''; emailEl.style.fontStyle = '';
        } else {
            emailEl.textContent = candidate.email || 'Not extracted';
            emailEl.style.color = 'var(--gray-400)'; emailEl.style.fontStyle = 'italic';
        }
    }
    if (phoneEl) {
        phoneEl.textContent = candidate.phone || 'Not extracted';
        if (!candidate.phone) { phoneEl.style.color = 'var(--gray-400)'; phoneEl.style.fontStyle = 'italic'; }
        else { phoneEl.style.color = ''; phoneEl.style.fontStyle = ''; }
    }
    if (locationEl) {
        locationEl.textContent = candidate.location || 'Not extracted';
        if (!candidate.location) { locationEl.style.color = 'var(--gray-400)'; locationEl.style.fontStyle = 'italic'; }
        else { locationEl.style.color = ''; locationEl.style.fontStyle = ''; }
    }

    if (eduEl) {
        const eduText = candidate.education || 'Not specified';
        eduEl.textContent = eduText;
        if (!candidate.education || candidate.education === 'Not specified') {
            eduEl.style.color = 'var(--gray-400)';
            eduEl.style.fontStyle = 'italic';
        } else {
            eduEl.style.color = '';
            eduEl.style.fontStyle = '';
        }
    }



    if (linkedinEl) {
        const linkedinRow = document.getElementById('linkedin-contact-row');
        if (candidate.linkedin_url && candidate.linkedin_url.trim()) {
            const url = candidate.linkedin_url.trim();
            linkedinEl.href = url.startsWith('http') ? url : `https://${url}`;
            linkedinEl.textContent = url.replace(/^https?:\/\//, '');
            if (linkedinRow) linkedinRow.style.display = '';
        } else {
            if (linkedinRow) linkedinRow.style.display = 'none';
        }
    }

    if (skillsContainer) {
        skillsContainer.innerHTML = '';
        const skills = candidate.skills ? candidate.skills.split(',') : [];
        if (skills.length > 0) {
            skills.forEach(skill => {
                if (skill.trim()) {
                    const tag = document.createElement('span');
                    tag.className = 'skill-tag-chip';
                    tag.textContent = skill.trim();
                    tag.style.cssText = 'background: var(--gray-100); color: var(--gray-700); padding: 0.4rem 0.8rem; border-radius: 999px; font-size: 0.8125rem; font-weight: 500; margin-right: 0.5rem; margin-bottom: 0.5rem; display: inline-block;';
                    skillsContainer.appendChild(tag);
                }
            });
        } else {
            skillsContainer.innerHTML = '<p style="color:var(--gray-500);font-size:0.875rem;">No skills identified.</p>';
        }
    }

    // Render AI Review panel
    renderAIReview(candidate);

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-page');
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            pages.forEach(p => p.classList.remove('active'));
            const show = document.getElementById(`${target}-page`);
            if (show) show.classList.add('active');
            if (target === 'candidates') fetchCandidates();
            if (target === 'analytics') renderUpcomingInterviews();
        });
    });
}

function initGlobalListeners() {
    // Publish Job
    const publishBtn = document.getElementById('publish-job-btn');
    if (publishBtn) {
        publishBtn.onclick = async () => {
            const title = document.getElementById('job-title')?.value;
            const desc = document.getElementById('job-description')?.value;
            if (!title || !desc) { showNotification('Missing fields', 'error'); return; }
            publishBtn.disabled = true;
            await saveJobToDB({ title, description: desc, status: 'Published' });
            showNotification('Job Published!', 'success');
            publishBtn.disabled = false;
        };
    }

    // Modal Close logic
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.style.display = 'none';
            document.body.style.overflow = '';
            return;
        }

        const closeBtn = e.target.closest('#close-profile-modal-btn, #close-schedule-modal-btn, #cancel-schedule-modal-btn');
        if (closeBtn) {
            const modal = closeBtn.closest('.modal-overlay');
            if (modal) modal.style.display = 'none';
            document.body.style.overflow = '';
            return;
        }

        // Action Buttons (View Report)
        const actionBtn = e.target.closest('.action-btn');
        if (actionBtn) {
            const row = actionBtn.closest('tr');
            if (row) {
                const name = row.querySelector('.candidate-name')?.textContent.trim() || row.cells[0].textContent.trim();
                const fullData = actionBtn._candidateData || allCandidatesData.find(c => c.name === name);

                if (fullData) {
                    showProfileModal(fullData);
                } else {
                    showProfileModal({
                        name: name,
                        role: row.querySelector('.candidate-role')?.textContent.trim() || 'Candidate',
                        match_score: (row.querySelector('.score-value')?.textContent || row.cells[1].textContent).replace('%', ''),
                        status: 'Analyzed',
                        notes: 'AI screening record found.'
                    });
                }
            }
        }

        // --- Candidates List Actions ---
        const tickBtn = e.target.closest('.btn-action-tick');
        if (tickBtn) {
            updateCandidateStatus(tickBtn.dataset.id, tickBtn.dataset.name, 'Selected');
        }

        const rejectBtn = e.target.closest('.btn-action-reject');
        if (rejectBtn) {
            updateCandidateStatus(rejectBtn.dataset.id, rejectBtn.dataset.name, 'Rejected');
        }

        const flagBtn = e.target.closest('.btn-action-flag');
        if (flagBtn) {
            updateCandidateStatus(flagBtn.dataset.id, flagBtn.dataset.name, 'Needs Review');
        }

        const shortlistBtnCard = e.target.closest('.btn-action-shortlist');
        if (shortlistBtnCard) {
            updateCandidateStatus(shortlistBtnCard.dataset.id, shortlistBtnCard.dataset.name, 'Shortlisted');
        }

        // Action Buttons inside Profile Modal
        const shortlistBtn = e.target.closest('#shortlist-profile-btn');
        if (shortlistBtn) {
            updateCandidateStatus(shortlistBtn.dataset.id, shortlistBtn.dataset.name, 'Shortlisted');
            const modal = shortlistBtn.closest('.modal-overlay');
            if (modal) modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    });

    // Analytics Tabs
    const tabButtons = document.querySelectorAll('#analytics-tabs .tab-btn');
    tabButtons.forEach(btn => {
        btn.onclick = () => {
            const target = btn.getAttribute('data-tab');
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.querySelectorAll('#analytics-page .tab-content').forEach(c => {
                c.style.display = c.id === target ? 'block' : 'none';
            });
            if (target === 'scheduler-tab') renderCalendar();
        };
    });

    // File Upload Listeners
    const uploadBtn = document.querySelector('.upload-btn');
    const fileInput = document.getElementById('file-upload');
    const uploadSection = document.querySelector('.upload-section');

    if (uploadBtn && fileInput) {
        uploadBtn.addEventListener('click', () => {
            console.log('Upload button clicked');
            fileInput.click();
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileUpload(e.target.files);
            }
        });
    }

    if (uploadSection) {
        uploadSection.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadSection.classList.add('dragging');
            uploadSection.style.borderColor = 'var(--primary-blue)';
            uploadSection.style.background = 'rgba(37, 99, 235, 0.05)';
        });

        ['dragleave', 'drop'].forEach(evt => {
            uploadSection.addEventListener(evt, () => {
                uploadSection.classList.remove('dragging');
                uploadSection.style.borderColor = '';
                uploadSection.style.background = '';
            });
        });

        uploadSection.addEventListener('drop', (e) => {
            e.preventDefault();
            if (e.dataTransfer.files.length > 0) {
                handleFileUpload(e.dataTransfer.files);
            }
        });
    }

    // View All Link in Dashboard
    const viewAllLink = document.querySelector('.view-all-link');
    if (viewAllLink) {
        viewAllLink.addEventListener('click', (e) => {
            e.preventDefault();
            showAllResumes = !showAllResumes;
            updateUIWithCandidates(allCandidatesData);
        });
    }

    // Sort Tabs in Candidate Page
    const sortAiMatch = document.getElementById('sort-ai-match');
    const sortRecent = document.getElementById('sort-recent');

    if (sortAiMatch) sortAiMatch.onclick = () => sortCandidates('ai_match');
    if (sortRecent) sortRecent.onclick = () => sortCandidates('recent');

    // Search functionality
    const dashboardSearch = document.getElementById('dashboard-search');
    const candidateSearch = document.getElementById('candidate-search');

    const performSearch = (query) => {
        const q = query.toLowerCase().trim();
        const activeTab = document.querySelector('.sort-tab.active');
        const sortType = activeTab && activeTab.id === 'sort-recent' ? 'recent' : 'ai_match';

        // This handles Candidates list sort + filter
        sortCandidates(sortType);

        // This handles Dashboard table filter separately
        const filtered = allCandidatesData.filter(c =>
            (c.name && c.name.toLowerCase().includes(q)) ||
            (c.role && c.role.toLowerCase().includes(q)) ||
            (c.skills && c.skills.toLowerCase().includes(q))
        );
        updateUIWithCandidates(filtered);

        const countEl = document.getElementById('candidate-count');
        if (countEl) countEl.textContent = `${filtered.length} applicant${filtered.length !== 1 ? 's' : ''}`;
    };

    if (dashboardSearch) {
        dashboardSearch.oninput = (e) => {
            if (candidateSearch) candidateSearch.value = e.target.value;
            performSearch(e.target.value);
        };
    }

    if (candidateSearch) {
        candidateSearch.oninput = (e) => {
            if (dashboardSearch) dashboardSearch.value = e.target.value;
            performSearch(e.target.value);
        };
    }

    // View Full Scheduler / Calendar Navigation
    const handleViewScheduler = () => {
        // 1. Navigate to Analytics Page
        const analyticsNav = document.querySelector('.nav-item[data-page="analytics"]');
        if (analyticsNav) analyticsNav.click();

        // 2. Switch to Scheduler Tab
        const schedulerTabBtn = document.querySelector('#analytics-tabs .tab-btn[data-tab="scheduler-tab"]');
        if (schedulerTabBtn) schedulerTabBtn.click();
    };

    const dashCalBtn = document.getElementById('dashboard-view-calendar-btn');
    if (dashCalBtn) dashCalBtn.onclick = handleViewScheduler;

    const analyticsCalBtn = document.getElementById('analytics-view-calendar-btn');
    if (analyticsCalBtn) analyticsCalBtn.onclick = handleViewScheduler;

    // AI Screening and Settings Navigation from Analytics CTA
    const startAiBtn = document.getElementById('start-ai-screening-btn');
    if (startAiBtn) {
        startAiBtn.onclick = () => {
            const dashboardNav = document.querySelector('.nav-item[data-page="dashboard"]');
            if (dashboardNav) dashboardNav.click();
            showNotification('Ready for AI Screening. Upload resumes below.', 'info');
        };
    }

    const analyticsSettingsBtn = document.getElementById('analytics-settings-btn');
    if (analyticsSettingsBtn) {
        analyticsSettingsBtn.onclick = () => {
            const settingsNav = document.querySelector('.nav-item[data-page="settings"]');
            if (settingsNav) settingsNav.click();
        };
    }

    // Job Description Editor - Bold Functionality
    const boldBtn = document.getElementById('editor-bold-btn');
    const jobDesc = document.getElementById('job-description');
    if (boldBtn && jobDesc) {
        boldBtn.onclick = (e) => {
            e.preventDefault();
            const start = jobDesc.selectionStart;
            const end = jobDesc.selectionEnd;
            const text = jobDesc.value;
            const selectedText = text.substring(start, end);

            if (selectedText.length > 0) {
                const newText = text.substring(0, start) + `**${selectedText}**` + text.substring(end);
                jobDesc.value = newText;
                jobDesc.focus();
                jobDesc.setSelectionRange(start, end + 4);
            } else {
                showNotification('Highlight text to make it bold', 'info');
            }
        };
    }

    const italicBtn = document.getElementById('editor-italic-btn');
    if (italicBtn && jobDesc) {
        italicBtn.onclick = (e) => {
            e.preventDefault();
            const start = jobDesc.selectionStart;
            const end = jobDesc.selectionEnd;
            const text = jobDesc.value;
            const selectedText = text.substring(start, end);
            if (selectedText.length > 0) {
                jobDesc.value = text.substring(0, start) + `*${selectedText}*` + text.substring(end);
                jobDesc.focus();
                jobDesc.setSelectionRange(start, end + 2);
            } else {
                showNotification('Highlight text to make it italic', 'info');
            }
        };
    }

    const listBtn = document.getElementById('editor-list-btn');
    if (listBtn && jobDesc) {
        listBtn.onclick = (e) => {
            e.preventDefault();
            const start = jobDesc.selectionStart;
            const end = jobDesc.selectionEnd;
            const text = jobDesc.value;
            const selectedText = text.substring(start, end);
            if (selectedText.length > 0) {
                const listed = selectedText.split('\n').map(line => `- ${line}`).join('\n');
                jobDesc.value = text.substring(0, start) + listed + text.substring(end);
            } else {
                jobDesc.value = text.substring(0, start) + '\n- ' + text.substring(end);
            }
            jobDesc.focus();
        };
    }

    const linkBtn = document.getElementById('editor-link-btn');
    if (linkBtn && jobDesc) {
        linkBtn.onclick = (e) => {
            e.preventDefault();
            const url = prompt('Enter the URL (e.g., https://example.com):', 'https://');
            if (!url) return;
            const start = jobDesc.selectionStart;
            const end = jobDesc.selectionEnd;
            const text = jobDesc.value;
            const selectedText = text.substring(start, end) || 'link text';
            jobDesc.value = text.substring(0, start) + `[${selectedText}](${url})` + text.substring(end);
            jobDesc.focus();
        };
    }

    // Job Description Editor - AI Writer (Grammar Correction/Polishing)
    const aiWriterBtn = document.getElementById('editor-ai-writer-btn');
    if (aiWriterBtn && jobDesc) {
        aiWriterBtn.onclick = async (e) => {
            e.preventDefault();
            const originalText = jobDesc.value.trim();
            if (!originalText) {
                showNotification('Please enter some text first', 'info');
                return;
            }

            aiWriterBtn.classList.add('loading');
            aiWriterBtn.disabled = true;
            showNotification('AI is refining your English...', 'info');

            // Simulate AI Processing delay
            setTimeout(() => {
                // Mock "Correction" - In a real app, this would be an API call to a LLM
                let corrected = originalText
                    .replace(/\bi want\b/gi, 'I am looking')
                    .replace(/\bi need\b/gi, 'We require')
                    .replace(/\bgood\b/gi, 'excellent')
                    .replace(/\bhelp\b/gi, 'assist')
                    .replace(/\bu\b/gi, 'you')
                    .replace(/\br\b/gi, 'are');

                // Capitalize first letter of sentences
                corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
                corrected = corrected.replace(/\.\s+([a-z])/g, (match, p1) => `. ${p1.toUpperCase()}`);

                jobDesc.value = corrected;
                aiWriterBtn.classList.remove('loading');
                aiWriterBtn.disabled = false;
                showNotification('English corrected and polished!', 'success');
            }, 1500);
        };
    }

    // Settings Page Actions (Save / Discard)
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    if (saveSettingsBtn) {
        saveSettingsBtn.onclick = () => {
            const newProfile = readSettingsForm();
            saveUserProfile(newProfile);
            updateSidebarProfile(newProfile);
            showNotification('Settings saved successfully!', 'success');
        };
    }

    const discardSettingsBtn = document.getElementById('discard-settings-btn');
    if (discardSettingsBtn) {
        discardSettingsBtn.onclick = () => {
            const currentProfile = loadUserProfile();
            populateSettingsForm(currentProfile);
            showNotification('Changes discarded.', 'info');
        };
    }

    // Calendar month navigation
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');

    if (prevMonthBtn) {
        prevMonthBtn.onclick = () => {
            calendarDate.setMonth(calendarDate.getMonth() - 1);
            renderCalendar();
        };
    }

    if (nextMonthBtn) {
        nextMonthBtn.onclick = () => {
            calendarDate.setMonth(calendarDate.getMonth() + 1);
            renderCalendar();
        };
    }

    // Schedule Interview Form Submission
    const scheduleForm = document.getElementById('schedule-interview-form');
    if (scheduleForm) {
        scheduleForm.onsubmit = (e) => {
            e.preventDefault();

            const candidateName = document.getElementById('schedule-candidate').value;
            const time = document.getElementById('schedule-time').value;
            const interviewer = document.getElementById('schedule-interviewer').value;
            const role = document.getElementById('schedule-type').value;
            const day = parseInt(document.getElementById('schedule-day-val').value);

            if (!candidateName || !time || !interviewer) {
                showNotification('Please fill all required fields', 'error');
                return;
            }

            // Save to local state
            allInterviews.push({
                year: calendarDate.getFullYear(),
                month: calendarDate.getMonth(),
                day: day,
                name: candidateName,
                time: time,
                status: 'confirmed',
                role: role,
                interviewer: interviewer
            });

            showNotification(`Interview scheduled with ${candidateName}`, 'success');

            // Close modal
            const modal = document.getElementById('schedule-interview-modal');
            if (modal) modal.style.display = 'none';
            document.body.style.overflow = '';

            // Refresh views
            renderCalendar();
            renderUpcomingInterviews();
            updateDashboardStats(allCandidatesData);
        };
    }
}

/**
 * Handle multiple file uploads
 */
function handleFileUpload(files) {
    console.log('Processing files:', files.length);
    showNotification(`Uploading ${files.length} file(s)...`, 'info');
    Array.from(files).forEach(file => {
        addAnalysisEntry(file);
    });
}

/**
 * Add a new entry to the analysis table and start the analysis process
 */
function addAnalysisEntry(file) {
    const tbody = document.querySelector('.analysis-table tbody');
    if (!tbody) return;

    const row = document.createElement('tr');
    const timestamp = new Date().toLocaleDateString();

    row.innerHTML = `
        <td>
            <div class="candidate-info">
                <div class="candidate-avatar">${file.name.substring(0, 2).toUpperCase()}</div>
                <div>
                    <div class="candidate-name">${file.name}</div>
                    <div class="candidate-role">Analyzing...</div>
                </div>
            </div>
        </td>
        <td>
            <div class="score-container">
                <div class="score-bar"><div class="score-fill" style="width: 0%"></div></div>
                <span class="score-value">--</span>
            </div>
        </td>
        <td>Pending</td>
        <td class="status-cell"><span class="badge-status pending">Analyzing</span></td>
        <td>${timestamp}</td>
        <td><button class="action-btn">Preparing...</button></td>
    `;

    tbody.insertBefore(row, tbody.firstChild);

    // Start analysis
    analyzeAndRectifyFile(file, row);
}

// =============================================================================
// BOOTSTRAP
// =============================================================================

window.addEventListener('DOMContentLoaded', () => {
    const profile = loadUserProfile();
    updateSidebarProfile(profile);
    populateSettingsForm(profile);
    initNavigation();
    initGlobalListeners();
    const isSupabaseReady = initSupabase();

    // Initial data fetch
    if (isSupabaseReady) {
        fetchCandidates();
    }

    // Stats Animation
    document.querySelectorAll('.stat-value').forEach(s => {
        const val = parseInt(s.textContent.replace(/\D/g, ''));
        if (!isNaN(val)) animateValue(s, 0, val, 2000);
    });

    console.log('TalentFlow AI Engine Initialized');
});
