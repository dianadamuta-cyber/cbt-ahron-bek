// State Management
let currentEfratStep = 1;

// HTML Escaping Helper for Safe LocalStorage Rendering
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Navigation / Mobile Menu Toggle
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            menuToggle.classList.toggle('open');
        });
    }

    // Load initial records from localStorage
    displayMoodLogs();
    displayEfratLogs();
    displayAdherenceDashboard();
    displayBeckWorksheets();
    renderTherapeuticRoadmap();
    displayBeckCCDs();

    // Option Labels Click Handlers for Radio Buttons (Select styling)
    setupQuestionnaireOptions();
});

// SPA Routing
function switchPage(pageId) {
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => page.classList.remove('active'));

    // Show selected page
    const activePage = document.getElementById(pageId);
    if (activePage) {
        activePage.classList.add('active');
    }

    // Update active nav item
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        if (item.getAttribute('data-page') === pageId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Close mobile menu if open
    const navMenu = document.getElementById('navMenu');
    if (navMenu && navMenu.classList.contains('active')) {
        navMenu.classList.remove('active');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Questionnaire Sub-Tabs Routing
function switchQuestTab(tabId) {
    // Hide all quest contents
    const contents = document.querySelectorAll('.quest-content');
    contents.forEach(content => content.classList.remove('active'));

    // Show targeted content
    const activeContent = document.getElementById(`quest-${tabId}`);
    if (activeContent) {
        activeContent.classList.add('active');
    }

    // Update active quest tab button
    const tabs = document.querySelectorAll('.quest-tab');
    tabs.forEach(tab => {
        if (tab.getAttribute('data-tab') === tabId) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
}

// Setup Option Labels (Radio Button Containers) Active Class
function setupQuestionnaireOptions() {
    const optionLabels = document.querySelectorAll('.option-label');
    optionLabels.forEach(label => {
        const radio = label.querySelector('input[type="radio"]');
        if (radio) {
            radio.addEventListener('change', () => {
                // Remove selected class from sibling option-labels
                const name = radio.getAttribute('name');
                const siblings = document.querySelectorAll(`input[name="${name}"]`);
                siblings.forEach(sib => {
                    sib.closest('.option-label').classList.remove('selected');
                });
                
                if (radio.checked) {
                    label.classList.add('selected');
                }
            });
        }
    });
}

// Toast Notifications
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === 'error') icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
    
    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);

    // Remove toast after 3.5s
    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

/* ==========================================
   1. MOOD DIARY LOGIC
   ========================================== */

// Handle emoji click selection
function selectMood(button) {
    // Clear previous selected mood buttons
    const buttons = document.querySelectorAll('.mood-btn');
    buttons.forEach(btn => btn.classList.remove('selected'));

    // Select clicked
    button.classList.add('selected');
    
    // Save to hidden input
    document.getElementById('selectedMoodInput').value = button.getAttribute('data-mood');
}

// Update slider value label
function updateIntensityLabel(val) {
    document.getElementById('intensityValDisplay').textContent = val;
}

// Save Mood Log to LocalStorage
function saveMoodLog(event) {
    event.preventDefault();

    const mood = document.getElementById('selectedMoodInput').value;
    if (!mood) {
        showToast('אנא בחרו מצב רוח באמצעות האמוג׳ים', 'error');
        return;
    }

    const intensity = document.getElementById('moodIntensity').value;
    const thoughts = document.getElementById('moodThoughts').value.trim();
    const physical = document.getElementById('moodPhysical').value.trim() || 'אין תיעוד תחושות גוף';
    const foodTrigger = document.getElementById('moodFoodTrigger').value;
    
    const record = {
        mood,
        intensity: parseInt(intensity),
        thoughts: thoughts || 'אין תיעוד מחשבות',
        physical,
        foodTrigger,
        date: new Date().toLocaleString('he-IL', { hour12: false })
    };

    // Retrieve and save
    const logs = JSON.parse(localStorage.getItem('cbt_mood_logs') || '[]');
    logs.unshift(record); // Prepend to show newest first
    localStorage.setItem('cbt_mood_logs', JSON.stringify(logs));

    // Reset Form
    document.getElementById('moodForm').reset();
    document.getElementById('intensityValDisplay').textContent = '5';
    document.getElementById('moodIntensity').value = 5;
    document.getElementById('selectedMoodInput').value = '';
    const buttons = document.querySelectorAll('.mood-btn');
    buttons.forEach(btn => btn.classList.remove('selected'));

    showToast('יומן מצב הרוח נשמר בהצלחה!');
    displayMoodLogs();
}

// Display Mood Logs in List
function displayMoodLogs() {
    const logContainer = document.getElementById('moodRecordsLog');
    if (!logContainer) return;

    const logs = JSON.parse(localStorage.getItem('cbt_mood_logs') || '[]');
    
    if (logs.length === 0) {
        logContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                <i class="fa-regular fa-folder-open" style="font-size: 2.5rem; margin-bottom: 0.8rem;"></i>
                <p>אין עדיין רישומי מצב רוח. רשמו את מצב הרוח שלכם בטופס הצידי.</p>
            </div>
        `;
        return;
    }

    logContainer.innerHTML = logs.map((log, index) => {
        const isIntensityHigh = log.intensity >= 7 ? 'intensity-high' : '';
        return `
            <div class="record-item">
                <div class="record-header">
                    <span class="record-title">
                        <span>${getMoodEmoji(log.mood)}</span>
                        <span>מצב רוח: ${log.mood}</span>
                    </span>
                    <span class="record-date">${log.date}</span>
                </div>
                <div class="record-meta">
                    <span class="meta-pill ${isIntensityHigh}">עוצמה: ${log.intensity}/10</span>
                    <span class="meta-pill">דחף אכילה: ${log.foodTrigger}</span>
                </div>
                <div class="record-text">
                    <div class="record-label">מחשבות ותחושות גוף:</div>
                    <p><strong>מחשבות:</strong> ${log.thoughts}</p>
                    <p style="margin-top: 0.2rem;"><strong>גוף:</strong> ${log.physical}</p>
                </div>
                <div style="text-align: left; margin-top: 0.5rem;">
                    <button class="btn-delete" onclick="deleteMoodLog(${index})"><i class="fa-solid fa-trash-can"></i> מחק רישום</button>
                </div>
            </div>
        `;
    }).join('');
}

function getMoodEmoji(moodName) {
    switch (moodName) {
        case 'שמח/ה': return '😊';
        case 'חושש/ת': return '😰';
        case 'עצוב/ה': return '😢';
        case 'כועס/ת': return '😠';
        case 'רגוע/ה': return '😌';
        case 'מתוסכל/ת': return '😫';
        default: return '📝';
    }
}

function deleteMoodLog(index) {
    const logs = JSON.parse(localStorage.getItem('cbt_mood_logs') || '[]');
    logs.splice(index, 1);
    localStorage.setItem('cbt_mood_logs', JSON.stringify(logs));
    displayMoodLogs();
    showToast('הרישום נמחק מיומן מצב הרוח', 'error');
}


/* ==========================================
   2. EFRAT WIZARD LOGIC
   ========================================== */

function navigateWizard(direction) {
    // Validation before moving to the next step
    if (direction === 1) {
        if (currentEfratStep === 1 && !document.getElementById('efratEvent').value.trim()) {
            showToast('אנא תעדו את האירוע לפני שתמשיכו', 'error');
            return;
        }
        if (currentEfratStep === 2 && !document.getElementById('efratThoughts').value.trim()) {
            showToast('אנא תעדו את הפרשנות/המחשבות שעלו', 'error');
            return;
        }
        if (currentEfratStep === 4 && !document.getElementById('efratBehavior').value.trim()) {
            showToast('אנא תעדו את תגובתכם בפועל', 'error');
            return;
        }
    }

    // If reaching the end and clicking 'Next' (Submit)
    if (currentEfratStep === 4 && direction === 1) {
        saveEfratLog();
        return;
    }

    // Update Step Index
    currentEfratStep += direction;

    // Toggle panels visibility
    for (let s = 1; s <= 4; s++) {
        const panel = document.getElementById(`efratPanel-${s}`);
        const indicator = document.getElementById(`stepIndicator-${s}`);
        
        if (s === currentEfratStep) {
            panel.classList.add('active');
            indicator.className = 'wizard-step active';
        } else {
            panel.classList.remove('active');
            if (s < currentEfratStep) {
                indicator.className = 'wizard-step completed';
            } else {
                indicator.className = 'wizard-step';
            }
        }
    }

    // Handle Buttons States
    const prevBtn = document.getElementById('efratPrevBtn');
    const nextBtn = document.getElementById('efratNextBtn');

    prevBtn.disabled = currentEfratStep === 1;
    
    if (currentEfratStep === 4) {
        nextBtn.innerHTML = 'שמור יומן אפר"ת <i class="fa-solid fa-circle-check" style="margin-right: 0.3rem;"></i>';
    } else {
        nextBtn.innerHTML = 'הבא';
    }
}

// Save EFRAT log
function saveEfratLog() {
    const event = document.getElementById('efratEvent').value.trim();
    const thoughts = document.getElementById('efratThoughts').value.trim();
    const altThoughts = document.getElementById('efratAltThoughts').value.trim() || 'אין תיעוד חלופי';
    const emotion = document.getElementById('efratEmotion').value;
    const intensity = document.getElementById('efratEmotionIntensity').value;
    const behavior = document.getElementById('efratBehavior').value.trim();
    const eatingResponse = document.getElementById('efratEatingResponse').value;

    const record = {
        event,
        thoughts,
        altThoughts,
        emotion,
        intensity: parseInt(intensity),
        behavior,
        eatingResponse,
        date: new Date().toLocaleString('he-IL', { hour12: false })
    };

    const logs = JSON.parse(localStorage.getItem('cbt_efrat_logs') || '[]');
    logs.unshift(record);
    localStorage.setItem('cbt_efrat_logs', JSON.stringify(logs));

    // Reset Wizard to Step 1
    document.getElementById('efratEvent').value = '';
    document.getElementById('efratThoughts').value = '';
    document.getElementById('efratAltThoughts').value = '';
    document.getElementById('efratEmotion').selectedIndex = 0;
    document.getElementById('efratEmotionIntensity').value = '5';
    document.getElementById('efratBehavior').value = '';
    document.getElementById('efratEatingResponse').selectedIndex = 0;

    currentEfratStep = 1;
    
    // Reset steps visual indicators
    for (let s = 1; s <= 4; s++) {
        const panel = document.getElementById(`efratPanel-${s}`);
        const indicator = document.getElementById(`stepIndicator-${s}`);
        panel.className = s === 1 ? 'wizard-panel active' : 'wizard-panel';
        indicator.className = s === 1 ? 'wizard-step active' : 'wizard-step';
    }

    document.getElementById('efratPrevBtn').disabled = true;
    document.getElementById('efratNextBtn').innerHTML = 'הבא';

    showToast('אירוע אפר"ת נשמר ביומן בהצלחה!');
    displayEfratLogs();
}

// Display EFRAT logs
function displayEfratLogs() {
    const logContainer = document.getElementById('efratRecordsLog');
    if (!logContainer) return;

    const logs = JSON.parse(localStorage.getItem('cbt_efrat_logs') || '[]');
    
    if (logs.length === 0) {
        logContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                <i class="fa-regular fa-folder-open" style="font-size: 2.5rem; margin-bottom: 0.8rem;"></i>
                <p>אין אירועי אפר"ת קודמים. תרגלו את האירוע הראשון שלכם בטופס הצידי.</p>
            </div>
        `;
        return;
    }

    logContainer.innerHTML = logs.map((log, index) => {
        return `
            <div class="record-item">
                <div class="record-header">
                    <span class="record-title" style="color: var(--secondary-color);">
                        <i class="fa-solid fa-arrows-split-up-and-left"></i>
                        <span>אירוע אפר"ת</span>
                    </span>
                    <span class="record-date">${log.date}</span>
                </div>
                
                <div class="record-meta">
                    <span class="meta-pill">רגש: ${log.emotion} (${log.intensity}/10)</span>
                    <span class="meta-pill">אכילה: ${log.eatingResponse}</span>
                </div>

                <div class="record-text" style="background-color: rgba(110, 130, 110, 0.03); border-right-color: var(--primary-color);">
                    <p><strong>א - אירוע:</strong> ${log.event}</p>
                    <p style="margin-top: 0.3rem;"><strong>פ - פרשנות אוטומטית:</strong> <span style="color: #c65a4c;">${log.thoughts}</span></p>
                    <p style="margin-top: 0.3rem; border-top: 1px dashed rgba(0,0,0,0.05); padding-top: 0.3rem;"><strong>💡 פרשנות אלטרנטיבית:</strong> <span style="color: var(--primary-dark); font-weight: 600;">${log.altThoughts}</span></p>
                    <p style="margin-top: 0.3rem;"><strong>ת - תגובה/התנהגות:</strong> ${log.behavior}</p>
                </div>

                <div style="text-align: left; margin-top: 0.5rem;">
                    <button class="btn-delete" onclick="deleteEfratLog(${index})"><i class="fa-solid fa-trash-can"></i> מחק אירוע</button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteEfratLog(index) {
    const logs = JSON.parse(localStorage.getItem('cbt_efrat_logs') || '[]');
    logs.splice(index, 1);
    localStorage.setItem('cbt_efrat_logs', JSON.stringify(logs));
    displayEfratLogs();
    showToast('האירוע נמחק מיומן אפר"ת', 'error');
}


/* ==========================================
   3. QUESTIONNAIRES & DIAGNOSTICS LOGIC
   ========================================== */

// 3.1 INTAKE FORM PDF GENERATION
function generateIntakeSummary(event) {
    event.preventDefault();

    const name = document.getElementById('intakeName').value.trim();
    const age = document.getElementById('intakeAge').value.trim();
    const diets = document.getElementById('intakeDiets').value.trim() || 'לא תועד';
    const night = document.getElementById('intakeNightEating').value;
    const readiness = document.getElementById('intakeReadiness').value;
    const goals = document.getElementById('intakeGoals').value.trim() || 'לא תועד';

    // Get checked triggers
    const triggerElements = document.querySelectorAll('input[name="triggerCheck"]:checked');
    const triggers = Array.from(triggerElements).map(el => el.value);
    const triggersText = triggers.length > 0 ? triggers.join(', ') : 'לא נבחרו טריגרים';

    const printPreview = document.getElementById('print-preview-section');
    if (!printPreview) return;

    printPreview.style.display = 'block';
    printPreview.innerHTML = `
        <div class="print-header">
            <h2>סיכום אינטק טיפולי: אכילה רגשית</h2>
            <p>הופק מהמרחב הטיפולי האישי בגישת CBT</p>
            <p style="font-size: 0.85rem; margin-top: 0.3rem;">תאריך הפקה: ${new Date().toLocaleDateString('he-IL')}</p>
        </div>

        <div class="print-section">
            <h3>פרטים אישיים</h3>
            <div class="print-grid">
                <div class="print-field"><strong>שם המטופל/ת:</strong> ${name}</div>
                <div class="print-field"><strong>גיל:</strong> ${age}</div>
            </div>
        </div>

        <div class="print-section">
            <h3>היסטוריית אכילה ומוכנות לטיפול</h3>
            <p style="margin-bottom: 0.5rem;"><strong>היסטוריית דיאטות ומשקל:</strong></p>
            <p style="background: #fdfdfd; padding: 0.8rem; border: 1px solid #eee; border-radius: 6px; margin-bottom: 1rem;">${diets}</p>
            
            <div class="print-grid">
                <div class="print-field"><strong>אכילה לילית מוגברת:</strong> ${night}</div>
                <div class="print-field"><strong>רמת מוכנות לשינוי (1-5):</strong> ${readiness}/5</div>
            </div>
        </div>

        <div class="print-section">
            <h3>טריגרים רגשיים מרכזיים</h3>
            <p style="font-size: 1.05rem; background: rgba(217, 138, 114, 0.05); padding: 0.8rem; border-right: 3px solid var(--secondary-color); border-radius: 4px;">
                ${triggersText}
            </p>
        </div>

        <div class="print-section">
            <h3>מטרות ויעדים טיפוליים</h3>
            <p style="background: #fdfdfd; padding: 0.8rem; border: 1px solid #eee; border-radius: 6px;">${goals}</p>
        </div>

        <div class="btn-group style-no-print" style="margin-top: 2rem; justify-content: center;">
            <button class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> הדפס או שמור כ-PDF</button>
            <button class="btn btn-secondary" onclick="hidePrintPreview()">סגור תצוגה מקדימה</button>
        </div>
    `;

    showToast('תצוגת אינטק מוכנה לייצוא! לחצו על כפתור ההדפסה.');
    printPreview.scrollIntoView({ behavior: 'smooth' });
}

function hidePrintPreview() {
    const printPreview = document.getElementById('print-preview-section');
    if (printPreview) {
        printPreview.style.display = 'none';
    }
}

// 3.2 EMOTIONAL EATING SCALE (EES) SCORING
function calculateEES(event) {
    event.preventDefault();

    const form = document.getElementById('eesForm');
    const formData = new FormData(form);
    
    let scores = {
        anger: [],
        anxiety: [],
        sadness: []
    };

    // Helper map questions to subscales (1-indexed based on EES structure in HTML)
    // Q1, Q4 -> Anger/Frustration
    // Q2, Q5 -> Anxiety/Stress
    // Q3, Q6 -> Sadness/Loneliness
    const mapping = {
        'ees-q1': 'anger',
        'ees-q4': 'anger',
        'ees-q2': 'anxiety',
        'ees-q5': 'anxiety',
        'ees-q3': 'sadness',
        'ees-q6': 'sadness'
    };

    let totalSum = 0;
    let answeredCount = 0;

    for (let [name, subscale] of Object.entries(mapping)) {
        const val = formData.get(name);
        if (val) {
            const num = parseInt(val);
            scores[subscale].push(num);
            totalSum += num;
            answeredCount++;
        }
    }

    if (answeredCount < 6) {
        showToast('אנא ענו על כל 6 השאלות כדי לקבל תוצאות מדויקות', 'error');
        return;
    }

    // Math averages
    const avgTotal = (totalSum / answeredCount).toFixed(1);
    const avgAnger = (scores.anger.reduce((a,b)=>a+b, 0) / scores.anger.length).toFixed(1);
    const avgAnxiety = (scores.anxiety.reduce((a,b)=>a+b, 0) / scores.anxiety.length).toFixed(1);
    const avgSadness = (scores.sadness.reduce((a,b)=>a+b, 0) / scores.sadness.length).toFixed(1);

    // Display total
    document.getElementById('eesScoreVal').textContent = avgTotal;

    // Width percentages for progress bars (out of 5 max score)
    const pctAnger = (parseFloat(avgAnger) / 5) * 100;
    const pctAnxiety = (parseFloat(avgAnxiety) / 5) * 100;
    const pctSadness = (parseFloat(avgSadness) / 5) * 100;

    document.getElementById('bar-anger').style.width = `${pctAnger}%`;
    document.getElementById('bar-anxiety').style.width = `${pctAnxiety}%`;
    document.getElementById('bar-sadness').style.width = `${pctSadness}%`;

    document.getElementById('val-anger').textContent = `${avgAnger} / 5`;
    document.getElementById('val-anxiety').textContent = `${avgAnxiety} / 5`;
    document.getElementById('val-sadness').textContent = `${avgSadness} / 5`;

    // Dynamic description and recommendation based on findings
    let desc = '';
    let recommendation = '';

    if (parseFloat(avgTotal) <= 2.0) {
        desc = 'הציון הכללי שלך נמוך, מה שמעיד על כך שרגשות קשים בדרך כלל אינם גוררים אצלך דחף חזק לפנות לאוכל. דפוסי האכילה שלך מאוזנים יחסית מבחינה רגשית.';
        recommendation = 'המשיכו לטפח מודעות קשובה וקשר בריא עם הגוף. אתם יכולים להיעזר ביומן מצב הרוח באופן מזדמן לצורך ניטור כללי.';
    } else if (parseFloat(avgTotal) <= 3.5) {
        desc = 'הציון הכללי שלך ברמה בינונית. ישנם מצבים רגשיים ספציפיים שבהם עולה בך דחף לאכול כדי להתנחם או לווסת את עוצמת הרגש.';
        recommendation = 'מומלץ להתמקד בתתי-המדדים שבהם הציון היה הגבוה ביותר. בכל פעם שעולה הרגש הזה, נסו להמתין 15 דקות לפני האכילה ולתרגל כתיבת יומן אפר"ת כדי לזהות את המחשבה המקשרת ביניהם.';
    } else {
        desc = 'הציון הכללי שלך גבוה, מה שמצביע על דפוס חזק של אכילה רגשית. אוכל מהווה עבורך כלי משמעותי וכמעט אוטומטי להתמודדות עם רגשות מכאיבים או מעוררים.';
        recommendation = 'זהו סימן משמעותי לכך שוויסות רגשות דרך אוכל הוא דפוס קבוע. טיפול CBT ממוקד יכול לסייע מאוד ברכישת כלים אלטרנטיביים להתמודדות. מומלץ בחום לנהל באופן עקבי יומן אפר"ת כדי לפרק את האוטומט, ולשתף את התוצאות הללו עם המטפלת.';
    }

    // Determine highest subscale to customize recommendation
    const maxVal = Math.max(parseFloat(avgAnger), parseFloat(avgAnxiety), parseFloat(avgSadness));
    let highestSub = '';
    if (maxVal === parseFloat(avgAnger)) highestSub = 'כעס או תסכול';
    else if (maxVal === parseFloat(avgAnxiety)) highestSub = 'חרדה, מתח או לחץ';
    else highestSub = 'עצב או בדידות';

    desc += ` הטריגר הרגשי המשמעותי ביותר עבורך הוא <strong>${highestSub}</strong> (ציון: ${maxVal.toFixed(1)}/5).`;

    document.getElementById('eesResultDesc').innerHTML = desc;
    document.getElementById('eesRecommendation').innerHTML = recommendation;

    // Display Results Box
    const resultsBox = document.getElementById('eesResults');
    resultsBox.style.display = 'block';
    
    saveAssessmentResult('אכילה רגשית (EES)', `${avgTotal} / 5`, `טריגר מוביל: ${highestSub}`, 'ees');

    // Smooth scroll to results
    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('תוצאות שאלון EES חושבו בהצלחה ונשמרו במעקב!');
}

// 3.3 MINDFUL EATING SCORING
function calculateMindfulEating(event) {
    event.preventDefault();

    const form = document.getElementById('mindfulForm');
    const formData = new FormData(form);

    let sum = 0;
    let answered = 0;

    for (let q = 1; q <= 4; q++) {
        const val = formData.get(`me-q${q}`);
        if (val) {
            sum += parseInt(val);
            answered++;
        }
    }

    if (answered < 4) {
        showToast('אנא ענו על כל השאלות בשאלון', 'error');
        return;
    }

    // Max score is 20, min is 4
    document.getElementById('mindfulScoreVal').textContent = `${sum} / 20`;

    let desc = '';
    let recommendation = '';
    let levelLabel = '';

    if (sum >= 16) {
        levelLabel = 'מודעות גבוהה';
        desc = `הציון שלך (${sum} מתוך 20) מעיד על <strong>רמת מודעות גבוהה מאוד</strong> באכילה. את/ה מחובר/ת היטב לאיתותי הרעב והשובע הפיזיולוגיים של הגוף ואוכל/ת בצורה קשובה.`;
        recommendation = 'המשיכו לתרגל אכילה ללא הסחות דעת, ואכלו לאט כדי לאפשר לגוף להנות מחוויית הארוחה בצורה מלאה.';
    } else if (sum >= 11) {
        levelLabel = 'מודעות בינונית';
        desc = `הציון שלך (${sum} מתוך 20) מעיד על <strong>רמת מודעות בינונית</strong> באכילה. לעיתים קרובות את/ה נסחפ/ת לאכילה אוטומטית, במיוחד כשאת/ה מוסח/ת על ידי מסכים או פועל/ת מתוך הרגל.`;
        recommendation = 'מומלץ להקפיד על כלל "אכילה ממוקדת": בלי מסכים או הסחות דעת לפחות פעם אחת ביום. שימו לב למהירות הלעיסה שלכם ונסו להניח את המזלג על השולחן בין ביס לביס.';
    } else {
        levelLabel = 'מודעות נמוכה';
        desc = `הציון שלך (${sum} מתוך 20) מעיד על <strong>רמת מודעות נמוכה</strong> באכילה. אכילה מתוך הסחת דעת מוחלטת, אכילה מהירה מאוד וקושי לעצור כשהגוף שבע הם דפוסים קבועים אצלך.`;
        recommendation = 'היעדר קשב באכילה מקשה מאוד על ניהול משקל וויסות אכילה רגשית. מומלץ להתחיל לתרגל אכילה קשובה מדורגת: התחילו ב-3 ביסים ראשונים מודעים לחלוטין בכל ארוחה, שבהם תתרכזו בריח, במרקם ובקצב הלעיסה.';
    }

    document.getElementById('mindfulResultDesc').innerHTML = desc;
    document.getElementById('mindfulRecommendation').innerHTML = recommendation;

    const resultsBox = document.getElementById('mindfulResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('אכילה קשובה', `${sum} / 20`, levelLabel, 'mindful');
    
    // Smooth scroll to results
    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('תוצאות אבחון אכילה קשובה מוכנות ונשמרו במעקב!');
}

/* ==========================================
   3.4 MOTIVATION FOR CHANGE LOGIC
   ========================================== */
function calculateMotivation(event) {
    event.preventDefault();

    const imp = parseInt(document.getElementById('motImportance').value, 10);
    const conf = parseInt(document.getElementById('motConfidence').value, 10);
    const read = parseInt(document.getElementById('motReadiness').value, 10);

    const form = document.getElementById('motivationForm');
    const formData = new FormData(form);

    let likertSum = 0;
    for (let i = 1; i <= 4; i++) {
        const val = formData.get(`mot-q${i}`);
        if (!val) {
            showToast('אנא ענו על כל ההיגדים בשאלון המוטיבציה', 'error');
            return;
        }
        likertSum += parseInt(val, 10);
    }

    const pros = document.getElementById('motPros').value.trim();
    const cons = document.getElementById('motCons').value.trim();

    // Rulers max = 30, Likert max = 20 => total max = 50 -> percentage
    const totalPoints = imp + conf + read + likertSum;
    const pct = Math.round((totalPoints / 50) * 100);

    document.getElementById('motScoreVal').textContent = `${pct}%`;

    document.getElementById('bar-mot-imp').style.width = `${imp * 10}%`;
    document.getElementById('bar-mot-conf').style.width = `${conf * 10}%`;
    document.getElementById('bar-mot-read').style.width = `${read * 10}%`;

    document.getElementById('val-mot-imp').textContent = `${imp} / 10`;
    document.getElementById('val-mot-conf').textContent = `${conf} / 10`;
    document.getElementById('val-mot-read').textContent = `${read} / 10`;

    let stageTitle = '';
    let desc = '';
    let rec = '';

    if (pct >= 75) {
        stageTitle = 'שלב הפעולה והמחויבות הגבוהה';
        desc = `ציון המוטיבציה שלך (${pct}%) מצביע על בשלות רבה ומוכנות גבוהה לשינוי מעשי. את/ה רואה את היתרונות בבירור ונמצא/ת בעמדה מצוינת ליישום תכניות פעולה (Action Plans).`;
        rec = 'נצל/י את התנופה הנוכחית לקביעת משימה שבועית מדידה אחת בכלי "מדידה והתמדה". מומלץ למפות מראש את המכשולים שציינת ולהכין כרטיסיית התמודדות (Coping Card) למצבים מאתגרים.';
    } else if (pct >= 50) {
        stageTitle = 'שלב ההתלבטות וההכנה (Contemplation / Preparation)';
        desc = `ציון המוטיבציה שלך (${pct}%) משקף רצון לשינוי לצד חשש טבעי או תחושת עומס. זהו שלב תקין ונפוץ לפני כניסה לשגרה חדשה.`;
        if (imp >= 7 && conf <= 5) {
            rec = 'שמנו לב שהשינוי חשוב לך מאוד, אך הביטחון ביכולת להצליח מעט נמוך יותר. בשיטת ג׳ודית בק אנו מחלקים את היעד לצעדים קטנים וריאליים ("מיקרו-הצלחות") כדי לבנות ביטחון ומסוגלות בהדרגה.';
        } else {
            rec = 'מומלץ לקרוא מדי בוקר את רשימת היתרונות שכתבת ולבחור הרגל קטן אחד שקל לך להתמיד בו ב-7 הימים הקרובים.';
        }
    } else {
        stageTitle = 'שלב ההרהור הראשוני (Pre-contemplation / Early Contemplation)';
        desc = `ציון המוטיבציה שלך (${pct}%) מראה שכרגע השינוי מרגיש מאיים, כבד או רחוק מסדר העדיפויות המיידי.`;
        rec = 'אין צורך לכפות שינוי חד בבת אחת. מומלץ להתחיל בתצפית סקרנית ולא שיפוטית דרך "יומן מצב רוח", ולבחון עם המטפלת מה מקשה כרגע על תחושת המסוגלות.';
    }

    if (pros) {
        rec += `<br><br><strong>המניע המרכזי שציינת:</strong> "${escapeHtml(pros)}"`;
    }
    if (cons) {
        rec += `<br><strong>חסם לתשומת לב:</strong> "${escapeHtml(cons)}"`;
    }

    document.getElementById('motStageTitle').textContent = stageTitle;
    document.getElementById('motResultDesc').innerHTML = desc;
    document.getElementById('motRecommendation').innerHTML = rec;

    const resultsBox = document.getElementById('motivationResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('מוטיבציה לשינוי', `${pct}%`, stageTitle, 'motivation');

    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('מדד המוטיבציה חושב ונשמר במעקב!');
}

/* ==========================================
   3.5 MEASUREMENT & ADHERENCE TRACKER LOGIC
   ========================================== */
function saveAssessmentResult(scaleName, scoreDisplay, summaryLabel, category) {
    const history = JSON.parse(localStorage.getItem('cbt_assessment_history') || '[]');
    history.unshift({
        type: 'assessment',
        scaleName,
        scoreDisplay,
        summaryLabel,
        category,
        date: new Date().toLocaleString('he-IL', { hour12: false })
    });
    localStorage.setItem('cbt_assessment_history', JSON.stringify(history));
    displayAdherenceDashboard();
}

function saveAdherenceLog(event) {
    event.preventDefault();

    const period = document.getElementById('adhPeriod').value.trim();
    const feeling = parseInt(document.getElementById('adhFeeling').value, 10);
    const days = parseInt(document.getElementById('adhDays').value, 10);
    const notes = document.getElementById('adhNotes').value.trim() || 'ללא הערות נוספות';

    const checkedTasks = Array.from(document.querySelectorAll('input[name="adhTask"]:checked')).map(el => el.value);
    const totalTasks = 5;
    // Adherence combines task completion (60%) + days persistence out of 7 (40%)
    const taskPct = (checkedTasks.length / totalTasks) * 60;
    const daysPct = (days / 7) * 40;
    const adherencePct = Math.round(taskPct + daysPct);

    const record = {
        period,
        feeling,
        days,
        tasks: checkedTasks,
        adherencePct,
        notes,
        date: new Date().toLocaleString('he-IL', { hour12: false })
    };

    const logs = JSON.parse(localStorage.getItem('cbt_adherence_logs') || '[]');
    logs.unshift(record);
    localStorage.setItem('cbt_adherence_logs', JSON.stringify(logs));

    document.getElementById('adherenceForm').reset();
    document.getElementById('adhDays').value = 4;
    document.getElementById('adhDaysVal').textContent = '4';

    showToast(`מדידת ההתמדה נשמרה! ציון התמדה: ${adherencePct}%`);
    displayAdherenceDashboard();
}

function displayAdherenceDashboard() {
    const adherenceLogs = JSON.parse(localStorage.getItem('cbt_adherence_logs') || '[]');
    const assessmentHistory = JSON.parse(localStorage.getItem('cbt_assessment_history') || '[]');

    const kpiAvg = document.getElementById('kpiAdherenceAvg');
    const kpiCount = document.getElementById('kpiEntriesCount');
    const kpiMood = document.getElementById('kpiMoodTrend');
    const container = document.getElementById('adherenceRecordsLog');

    if (!kpiAvg || !kpiCount || !kpiMood || !container) return;

    if (adherenceLogs.length > 0) {
        const avgAdh = Math.round(adherenceLogs.reduce((acc, item) => acc + item.adherencePct, 0) / adherenceLogs.length);
        const avgFeeling = (adherenceLogs.reduce((acc, item) => acc + item.feeling, 0) / adherenceLogs.length).toFixed(1);
        kpiAvg.textContent = `${avgAdh}%`;
        kpiMood.textContent = `${avgFeeling} / 10`;
    } else {
        kpiAvg.textContent = '0%';
        kpiMood.textContent = '-';
    }

    kpiCount.textContent = adherenceLogs.length + assessmentHistory.length;

    if (adherenceLogs.length === 0 && assessmentHistory.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                <i class="fa-solid fa-chart-line" style="font-size: 2.5rem; margin-bottom: 0.8rem;"></i>
                <p>עדיין לא נרשמו מדידות התמדה או תוצאות שאלונים. מלאו מעקב התמדה או כל אחד מהשאלונים באתר כדי לראות התקדמות לאורך זמן.</p>
            </div>
        `;
        return;
    }

    let html = '';

    if (adherenceLogs.length > 0) {
        html += `<h4 style="color: var(--primary-dark); margin-bottom: 0.8rem; font-family: 'Rubik';">מעקבי התמדה במשימות CBT</h4>`;
        html += adherenceLogs.map((log, index) => `
            <div class="record-item">
                <div class="record-header">
                    <span class="record-title">
                        <i class="fa-solid fa-calendar-check" style="color: var(--primary-color);"></i>
                        <span>${escapeHtml(log.period)}</span>
                    </span>
                    <span class="record-date">${escapeHtml(log.date)}</span>
                </div>
                <div class="record-meta">
                    <span class="meta-pill">התמדה: ${log.adherencePct}%</span>
                    <span class="meta-pill">ימים בשבוע: ${log.days}/7</span>
                    <span class="meta-pill">תחושה: ${log.feeling}/10</span>
                </div>
                <div class="subscale-bar-wrapper" style="margin-bottom: 0.8rem;">
                    <div class="subscale-bar" style="width: ${log.adherencePct}%; background-color: var(--primary-color);"></div>
                </div>
                <div class="record-text">
                    <p><strong>משימות שבוצעו (${log.tasks.length}/5):</strong> ${log.tasks.length > 0 ? log.tasks.map(t => escapeHtml(t)).join(' • ') : 'לא סומנו משימות'}</p>
                    <p style="margin-top: 0.3rem;"><strong>תובנות והערות:</strong> ${escapeHtml(log.notes)}</p>
                </div>
                <div style="text-align: left; margin-top: 0.5rem;">
                    <button class="btn-delete" onclick="deleteAdherenceLog(${index})"><i class="fa-solid fa-trash-can"></i> מחק מעקב</button>
                </div>
            </div>
        `).join('');
    }

    if (assessmentHistory.length > 0) {
        html += `<h4 style="color: var(--secondary-color); margin: 1.5rem 0 0.8rem; font-family: 'Rubik';">תוצאות שאלונים ומדדים לאורך זמן (Outcome Monitoring)</h4>`;
        html += assessmentHistory.map((item, index) => {
            const isBeck = ['bdi', 'bai', 'das', 'bhs'].includes(item.category);
            return `
                <div class="record-item">
                    <div class="record-header">
                        <span class="record-title">
                            <span class="history-badge ${isBeck ? 'beck' : ''}">${escapeHtml(item.scaleName)}</span>
                        </span>
                        <span class="record-date">${escapeHtml(item.date)}</span>
                    </div>
                    <div class="record-meta">
                        <span class="meta-pill">תוצאה: ${escapeHtml(item.scoreDisplay)}</span>
                        <span class="meta-pill">${escapeHtml(item.summaryLabel)}</span>
                    </div>
                    <div style="text-align: left;">
                        <button class="btn-delete" onclick="deleteAssessmentRecord(${index})"><i class="fa-solid fa-trash-can"></i> הסר</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    container.innerHTML = html;
}

function deleteAdherenceLog(index) {
    const logs = JSON.parse(localStorage.getItem('cbt_adherence_logs') || '[]');
    logs.splice(index, 1);
    localStorage.setItem('cbt_adherence_logs', JSON.stringify(logs));
    displayAdherenceDashboard();
    showToast('רישום ההתמדה נמחק', 'error');
}

function deleteAssessmentRecord(index) {
    const history = JSON.parse(localStorage.getItem('cbt_assessment_history') || '[]');
    history.splice(index, 1);
    localStorage.setItem('cbt_assessment_history', JSON.stringify(history));
    displayAdherenceDashboard();
    showToast('המדידה הוסרה מהיסטוריית ההתקדמות', 'error');
}

function clearAssessmentHistory() {
    localStorage.removeItem('cbt_adherence_logs');
    localStorage.removeItem('cbt_assessment_history');
    displayAdherenceDashboard();
    showToast('כל מדדי ההתמדה והשאלונים אופסו', 'error');
}

/* ==========================================
   3.6 JUDITH BECK CBT QUESTIONNAIRES SUITE
   ========================================== */
function switchBeckTab(beckId) {
    const panels = document.querySelectorAll('.beck-panel');
    panels.forEach(p => p.classList.remove('active'));

    const target = document.getElementById(`beck-${beckId}`);
    if (target) target.classList.add('active');

    const tabs = document.querySelectorAll('.beck-subtab');
    tabs.forEach(t => {
        if (t.getAttribute('data-beck') === beckId) t.classList.add('active');
        else t.classList.remove('active');
    });
}

// 1. Beck Depression Check (BDI-inspired)
function calculateBDI(event) {
    event.preventDefault();
    const formData = new FormData(document.getElementById('bdiForm'));

    let cogSum = 0;
    let somSum = 0;

    for (let q = 1; q <= 10; q++) {
        const val = formData.get(`bdi-q${q}`);
        if (val === null) {
            showToast('אנא ענו על כל 10 הסעיפים במדד הדיכאון', 'error');
            return;
        }
        const num = parseInt(val, 10);
        if (q <= 6) cogSum += num;
        else somSum += num;
    }

    const total = cogSum + somSum;
    document.getElementById('bdiScoreVal').textContent = total;
    document.getElementById('bar-bdi-cog').style.width = `${(cogSum / 18) * 100}%`;
    document.getElementById('bar-bdi-som').style.width = `${(somSum / 12) * 100}%`;
    document.getElementById('val-bdi-cog').textContent = `${cogSum} / 18`;
    document.getElementById('val-bdi-som').textContent = `${somSum} / 12`;

    let level = '';
    let desc = '';
    let rec = '';

    if (total <= 4) {
        level = 'רמה מינימלית (תקין)';
        desc = `הציון (${total}/30) מעיד על מצב רוח מאוזן יחסית וללא עומס רגשי משמעותי של תסמיני דיכאון בשבועיים האחרונים.`;
        rec = 'מומלץ לשמר הרגלי שגרה מיטיבים, שינה סדירה ופעילויות של מסוגלות והנאה (Mastery & Pleasure).';
    } else if (total <= 9) {
        level = 'עומס קל של מצב רוח ירוד';
        desc = `הציון (${total}/30) משקף תסמינים קלים של ירידה במצב הרוח או באנרגיה.`;
        rec = 'בשיטת ג׳ודית בק מומלץ בשלב זה לשלב לוח פעילות שבועי (Activity Scheduling) שמכניס פעולות קטנות שנותנות תחושה של הישג והנאה, לצד זיהוי מחשבות ביקורתיות בדף המחשבות.';
    } else if (total <= 18) {
        level = 'רמה בינונית של תסמיני דיכאון';
        desc = `הציון (${total}/30) מעיד על מצוקה רגשית בינונית המשפיעה על האנרגיה, מצב הרוח והמחשבות האוטומטיות.`;
        rec = 'מומלץ מאוד לשתף את המטפלת בתוצאה זו בפגישה הקרובה. ב-CBT נעבוד על הפעלה התנהגותית הדרגתית, איתגור אמונות יסוד של כישלון או אשמה בדף המחשבות, ומעקב תדיר ביומן מצב הרוח.';
    } else {
        level = 'רמה משמעותית (מומלץ ליווי מקצועי צמוד)';
        desc = `הציון (${total}/30) מצביע על עומס רגשי כבד ומשמעותי בתקופה האחרונה.`;
        rec = '<strong>חשוב:</strong> מומלץ לפנות בהקדם לאיש/אשת מקצוע בבריאות הנפש או לרופא/ת המשפחה להערכה מסודרת ותמיכה מתאימה. אם עולה מצוקה חריפה, ניתן לפנות למוקד ער"ן (1201) בכל שעה.';
    }

    document.getElementById('bdiLevelTitle').textContent = level;
    document.getElementById('bdiResultDesc').innerHTML = desc;
    document.getElementById('bdiRecommendation').innerHTML = rec;

    const resultsBox = document.getElementById('bdiResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('ג׳ודית בק - דיכאון (BDI)', `${total} / 30`, level, 'bdi');

    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('תוצאות מדד הדיכאון (BDI) חושבו ונשמרו במעקב!');
}

// 2. Beck Anxiety Check (BAI-inspired)
function calculateBAI(event) {
    event.preventDefault();
    const formData = new FormData(document.getElementById('baiForm'));

    let cogSum = 0;
    let somSum = 0;

    for (let q = 1; q <= 10; q++) {
        const val = formData.get(`bai-q${q}`);
        if (val === null) {
            showToast('אנא ענו על כל 10 הסעיפים במדד החרדה', 'error');
            return;
        }
        const num = parseInt(val, 10);
        if (q <= 5) cogSum += num;
        else somSum += num;
    }

    const total = cogSum + somSum;
    document.getElementById('baiScoreVal').textContent = total;
    document.getElementById('bar-bai-cog').style.width = `${(cogSum / 15) * 100}%`;
    document.getElementById('bar-bai-som').style.width = `${(somSum / 15) * 100}%`;
    document.getElementById('val-bai-cog').textContent = `${cogSum} / 15`;
    document.getElementById('val-bai-som').textContent = `${somSum} / 15`;

    let level = '';
    let desc = '';
    let rec = '';

    if (total <= 4) {
        level = 'חרדה מינימלית';
        desc = `הציון (${total}/30) מצביע על רמת חרדה נמוכה ותחושת רגיעה יחסית בשבוע האחרון.`;
        rec = 'המשיכו לתרגל מודעות גופנית וקשיבות (Mindfulness) לשמירה על ויסות רגשי יציב.';
    } else if (total <= 10) {
        level = 'חרדה קלה';
        desc = `הציון (${total}/30) מעיד על תסמיני מתח או דאגנות קלה.`;
        rec = cogSum >= somSum
            ? 'המרכיב הקוגניטיבי בולט יותר: מומלץ לתרגל את שאלות הבדיקה של ג׳ודית בק ("מה הכי גרוע שיכול לקרות? מה הכי סביר שיקרה? איך אתמודד?").'
            : 'המרכיב הגופני בולט יותר: מומלץ לשלב נשימה סרעפתית איטית (4 שניות שאיפה, 6 שניות נשיפה) והרפיית שרירים.';
    } else if (total <= 18) {
        level = 'חרדה בינונית';
        desc = `הציון (${total}/30) מעיד על עומס משמעותי של דאגות ו/או תסמינים גופניים של מתח.`;
        rec = 'מומלץ להשתמש בדף המחשבות של בק להפחתת קטסטרופיזציה ("הערכת סיכון מול משאבי התמודדות"), ולהגדיר "זמן דאגה" מוגבל ביום לצד חשיפה הדרגתית למצבים מהם נמנעים.';
    } else {
        level = 'חרדה גבוהה (מומלץ ליווי מקצועי)';
        desc = `הציון (${total}/30) מצביע על רמת חרדה גבוהה המשפיעה על התחושה הגופנית והשקט הנפשי.`;
        rec = 'מומלץ להביא תוצאה זו לטיפול CBT ממוקד חרדה, לשלב טכניקות קרקוע (5-4-3-2-1) ונשימה מרגיעה, ובמידת הצורך להיוועץ באיש מקצוע רפואי.';
    }

    document.getElementById('baiLevelTitle').textContent = level;
    document.getElementById('baiResultDesc').innerHTML = desc;
    document.getElementById('baiRecommendation').innerHTML = rec;

    const resultsBox = document.getElementById('baiResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('ג׳ודית בק - חרדה (BAI)', `${total} / 30`, level, 'bai');

    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('תוצאות מדד החרדה (BAI) חושבו ונשמרו במעקב!');
}

// 3. Dysfunctional Attitude & Core Beliefs Check (DAS / CCD)
function calculateDAS(event) {
    event.preventDefault();
    const formData = new FormData(document.getElementById('dasForm'));

    let helpless = 0;
    let unlovable = 0;
    let worthless = 0;

    for (let q = 1; q <= 9; q++) {
        const val = formData.get(`das-q${q}`);
        if (!val) {
            showToast('אנא ענו על כל 9 ההיגדים בשאלון העמדות ואמונות היסוד', 'error');
            return;
        }
        const num = parseInt(val, 10);
        if (q <= 3) helpless += num;
        else if (q <= 6) unlovable += num;
        else worthless += num;
    }

    const total = helpless + unlovable + worthless;
    document.getElementById('dasScoreVal').textContent = total;

    document.getElementById('bar-das-helpless').style.width = `${(helpless / 15) * 100}%`;
    document.getElementById('bar-das-unlovable').style.width = `${(unlovable / 15) * 100}%`;
    document.getElementById('bar-das-worthless').style.width = `${(worthless / 15) * 100}%`;

    document.getElementById('val-das-helpless').textContent = `${helpless} / 15`;
    document.getElementById('val-das-unlovable').textContent = `${unlovable} / 15`;
    document.getElementById('val-das-worthless').textContent = `${worthless} / 15`;

    const maxCluster = Math.max(helpless, unlovable, worthless);
    let dominantName = '';
    let altBelief = '';

    if (maxCluster === helpless) {
        dominantName = 'חוסר אונים / חוסר מסוגלות';
        altBelief = '"אני יכול/ה להתמודד עם אתגרים צעד אחר צעד, וגם אם קשה לי — יש לי משאבים ויכולת לבקש עזרה."';
    } else if (maxCluster === unlovable) {
        dominantName = 'חוסר אהבה / פחד מדחייה';
        altBelief = '"אני ראוי/ה לקשר ולקבלה גם עם החולשות והטעויות שלי; איני חייב/ת לרצות את כולם כדי להיות אהוב/ה."';
    } else {
        dominantName = 'חוסר ערך / פרפקציוניזם נוקשה';
        altBelief = '"הערך שלי כאדם אינו נמחק בגלל טעות או סטייה מתכנית; התקדמות חלקית היא עדיין הצלחה."';
    }

    document.getElementById('dasResultDesc').innerHTML = `ציון נוקשות העמדות הכולל הוא <strong>${total} מתוך 45</strong>. האשכול הקוגניטיבי הבולט ביותר כרגע הוא <strong>${dominantName}</strong> (${maxCluster}/15).`;
    document.getElementById('dasRecommendation').innerHTML = `במודל ההמשגה של ג׳ודית בק, המטרה היא לזהות את אמונת היסוד ולאמן "אמונה חדשה מאוזנת" (Positive Core Belief Worksheet).<br><strong>הצעה לאמונה חלופית לתרגול:</strong> ${altBelief}`;

    const resultsBox = document.getElementById('dasResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('ג׳ודית בק - אמונות יסוד (DAS)', `${total} / 45`, `אשכול מוביל: ${dominantName}`, 'das');

    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('פרופיל אמונות היסוד מופה ונשמר במעקב!');
}

// 4. Beck Hopelessness Check (BHS-inspired)
function calculateBHS(event) {
    event.preventDefault();
    const formData = new FormData(document.getElementById('bhsForm'));

    let sum = 0;
    for (let q = 1; q <= 6; q++) {
        const val = formData.get(`bhs-q${q}`);
        if (val === null) {
            showToast('אנא ענו על כל 6 השאלות במדד התקווה', 'error');
            return;
        }
        sum += parseInt(val, 10);
    }

    document.getElementById('bhsScoreVal').textContent = `${sum} / 6`;

    let level = '';
    let desc = '';
    let rec = '';

    if (sum <= 1) {
        level = 'רמת תקווה ואופטימיות גבוהה';
        desc = `ציון חוסר התקווה נמוך מאוד (${sum}/6), המעיד על ראייה חיובית ומציאותית של יכולת השינוי בעתיד.`;
        rec = 'תחושת תקווה היא גורם חוסן אדיר ב-CBT. המשיכו לחזק אותה באמצעות תיעוד הצלחות יומי ("יומן הישגים חיוביים" לפי בק).';
    } else if (sum <= 3) {
        level = 'רמת תקווה בינונית / תנודתית';
        desc = `הציון (${sum}/6) משקף רגעים של ספק לגבי העתיד לצד אמונה מסוימת ביכולת לשינוי.`;
        rec = 'מומלץ לפרק יעדים גדולים לצעדים קטנים שניתן לראות תוצאה שלהם בטווח של 48 שעות, ולתרגל רשימת "ראיות להצלחות עבר".';
    } else {
        level = 'פסימיות וייאוש משמעותיים';
        desc = `הציון (${sum}/6) מעיד על תחושה גבוהה שהמצב לא ישתפר, תופעה קוגניטיבית שג׳ודית ואהרון בק מכנים "המשולש הקוגניטיבי — תפיסה שלילית של העתיד".`;
        rec = 'ייאוש קוגניטיבי מקטין מוטיבציה לפעולה. חשוב מאוד להעלות תוצאה זו בשיחה עם המטפלת ולבנות תכנית פעולה פשוטה ומוגנת שתחזיר בהדרגה תחושת שליטה ותקווה.';
    }

    document.getElementById('bhsLevelTitle').textContent = level;
    document.getElementById('bhsResultDesc').innerHTML = desc;
    document.getElementById('bhsRecommendation').innerHTML = rec;

    const resultsBox = document.getElementById('bhsResults');
    resultsBox.style.display = 'block';

    saveAssessmentResult('ג׳ודית בק - תקווה לעתיד (BHS)', `${sum} / 6`, level, 'bhs');

    resultsBox.scrollIntoView({ behavior: 'smooth' });
    showToast('מדד התקווה חושב ונשמר במעקב!');
}

// 5. Judith Beck Thought Record & Action Plan Worksheet
function saveBeckWorksheet(event) {
    event.preventDefault();

    const situation = document.getElementById('bwSituation').value.trim();
    const coreBelief = document.getElementById('bwCoreBelief').value;
    const autoThought = document.getElementById('bwAutoThought').value.trim();
    const beliefBefore = document.getElementById('bwBeliefBefore').value.trim() || '-';
    const evidenceFor = document.getElementById('bwEvidenceFor').value.trim() || 'לא צוינו ראיות';
    const evidenceAgainst = document.getElementById('bwEvidenceAgainst').value.trim();
    const balancedResponse = document.getElementById('bwBalancedResponse').value.trim();
    const beliefAfter = document.getElementById('bwBeliefAfter').value.trim() || '-';
    const actionPlan = document.getElementById('bwActionPlan').value.trim();

    const record = {
        situation,
        coreBelief,
        autoThought,
        beliefBefore,
        evidenceFor,
        evidenceAgainst,
        balancedResponse,
        beliefAfter,
        actionPlan,
        date: new Date().toLocaleString('he-IL', { hour12: false })
    };

    const list = JSON.parse(localStorage.getItem('cbt_beck_worksheets') || '[]');
    list.unshift(record);
    localStorage.setItem('cbt_beck_worksheets', JSON.stringify(list));

    document.getElementById('beckWorksheetForm').reset();
    document.getElementById('bwBeliefBefore').value = '85%';
    document.getElementById('bwBeliefAfter').value = '35%';

    showToast('דף העבודה וכרטיסיית ההתמודדות נשמרו בהצלחה!');
    displayBeckWorksheets();
}

function displayBeckWorksheets() {
    const container = document.getElementById('beckWorksheetArchive');
    if (!container) return;

    const list = JSON.parse(localStorage.getItem('cbt_beck_worksheets') || '[]');
    if (list.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <h4 style="color: var(--primary-dark); font-family: 'Rubik'; margin-bottom: 1rem;">דפי עבודה וכרטיסיות התמודדות שמורות (Coping Cards)</h4>
        ${list.map((w, index) => `
            <div class="coping-card-preview">
                <div class="record-header">
                    <span class="record-title">
                        <i class="fa-solid fa-id-card" style="color: var(--primary-color);"></i>
                        <span>כרטיסיית התמודדות: ${escapeHtml(w.situation)}</span>
                    </span>
                    <span class="record-date">${escapeHtml(w.date)}</span>
                </div>
                <div class="record-meta">
                    <span class="meta-pill">אמונת יסוד: ${escapeHtml(w.coreBelief)}</span>
                    <span class="meta-pill">אמונה במחשבה: ${escapeHtml(w.beliefBefore)} ➔ ${escapeHtml(w.beliefAfter)}</span>
                </div>
                <p style="margin-bottom: 0.4rem;"><strong>מחשבה אוטומטית:</strong> <span style="color: #b45d45;">${escapeHtml(w.autoThought)}</span></p>
                <p style="margin-bottom: 0.4rem;"><strong>ראיות בעד / נגד:</strong> ${escapeHtml(w.evidenceFor)} | <strong>נגד:</strong> ${escapeHtml(w.evidenceAgainst)}</p>
                <p style="margin-bottom: 0.4rem; color: var(--primary-dark);"><strong>✓ תגובה מאוזנת (לשינון):</strong> ${escapeHtml(w.balancedResponse)}</p>
                <p style="background: rgba(110, 130, 110, 0.08); padding: 0.6rem 0.8rem; border-radius: 8px; margin-top: 0.5rem;"><strong>🎯 תכנית פעולה (Action Plan):</strong> ${escapeHtml(w.actionPlan)}</p>
                <div style="text-align: left; margin-top: 0.6rem;">
                    <button class="btn-delete" onclick="deleteBeckWorksheet(${index})"><i class="fa-solid fa-trash-can"></i> מחק כרטיסייה</button>
                </div>
            </div>
        `).join('')}
    `;
}

function deleteBeckWorksheet(index) {
    const list = JSON.parse(localStorage.getItem('cbt_beck_worksheets') || '[]');
    list.splice(index, 1);
    localStorage.setItem('cbt_beck_worksheets', JSON.stringify(list));
    displayBeckWorksheets();
    showToast('כרטיסיית ההתמודדות נמחקה', 'error');
}

/* ==========================================
   4. CONTACT FORM LOGIC
   ========================================== */
function handleContactSubmit(event) {
    event.preventDefault();

    const name = document.getElementById('contactName').value.trim();
    const phone = document.getElementById('contactPhone').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const message = document.getElementById('contactMsg').value.trim();

    if (!name || !phone || !email || !message) {
        showToast('אנא מלאו את כל שדות החובה בטופס', 'error');
        return;
    }

    // In a production app, we would send this data to a backend.
    // For now, we simulate a successful form submission and save to local logs.
    const contactData = { name, phone, email, message, date: new Date().toLocaleString() };
    const messages = JSON.parse(localStorage.getItem('cbt_contact_messages') || '[]');
    messages.push(contactData);
    localStorage.setItem('cbt_contact_messages', JSON.stringify(messages));

    // Reset Form
    document.getElementById('contactForm').reset();
    
    showToast('הודעתך נשלחה בהצלחה! נציג יחזור אליך בהקדם.');
}

/* ==========================================
   5. THERAPEUTIC ROADMAP (20 SESSIONS)
   ========================================== */

let activeRoadmapPhase = 'all';

const THERAPEUTIC_ROADMAP_PHASES = [
    {
        id: '1',
        title: 'שלב א׳: היכרות, אבחון והבנת המנגנון',
        range: 'מפגשים 1–4',
        goal: 'ביסוס קשר טיפולי בטוח ונטול שיפוטיות, המשגה ראשונית והנחת תשתית תזונתית ורגשית יציבה.',
        sessions: [
            {
                num: 1,
                title: 'אינטק, ברית טיפולית והצבת מטרות',
                goals: 'היכרות, מיפוי היסטוריית אכילה ודיאטות, תיאום ציפיות, הצגת מודל ה-CBT והגדרת 3 יעדים מדידים.',
                tools: 'ראיון קליני, חוזה טיפולי, שאלון מוטיבציה לשינוי.',
                homework: 'מילוי שאלון אינטק ושאלון מוטיבציה לשינוי באתר.',
                links: [
                    { label: 'שאלון אינטק', page: 'diagnostics', tab: 'intake', icon: 'fa-clipboard-list' },
                    { label: 'מוטיבציה לשינוי', page: 'diagnostics', tab: 'motivation', icon: 'fa-bolt' }
                ]
            },
            {
                num: 2,
                title: 'פסיכוחינוך: מעגל האכילה הרגשית',
                goals: 'הבנת ההבדל בין רעב פיזיולוגי לרעב רגשי ומיפוי הרגשות הדומיננטיים המפעילים דחף (כעס, חרדה, עצב).',
                tools: 'מודל מחשבה–רגש–גוף–התנהגות ואבחון EES.',
                homework: 'תחילת רישום יומיומי ביומן מצב רוח (התבוננות ללא שיפוטיות).',
                links: [
                    { label: 'שאלון EES', page: 'diagnostics', tab: 'ees', icon: 'fa-chart-column' },
                    { label: 'יומן מצב רוח', page: 'mood', tab: null, icon: 'fa-face-smile' }
                ]
            },
            {
                num: 3,
                title: 'ייצוב אכילה וסולם רעב–שובע',
                goals: 'פירוק "מעגל הדיאטה–חסך–פיצוי" וביסוס אכילה סדירה (CBT-E) למניעת רעב קיצוני המתחזה לדחף רגשי.',
                tools: 'סולם רעב–שובע (1–10) ותכנון עוגני ארוחות יומיים.',
                homework: 'תיעוד רמת רעב לפני ואחרי ארוחה אחת ביום ושמירה על מרווחים סבירים.',
                links: [
                    { label: 'ספרייה ותיאוריה', page: 'resources', tab: null, icon: 'fa-book-open' }
                ]
            },
            {
                num: 4,
                title: 'מיפוי טריגרים אישיים ושעות סיכון',
                goals: 'זיהוי דפוסים חוזרים מיומני השבועיים הראשונים: מקומות, זמנים (ערב/לילה), מצבים ומחשבות מקדימות.',
                tools: 'מפת טריגרים אישית (חיצוניים ופנימיים) וכלי מדידה והתמדה.',
                homework: 'סימון 3 "נקודות חמות" שבועיות ומעקב התמדה באתר.',
                links: [
                    { label: 'מדידה והתמדה', page: 'diagnostics', tab: 'adherence', icon: 'fa-list-check' }
                ]
            }
        ]
    },
    {
        id: '2',
        title: 'שלב ב׳: מיינדפולנס, נשימה וויסות גופני',
        range: 'מפגשים 5–8',
        goal: 'יצירת מרווח בין הגירוי הרגשי לתגובה האוטומטית דרך קרקוע, נשימה ונוכחות בכאן ועכשיו.',
        sessions: [
            {
                num: 5,
                title: 'עצירה מודעת ונשימת ויסות',
                goals: 'לימוד הפעלת המערכת הפאראסימפתטית בזמן עוררות ויצירת הרגל של "עצירת 60 שניות" לפני פנייה למזון.',
                tools: 'טכניקת STOP, נשימת ויסות 4-4-6 וקרקוע 5-4-3-2-1.',
                homework: 'תרגול יומי של 3 דקות נשימה 4-4-6 (גם בזמן רגיעה וגם בעליית דחף).',
                links: [
                    { label: 'מרחב מיינדפולנס', page: 'home', tab: null, icon: 'fa-spa' }
                ]
            },
            {
                num: 6,
                title: 'אכילה קשובה ו-7 סוגי הרעב',
                goals: 'אבחנה בין רעב עיניים, אף, פה, קיבה, תאים, מחשבה ולב; האטת קצב האכילה ונוכחות חושית.',
                tools: 'בוחן אכילה קשובה ותרגיל טעימה מודעת בחדר.',
                homework: 'מילוי בוחן אכילה קשובה באתר וארוחה אחת ביום ללא מסכים.',
                links: [
                    { label: 'בוחן אכילה קשובה', page: 'diagnostics', tab: 'mindful', icon: 'fa-leaf' }
                ]
            },
            {
                num: 7,
                title: 'חלון הסיבולת והקשבה לגוף',
                goals: 'היכרות עם חלון הסיבולת (עוררות-יתר מול תת-עוררות) וזיהוי מוקדם של סימנים גופניים ללחץ, עצב או עייפות.',
                tools: 'סריקת גוף (Body Scan) ומיפוי תחושות גוף ביומן.',
                homework: 'תיעוד "תחושות גופניות נלוות" ביומן מצב רוח בזמן אמת.',
                links: [
                    { label: 'יומן מצב רוח', page: 'mood', tab: null, icon: 'fa-heart-pulse' }
                ]
            },
            {
                num: 8,
                title: 'גלישה על הדחף והשהיית תגובה',
                goals: 'הבנה פיזיולוגית שדחף רגשי עולה, מגיע לשיא ויורד מעצמו; תרגול שהייה עם אי-נוחות ללא בריחה לאוכל.',
                tools: 'Urge Surfing, כלל השהייה של 10 דקות ותיבת עזרה ראשונה.',
                homework: 'הפעלת השהיית 10 דקות + תרגול נשימה לפחות 3 פעמים השבוע בעליית דחף.',
                links: [
                    { label: 'מעקב התמדה', page: 'diagnostics', tab: 'adherence', icon: 'fa-wave-square' }
                ]
            }
        ]
    },
    {
        id: '3',
        title: 'שלב ג׳: עבודה קוגניטיבית – מחשבות ואמונות',
        range: 'מפגשים 9–12',
        goal: 'זיהוי ואתגור המחשבות האוטומטיות והאמונות העמוקות שמזינות אכילה רגשית ורגשות אשמה.',
        sessions: [
            {
                num: 9,
                title: 'מודל אפר"ת וזיהוי מחשבות אוטומטיות',
                goals: 'הפרדה בין עובדות ("מצלמת וידאו") לפרשנות וחשיפת המחשבה המקשרת בין רגש לאוכל.',
                tools: 'יומן אפר"ת מודרך ושאילת שאלות סוקרטיות.',
                homework: 'מילוי 3 אירועים בשבוע ביומן אפר"ת באתר.',
                links: [
                    { label: 'יומן אפר"ת', page: 'efrat', tab: null, icon: 'fa-arrows-split-up-and-left' }
                ]
            },
            {
                num: 10,
                title: 'עיוותי חשיבה ובדיקת אמצע דרך',
                goals: 'זיהוי מלכודות חשיבה ("הכל או כלום", "כבר הרסתי אז אמשיך", "מגיע לי פיצוי") ובחינת התקדמות אמצע תהליך.',
                tools: 'רשימת עיוותי חשיבה, איתגור ראיות וסקירת אמצע דרך.',
                homework: 'זיהוי עיוות חשיבה דומיננטי וכתיבת פרשנות אלטרנטיבית ביומן אפר"ת.',
                links: [
                    { label: 'יומן אפר"ת', page: 'efrat', tab: null, icon: 'fa-brain' },
                    { label: 'מדידה והתמדה', page: 'diagnostics', tab: 'adherence', icon: 'fa-compass' }
                ]
            },
            {
                num: 11,
                title: 'המשגה קוגניטיבית ואמונות יסוד (ג׳ודית בק)',
                goals: 'העמקה אל אמונות ביניים ואמונות יסוד הקשורות לערך עצמי, דימוי גוף, שליטה ופגימות.',
                tools: 'שאלוני ג׳ודית בק (DAS / המשגה) וטכניקת החץ היורד.',
                homework: 'עבודה עם דפי ההמשגה והעמדות בטופס ההמשגה הקוגניטיבית ובשאלוני ג׳ודית בק.',
                links: [
                    { label: 'טופס המשגה (CCD)', page: 'conceptualization', tab: null, icon: 'fa-sitemap' },
                    { label: 'שאלוני ג׳ודית בק', page: 'diagnostics', tab: 'beck', icon: 'fa-file-lines' }
                ]
            },
            {
                num: 12,
                title: 'חמלה עצמית וכרטיסיות התמודדות',
                goals: 'החלפת השיח הביקורתי והמעניש (שמזין מעגל אשמה–אכילה) בקול פנימי חומל, מציאותי ומייצב.',
                tools: 'תרגול חמלה עצמית ויצירת כרטיסיות התמודדות (Coping Cards).',
                homework: 'כתיבת 3–5 כרטיסיות התמודדות אישיות באתר וקריאתן בבוקר ובמצבי לחץ.',
                links: [
                    { label: 'כרטיסיות התמודדות (בק)', page: 'diagnostics', tab: 'beck', icon: 'fa-id-card' }
                ]
            }
        ]
    },
    {
        id: '4',
        title: 'שלב ד׳: מיומנויות ויסות רגשי והתנהגותי',
        range: 'מפגשים 13–16',
        goal: 'בניית רפרטואר מגוון של דרכי התמודדות בריאות עם רגשות מאתגרים, צרכים רגשיים וגבולות.',
        sessions: [
            {
                num: 13,
                title: 'ויסות עוררות גבוהה: לחץ, חרדה וכעס',
                goals: 'כלים מעשיים להורדת הצפה רגשית ופיזית במהירות בלי לפנות לאוכל כ"משתיק רגשות".',
                tools: 'הרפיית שרירים הדרגתית (PMR), ויסות פיזיולוגי (TIPP) וכתיבה פורקת.',
                homework: 'בחירת 2 טכניקות הורדת עוררות ותרגולן ברגעי מתח או כעס.',
                links: [
                    { label: 'יומן מצב רוח', page: 'mood', tab: null, icon: 'fa-wind' }
                ]
            },
            {
                num: 14,
                title: 'ויסות עוררות נמוכה: עצב, בדידות ושעמום',
                goals: 'פיענוח הצורך האמיתי שמאחורי הרעב (נחמה, מנוחה, חיבור, גירוי) ובניית "תפריט הזנה רגשי" מגוון.',
                tools: 'מיפוי צרכים רגשיים ותפריט פעילויות מזינות (לא-אוכל).',
                homework: 'יישום 2 בחירות מתוך "תפריט ההזנה הרגשי" במהלך השבוע.',
                links: [
                    { label: 'מעקב התמדה', page: 'diagnostics', tab: 'adherence', icon: 'fa-heart' }
                ]
            },
            {
                num: 15,
                title: 'גבולות, אסרטיביות והפחתת ריצוי',
                goals: 'זיהוי הקשר בין אכילה רגשית לבין קושי להציב גבולות, ריצוי-יתר או צבירת כעס שקט במערכות יחסים.',
                tools: 'תקשורת אסרטיבית (משפטי "אני", DEAR MAN) ומשחק תפקידים.',
                homework: 'הצבת גבול קטן ומכבד אחד השבוע ותיעוד התחושה לאחריו ביומן אפר"ת.',
                links: [
                    { label: 'יומן אפר"ת', page: 'efrat', tab: null, icon: 'fa-comments' }
                ]
            },
            {
                num: 16,
                title: 'ניהול מצבי סיכון וניסויים התנהגותיים',
                goals: 'היערכות מראש למצבים מאתגרים (אכילה לילית, סופי שבוע, אירועים, עומס בעבודה) ועיצוב סביבה תומכת.',
                tools: 'תכנית "אם–אז" (Implementation Intentions) וניסוי התנהגותי.',
                homework: 'ביצוע ניסוי התנהגותי אחד במצב סיכון ידוע ותיעוד המסקנות.',
                links: [
                    { label: 'שאלוני ג׳ודית בק', page: 'diagnostics', tab: 'beck', icon: 'fa-flask' }
                ]
            }
        ]
    },
    {
        id: '5',
        title: 'שלב ה׳: הטמעה, מניעת הישנות ופרידה',
        range: 'מפגשים 17–20',
        goal: 'חיזוק עצמאות המטופל/ת, התמודדות בריאה עם מעידות ושימור ההישגים לטווח ארוך.',
        sessions: [
            {
                num: 17,
                title: 'ניהול מעידות ושבירת מעגל האשמה',
                goals: 'הבחנה בין "מעידה נקודתית" (Lapse) ל"נפילה מלאה" (Relapse) ופיתוח פרוטוקול חזרה רגועה לשגרה.',
                tools: 'ניתוח מעידה כמידע למידתי ופרוטוקול חמלה וחזרה לארוחה הבאה.',
                homework: 'ניסוח "מכתב חירום לעצמי" ליום קשה ושמירתו ככרטיסיית התמודדות.',
                links: [
                    { label: 'כרטיסיות התמודדות', page: 'diagnostics', tab: 'beck', icon: 'fa-shield-heart' }
                ]
            },
            {
                num: 18,
                title: 'מדידה מחדש והערכת התקדמות',
                goals: 'השוואה אובייקטיבית בין תחילת הטיפול להיום: ירידה בתדירות/עוצמת האכילה הרגשית ועלייה בוויסות ובאכילה קשובה.',
                tools: 'מילוי חוזר של EES, אכילה קשובה ושאלוני בק.',
                homework: 'סקירת סיכום ההתקדמות וזיהוי 3 שינויים מרכזיים שנרכשו.',
                links: [
                    { label: 'שאלון EES', page: 'diagnostics', tab: 'ees', icon: 'fa-chart-line' },
                    { label: 'אכילה קשובה', page: 'diagnostics', tab: 'mindful', icon: 'fa-leaf' }
                ]
            },
            {
                num: 19,
                title: 'בניית תוכנית תחזוקה ומניעת הישנות',
                goals: 'גיבוש "ספר הוראות אישי": נורות אזהרה מוקדמות (עייפות, דילוג על ארוחות, בידוד), ארגז כלים מהיר ורשת תמיכה.',
                tools: 'תוכנית מניעת הישנות (Relapse Prevention Plan).',
                homework: 'הכנת סיכום אישי של ארגז הכלים המועדפים לשמירה נגישה.',
                links: [
                    { label: 'מדידה והתמדה', page: 'diagnostics', tab: 'adherence', icon: 'fa-toolbox' }
                ]
            },
            {
                num: 20,
                title: 'סיכום, חגיגת הישגים ופרידה מיטיבה',
                goals: 'עיבוד המסע הטיפולי, ביסוס הזהות החדשה ("מטפלת של עצמי"), קביעת צ׳ק-אין חודשי ואפשרות למפגשי בוסטר.',
                tools: 'טקס סיכום ופרידה ותיאום פגישת מעקב עתידית לפי צורך.',
                homework: 'המשך שימוש חופשי בכלי האתר וביצוע בדיקה עצמית חודשית.',
                links: [
                    { label: 'צור קשר למפגש בוסטר', page: 'contact', tab: null, icon: 'fa-calendar-check' }
                ]
            }
        ]
    }
];

function getRoadmapCompleted() {
    try {
        return JSON.parse(localStorage.getItem('cbt_roadmap_completed') || '[]');
    } catch {
        return [];
    }
}

function getRoadmapNotes() {
    try {
        return JSON.parse(localStorage.getItem('cbt_roadmap_notes') || '{}');
    } catch {
        return {};
    }
}

function filterRoadmapPhase(phaseId) {
    activeRoadmapPhase = phaseId;
    document.querySelectorAll('.roadmap-phase-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-phase') === phaseId);
    });
    renderTherapeuticRoadmap();
}

function toggleRoadmapSession(sessionNum) {
    const completed = new Set(getRoadmapCompleted());
    if (completed.has(sessionNum)) {
        completed.delete(sessionNum);
    } else {
        completed.add(sessionNum);
        showToast(`מפגש ${sessionNum} סומן כהושלם ✓`, 'success');
    }
    localStorage.setItem('cbt_roadmap_completed', JSON.stringify(Array.from(completed)));
    renderTherapeuticRoadmap();
}

function saveRoadmapNote(sessionNum, value) {
    const notes = getRoadmapNotes();
    notes[sessionNum] = value;
    localStorage.setItem('cbt_roadmap_notes', JSON.stringify(notes));
}

function resetRoadmapProgress() {
    if (!confirm('האם לאפס את כל סימוני המפגשים שהושלמו? (ההערות האישיות יישמרו)')) {
        return;
    }
    localStorage.removeItem('cbt_roadmap_completed');
    renderTherapeuticRoadmap();
    showToast('סימוני ההתקדמות במפה אופסו');
}

function openRoadmapTool(pageId, tabId) {
    switchPage(pageId);
    if (tabId) {
        switchQuestTab(tabId);
    }
}

function renderTherapeuticRoadmap() {
    const container = document.getElementById('roadmapContainer');
    if (!container) return;

    const completedList = getRoadmapCompleted();
    const completedSet = new Set(completedList);
    const notes = getRoadmapNotes();

    const totalSessions = 20;
    const doneCount = completedSet.size;
    const pct = Math.round((doneCount / totalSessions) * 100);

    const countEl = document.getElementById('roadmapProgressCount');
    const pctEl = document.getElementById('roadmapProgressPct');
    const barEl = document.getElementById('roadmapProgressBar');

    if (countEl) countEl.textContent = `${doneCount} / ${totalSessions} מפגשים`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;

    const visiblePhases = activeRoadmapPhase === 'all'
        ? THERAPEUTIC_ROADMAP_PHASES
        : THERAPEUTIC_ROADMAP_PHASES.filter(p => p.id === activeRoadmapPhase);

    container.innerHTML = visiblePhases.map(phase => `
        <div class="roadmap-phase-section">
            <div class="roadmap-phase-header">
                <div>
                    <h3>${escapeHtml(phase.title)}</h3>
                    <p>${escapeHtml(phase.goal)}</p>
                </div>
                <span class="phase-range-tag">${escapeHtml(phase.range)}</span>
            </div>
            <div class="sessions-grid">
                ${phase.sessions.map(session => {
                    const isDone = completedSet.has(session.num);
                    const noteVal = notes[session.num] || '';
                    return `
                        <div class="session-card ${isDone ? 'completed' : ''}">
                            <div class="session-card-top">
                                <span class="session-number-badge">
                                    <i class="fa-solid ${isDone ? 'fa-circle-check' : 'fa-bookmark'}"></i>
                                    מפגש ${session.num}
                                </span>
                                <label class="session-complete-toggle">
                                    <input type="checkbox" ${isDone ? 'checked' : ''} onchange="toggleRoadmapSession(${session.num})">
                                    <span>${isDone ? 'הושלם' : 'סמן כהושלם'}</span>
                                </label>
                            </div>
                            <h4>${escapeHtml(session.title)}</h4>
                            <div class="session-detail-row"><strong>מטרות ותוכן:</strong> ${escapeHtml(session.goals)}</div>
                            <div class="session-detail-row"><strong>כלים וטכניקות:</strong> ${escapeHtml(session.tools)}</div>
                            <div class="session-homework-box"><strong><i class="fa-solid fa-house-chimney-user"></i> תרגול בית:</strong> ${escapeHtml(session.homework)}</div>
                            <div class="session-tools-row">
                                ${session.links.map(link => `
                                    <button type="button" class="session-tool-btn" onclick="openRoadmapTool('${link.page}', ${link.tab ? `'${link.tab}'` : 'null'})">
                                        <i class="fa-solid ${link.icon}"></i> ${escapeHtml(link.label)}
                                    </button>
                                `).join('')}
                            </div>
                            <div class="session-note-wrap">
                                <textarea class="session-note-input" placeholder="הערות קליניות / אישיות למפגש ${session.num}..." onblur="saveRoadmapNote(${session.num}, this.value)">${escapeHtml(noteVal)}</textarea>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `).join('');
}

/* ==========================================
   6. JUDITH BECK COGNITIVE CONCEPTUALIZATION (CCD)
   ========================================== */

function switchCCDTab(tabId) {
    document.querySelectorAll('.ccd-panel').forEach(panel => panel.classList.remove('active'));
    const target = document.getElementById(`ccd-tab-${tabId}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('#ccdTabNav .roadmap-phase-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-ccd-tab') === tabId);
    });
}

function fillCCDExample() {
    document.getElementById('ccdClientName').value = 'תמר (דוגמה קלינית)';
    document.getElementById('ccdAge').value = 'בת 36 • מפגש 2';
    document.getElementById('ccdPresenting').value = 'אכילה רגשית בשעות הערב ובתקופות לחץ בעבודה, מלווה ברגשות אשמה וניסיונות חוזרים לדיאטות נוקשות.';
    document.getElementById('ccdPrecipitants').value = 'קידום בעבודה שהגביר עומס וציפיות + תחושת בדידות ועייפות בערבים.';
    document.getElementById('ccdBaseline').value = 'EES: 3.8 | אכילה קשובה: 9/20 | BDI: 16 | BAI: 14';
    document.getElementById('ccdStrengths').value = 'אחריות גבוהה, רגישות ואמפתיה לזולת, מודעות עצמית ומוטיבציה גבוהה לשינוי.';
    document.getElementById('ccdValues').value = 'בריאות, שקט נפשי, חופש מאובססיה סביב אוכל ונוכחות מיטיבה בחיים.';
    document.getElementById('ccdAdaptiveBelief').value = 'אני אנושית ומסוגלת ללמוד לווסת רגשות בדרכים בריאות וחומלות.';
    document.getElementById('ccdHistory').value = 'בילדות נדרשה להיות "הילדה הטובה והעצמאית"; רגשות כעס ועצב לא קיבלו מקום, ואוכל מתוק שימש כפרס, פיצוי והרגעה מהירה.';

    document.querySelectorAll('input[name="ccdCoreCluster"]').forEach(cb => {
        cb.checked = cb.value.includes('Helpless') || cb.value.includes('Worthless');
    });

    document.getElementById('ccdCoreBeliefs').value = 'איני מסוגלת לשאת עומס ורגשות קשים לבד ("אין לי שליטה"); אני לא טובה מספיק אם אני טועה או נחה.';
    document.getElementById('ccdAttitudes').value = 'זה בלתי נסבל להרגיש מתח, ריקנות או אכזבה.';
    document.getElementById('ccdRules').value = 'אסור לי לאכזב אחרים; אם כבר חרגתי מהתפריט – היום הרוס.';
    document.getElementById('ccdAssumpPos').value = 'אם אוכל משהו מתוק ומנחם – ארגע מיד ואוכל להמשיך לתפקד.';
    document.getElementById('ccdAssumpNeg').value = 'אם לא ארגיע את הלחץ מיד – אתפרק ואאבד שליטה.';
    document.getElementById('ccdCopingUnhelpful').value = 'אכילה רגשית בערב, ריצוי-יתר בעבודה, דיאטות "הכל או כלום" למחרת, ביקורת עצמית חריפה.';
    document.getElementById('ccdCopingHelpful').value = 'נשימת 4-4-6, גלישה על הדחף (Urge Surfing), אכילה סדירה וקשובה, כרטיסיות התמודדות, הצבת גבולות.';

    document.getElementById('ccdSit1').value = 'המנהל העיר על טעות קטנה בדוח.';
    document.getElementById('ccdAT1').value = 'אני כישלון, הוא רואה שאני לא מספיק טובה.';
    document.getElementById('ccdMeaning1').value = 'אני פגומה / לא טובה מספיק.';
    document.getElementById('ccdEmo1').value = 'חרדה (80%), בושה (75%)';
    document.getElementById('ccdBeh1').value = 'כיווץ בחזה ובכתפיים; פנייה למטבחון לאכול חטיפים במהירות.';

    document.getElementById('ccdSit2').value = '21:30 בבית, שקט ועייפות אחרי יום ארוך.';
    document.getElementById('ccdAT2').value = 'עבדתי כל כך קשה, מגיע לי פיצוי; רק אוכל ימלא את הריקנות.';
    document.getElementById('ccdMeaning2').value = 'אני לבד ואיני יכולה להרגיע את עצמי בלי אוכל.';
    document.getElementById('ccdEmo2').value = 'עייפות רגשית (80%), בדידות (70%)';
    document.getElementById('ccdBeh2').value = 'ישיבה מול מסך ואכילה אוטומטית עד אי-נוחות.';

    document.getElementById('ccdSit3').value = 'אכלה 2 עוגיות במשרד אחרי דיאטה קפדנית.';
    document.getElementById('ccdAT3').value = 'כבר הרסתי הכל היום, אין לי שום כוח רצון.';
    document.getElementById('ccdMeaning3').value = 'אני חסרת שליטה וכישלון.';
    document.getElementById('ccdEmo3').value = 'אשמה (85%), ייאוש (70%)';
    document.getElementById('ccdBeh3').value = 'ויתור מוחלט והחלטה על "דיאטה קיצונית ממחר".';

    document.getElementById('ccdCycle').value = 'אכילה רגשית מרגיעה ל-10 דקות אך מייצרת אשמה, דיאטה קיצונית למחרת וחיזוק אמונת היסוד "אין לי שליטה".';
    document.getElementById('ccdGoals').value = '1. הפחתת אירועי אכילה לילית מ-5 ל-1 בשבוע. 2. תרגול נשימה 4-4-6 ויומן אפר"ת ברגעי דחף. 3. ייצוב אכילה סדירה.';
    document.getElementById('ccdPlan').value = 'ייצוב אכילה (CBT-E), מיינדפולנס וגלישה על הדחף, איתגור אמונות "הכל או כלום", כרטיסיות התמודדות וחמלה עצמית.';

    showToast('הדוגמה הקלינית נטענה לטופס — ניתן לערוך ולשמור', 'success');
}

function clearCCDForm() {
    const form = document.getElementById('beckCCDForm');
    if (form) form.reset();
    showToast('הטופס נוקה');
}

function saveBeckCCD(event) {
    event.preventDefault();

    const clusters = Array.from(document.querySelectorAll('input[name="ccdCoreCluster"]:checked')).map(cb => cb.value);

    const ccd = {
        clientName: document.getElementById('ccdClientName').value.trim(),
        age: document.getElementById('ccdAge').value.trim(),
        presenting: document.getElementById('ccdPresenting').value.trim(),
        precipitants: document.getElementById('ccdPrecipitants').value.trim(),
        baseline: document.getElementById('ccdBaseline').value.trim(),
        strengths: document.getElementById('ccdStrengths').value.trim(),
        values: document.getElementById('ccdValues').value.trim(),
        adaptiveBelief: document.getElementById('ccdAdaptiveBelief').value.trim(),
        history: document.getElementById('ccdHistory').value.trim(),
        clusters,
        coreBeliefs: document.getElementById('ccdCoreBeliefs').value.trim(),
        attitudes: document.getElementById('ccdAttitudes').value.trim(),
        rules: document.getElementById('ccdRules').value.trim(),
        assumpPos: document.getElementById('ccdAssumpPos').value.trim(),
        assumpNeg: document.getElementById('ccdAssumpNeg').value.trim(),
        copingUnhelpful: document.getElementById('ccdCopingUnhelpful').value.trim(),
        copingHelpful: document.getElementById('ccdCopingHelpful').value.trim(),
        situations: [
            {
                sit: document.getElementById('ccdSit1').value.trim(),
                at: document.getElementById('ccdAT1').value.trim(),
                meaning: document.getElementById('ccdMeaning1').value.trim(),
                emo: document.getElementById('ccdEmo1').value.trim(),
                beh: document.getElementById('ccdBeh1').value.trim()
            },
            {
                sit: document.getElementById('ccdSit2').value.trim(),
                at: document.getElementById('ccdAT2').value.trim(),
                meaning: document.getElementById('ccdMeaning2').value.trim(),
                emo: document.getElementById('ccdEmo2').value.trim(),
                beh: document.getElementById('ccdBeh2').value.trim()
            },
            {
                sit: document.getElementById('ccdSit3').value.trim(),
                at: document.getElementById('ccdAT3').value.trim(),
                meaning: document.getElementById('ccdMeaning3').value.trim(),
                emo: document.getElementById('ccdEmo3').value.trim(),
                beh: document.getElementById('ccdBeh3').value.trim()
            }
        ],
        cycle: document.getElementById('ccdCycle').value.trim(),
        goals: document.getElementById('ccdGoals').value.trim(),
        plan: document.getElementById('ccdPlan').value.trim(),
        date: new Date().toLocaleDateString('he-IL')
    };

    const list = JSON.parse(localStorage.getItem('cbt_beck_ccds') || '[]');
    list.unshift(ccd);
    localStorage.setItem('cbt_beck_ccds', JSON.stringify(list));

    displayBeckCCDs();
    showToast('ההמשגה הקוגניטיבית (CCD) נשמרה בהצלחה!', 'success');

    const archive = document.getElementById('beckCCDArchive');
    if (archive) {
        archive.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function displayBeckCCDs() {
    const container = document.getElementById('beckCCDArchive');
    if (!container) return;

    const list = JSON.parse(localStorage.getItem('cbt_beck_ccds') || '[]');
    if (list.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <h3 style="color: var(--primary-dark); font-family: 'Rubik'; margin-bottom: 0.4rem;">המשגות קוגניטיביות שמורות (CCD)</h3>
        ${list.map((c, index) => `
            <div class="ccd-saved-card">
                <div class="ccd-saved-header">
                    <div>
                        <h4><i class="fa-solid fa-sitemap" style="color: var(--primary-color); margin-left: 0.4rem;"></i>${escapeHtml(c.clientName)} ${c.age ? `— ${escapeHtml(c.age)}` : ''}</h4>
                        <span class="record-date">עודכן בתאריך: ${escapeHtml(c.date)}</span>
                    </div>
                    <div class="ccd-toolbar-actions">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="printBeckCCD(${index})"><i class="fa-solid fa-print"></i> הדפס / PDF</button>
                        <button type="button" class="btn-delete" onclick="deleteBeckCCD(${index})"><i class="fa-solid fa-trash-can"></i> מחק</button>
                    </div>
                </div>

                <div class="ccd-saved-grid">
                    <div class="ccd-saved-box">
                        <strong>תלונה עיקרית וגורמים מזרזים</strong>
                        <p>${escapeHtml(c.presenting)}${c.precipitants ? ` | <em>מזרזים:</em> ${escapeHtml(c.precipitants)}` : ''}</p>
                        ${c.baseline ? `<p style="margin-top:0.35rem; color: var(--primary-dark);"><strong>מדדי קו בסיס:</strong> ${escapeHtml(c.baseline)}</p>` : ''}
                    </div>
                    <div class="ccd-saved-box">
                        <strong>חוזקות, ערכים ואמונה אדפטיבית (מהדורה 3)</strong>
                        <p>${escapeHtml(c.strengths || '—')}</p>
                        ${c.adaptiveBelief ? `<p style="margin-top:0.35rem; color: var(--primary-dark);"><strong>אמונה לחיזוק:</strong> ${escapeHtml(c.adaptiveBelief)}</p>` : ''}
                    </div>
                    <div class="ccd-saved-box">
                        <strong>היסטוריה התפתחותית ואמונות יסוד</strong>
                        ${c.clusters && c.clusters.length ? `<div style="margin-bottom:0.35rem;">${c.clusters.map(cl => `<span class="history-badge beck" style="margin-left:0.3rem;">${escapeHtml(cl)}</span>`).join('')}</div>` : ''}
                        <p><strong>אמונות יסוד:</strong> ${escapeHtml(c.coreBeliefs)}</p>
                        ${c.history ? `<p style="margin-top:0.35rem; color: var(--text-muted);">${escapeHtml(c.history)}</p>` : ''}
                    </div>
                    <div class="ccd-saved-box">
                        <strong>אמונות ביניים ואסטרטגיות התמודדות</strong>
                        ${c.attitudes ? `<p><strong>עמדות:</strong> ${escapeHtml(c.attitudes)}</p>` : ''}
                        ${c.rules ? `<p><strong>כללים:</strong> ${escapeHtml(c.rules)}</p>` : ''}
                        ${c.assumpPos || c.assumpNeg ? `<p><strong>הנחות:</strong> ${escapeHtml(c.assumpPos)} ${c.assumpNeg ? `/ ${escapeHtml(c.assumpNeg)}` : ''}</p>` : ''}
                        ${c.copingUnhelpful ? `<p style="margin-top:0.35rem;"><strong>מפצות:</strong> ${escapeHtml(c.copingUnhelpful)}</p>` : ''}
                        ${c.copingHelpful ? `<p><strong>אדפטיביות:</strong> ${escapeHtml(c.copingHelpful)}</p>` : ''}
                    </div>
                </div>

                ${c.situations && c.situations.some(s => s.sit || s.at) ? `
                    <div class="ccd-example-table-wrap" style="margin-bottom: 1.2rem;">
                        <table class="ccd-example-table">
                            <thead>
                                <tr>
                                    <th>רכיב</th>
                                    <th>מצב 1</th>
                                    <th>מצב 2</th>
                                    <th>מצב 3</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td><strong>מצב</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.sit || '—')}</td>`).join('')}</tr>
                                <tr><td><strong>מחשבה אוטומטית</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.at || '—')}</td>`).join('')}</tr>
                                <tr><td><strong>משמעות המחשבה</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.meaning || '—')}</td>`).join('')}</tr>
                                <tr><td><strong>רגש (%)</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.emo || '—')}</td>`).join('')}</tr>
                                <tr><td><strong>התנהגות וגוף</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.beh || '—')}</td>`).join('')}</tr>
                            </tbody>
                        </table>
                    </div>
                ` : ''}

                ${c.cycle || c.goals || c.plan ? `
                    <div class="ccd-saved-box" style="background: rgba(110, 130, 110, 0.07);">
                        <strong>מעגל שימור ותוכנית טיפול</strong>
                        ${c.cycle ? `<p><strong>מעגל שימור:</strong> ${escapeHtml(c.cycle)}</p>` : ''}
                        ${c.goals ? `<p><strong>יעדי SMART:</strong> ${escapeHtml(c.goals)}</p>` : ''}
                        ${c.plan ? `<p><strong>התערבויות וחסמים:</strong> ${escapeHtml(c.plan)}</p>` : ''}
                    </div>
                ` : ''}
            </div>
        `).join('')}
    `;
}

function deleteBeckCCD(index) {
    const list = JSON.parse(localStorage.getItem('cbt_beck_ccds') || '[]');
    list.splice(index, 1);
    localStorage.setItem('cbt_beck_ccds', JSON.stringify(list));
    displayBeckCCDs();
    showToast('ההמשגה הקוגניטיבית נמחקה', 'error');
}

function printBeckCCD(index) {
    const list = JSON.parse(localStorage.getItem('cbt_beck_ccds') || '[]');
    const c = list[index];
    if (!c) return;

    const w = window.open('', '_blank', 'width=960,height=800');
    if (!w) {
        showToast('אנא אפשרו חלונות קופצים בדפדפן להדפסה', 'error');
        return;
    }

    w.document.write(`
        <!DOCTYPE html>
        <html lang="he" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>המשגה קוגניטיבית (ג׳ודית בק) - ${escapeHtml(c.clientName)}</title>
            <style>
                body { font-family: Arial, sans-serif; direction: rtl; color: #222; padding: 28px; line-height: 1.55; }
                h1 { color: #4A584A; border-bottom: 2px solid #6E826E; padding-bottom: 10px; font-size: 22px; }
                h2 { color: #4A584A; font-size: 16px; margin-top: 18px; background: #f3f7f2; padding: 6px 10px; border-right: 4px solid #6E826E; }
                .box { border: 1px solid #d5ddd5; border-radius: 8px; padding: 10px 14px; margin-top: 8px; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
                th, td { border: 1px solid #ccc; padding: 8px; text-align: right; vertical-align: top; }
                th { background: #eef3ee; }
            </style>
        </head>
        <body>
            <h1>דיאגרמת המשגה קוגניטיבית (CCD) — פרוטוקול ד"ר ג'ודית ס. בק</h1>
            <p><strong>מטופל/ת:</strong> ${escapeHtml(c.clientName)} ${c.age ? `| ${escapeHtml(c.age)}` : ''} | <strong>תאריך:</strong> ${escapeHtml(c.date)}</p>
            <h2>1. רקע קליני וחוזקות</h2>
            <div class="box">
                <p><strong>תלונה עיקרית:</strong> ${escapeHtml(c.presenting)}</p>
                <p><strong>גורמים מזרזים:</strong> ${escapeHtml(c.precipitants || '—')}</p>
                <p><strong>מדדי קו בסיס:</strong> ${escapeHtml(c.baseline || '—')}</p>
                <p><strong>חוזקות וערכים:</strong> ${escapeHtml(c.strengths || '—')} | ${escapeHtml(c.values || '—')}</p>
                <p><strong>אמונת יסוד אדפטיבית לחיזוק:</strong> ${escapeHtml(c.adaptiveBelief || '—')}</p>
            </div>
            <h2>2. המשגה אורכית (אמונות ואסטרטגיות)</h2>
            <div class="box">
                <p><strong>היסטוריה רלוונטית:</strong> ${escapeHtml(c.history || '—')}</p>
                <p><strong>אשכולות ואמונות יסוד:</strong> ${(c.clusters || []).map(escapeHtml).join(', ')} — ${escapeHtml(c.coreBeliefs)}</p>
                <p><strong>אמונות ביניים:</strong> עמדות: ${escapeHtml(c.attitudes || '—')} | כללים: ${escapeHtml(c.rules || '—')} | הנחות: ${escapeHtml(c.assumpPos || '—')} / ${escapeHtml(c.assumpNeg || '—')}</p>
                <p><strong>אסטרטגיות מפצות:</strong> ${escapeHtml(c.copingUnhelpful || '—')}</p>
                <p><strong>אסטרטגיות אדפטיביות:</strong> ${escapeHtml(c.copingHelpful || '—')}</p>
            </div>
            <h2>3. דיאגרמת 3 מצבים אופייניים</h2>
            <table>
                <thead><tr><th>רכיב</th><th>מצב 1</th><th>מצב 2</th><th>מצב 3</th></tr></thead>
                <tbody>
                    <tr><td><strong>מצב</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.sit || '—')}</td>`).join('')}</tr>
                    <tr><td><strong>מחשבה אוטומטית</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.at || '—')}</td>`).join('')}</tr>
                    <tr><td><strong>משמעות המחשבה</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.meaning || '—')}</td>`).join('')}</tr>
                    <tr><td><strong>רגש (%)</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.emo || '—')}</td>`).join('')}</tr>
                    <tr><td><strong>התנהגות וגוף</strong></td>${c.situations.map(s => `<td>${escapeHtml(s.beh || '—')}</td>`).join('')}</tr>
                </tbody>
            </table>
            <h2>4. מעגל שימור ותוכנית טיפול</h2>
            <div class="box">
                <p><strong>מעגל שימור:</strong> ${escapeHtml(c.cycle || '—')}</p>
                <p><strong>יעדי SMART:</strong> ${escapeHtml(c.goals || '—')}</p>
                <p><strong>מוקדי התערבות וחסמים:</strong> ${escapeHtml(c.plan || '—')}</p>
            </div>
            <script>window.onload = () => { window.print(); };<\/script>
        </body>
        </html>
    `);
    w.document.close();
}
