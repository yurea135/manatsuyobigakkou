// 真夏予備学校 メインアプリケーションロジック
let state = {
  newsFilter: 'all',
  courseTab: 'all',
  bookmarks: [],
  selectedCampus: 'shimokita',
  selectedAnalyticsFaculty: 'beast',
  selectedExamId: 'eng-2026',
  selectedExamTab: 'question',
  revealedSteps: 1,
  quizAnswers: {},
  simTrack: 'science',
  activeScene: 0
};

try {
  const saved = localStorage.getItem('manatsu_bookmarks');
  if (saved) state.bookmarks = JSON.parse(saved);
} catch (e) {}

function saveBookmarks() {
  try {
    localStorage.setItem('manatsu_bookmarks', JSON.stringify(state.bookmarks));
  } catch (e) {}
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2800);
}

function openModal(html) {
  const backdrop = document.getElementById('modal-backdrop');
  const card = document.getElementById('modal-card');
  document.getElementById('modal-body').innerHTML = html;
  backdrop.classList.remove('hidden');
  card.classList.remove('modal-animate');
  void card.offsetWidth;
  card.classList.add('modal-animate');
  lucide.createIcons();
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

// --- Apple-style Scroll-driven Storytelling & Progress Bar ---
function updateScrollExperience() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pageProgress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

  const topBar = document.getElementById('scroll-progress-bar');
  if (topBar) {
    topBar.style.width = `${(pageProgress * 100).toFixed(1)}%`;
  }

  // Scrollytelling Section
  const wrapper = document.getElementById('scrolly-showcase');
  if (!wrapper) return;

  const rect = wrapper.getBoundingClientRect();
  const totalScrollable = wrapper.offsetHeight - window.innerHeight;
  let progress = 0;
  if (totalScrollable > 0) {
    progress = Math.min(1, Math.max(0, -rect.top / totalScrollable));
  }

  // 4 scenes: [0..0.25), [0.25..0.50), [0.50..0.75), [0.75..1.0]
  const sceneIdx = Math.min(3, Math.floor(progress * 4));
  state.activeScene = sceneIdx;

  const scenes = document.querySelectorAll('.scrolly-scene');
  scenes.forEach((sc, idx) => {
    const localProgress = (progress * 4) - idx; // 0..1 when active
    if (idx === sceneIdx) {
      sc.classList.add('is-active');
      const scale = 0.96 + Math.sin(Math.min(1, Math.max(0, localProgress)) * Math.PI) * 0.04;
      sc.style.transform = `translateY(0px) scale(${scale.toFixed(3)})`;
    } else {
      sc.classList.remove('is-active');
      const dir = idx < sceneIdx ? -32 : 32;
      sc.style.transform = `translateY(${dir}px) scale(0.95)`;
    }
  });

  // Kinetic glow color & position per scene
  const glow = document.getElementById('scrolly-glow');
  if (glow) {
    const colors = [
      'radial-gradient(circle, rgba(226,186,75,0.65), transparent 70%)',
      'radial-gradient(circle, rgba(158,27,50,0.7), transparent 70%)',
      'radial-gradient(circle, rgba(33,72,138,0.8), transparent 70%)',
      'radial-gradient(circle, rgba(16,185,129,0.55), transparent 70%)'
    ];
    glow.style.background = colors[sceneIdx];
    glow.style.transform = `translate(${(progress - 0.5) * 140}px, ${Math.sin(progress * Math.PI * 2) * 40}px)`;
  }

  // Update 3D perspective card in Scene 2
  const card3d = document.getElementById('scene2-3d-card');
  if (card3d) {
    const p2 = Math.min(1, Math.max(0, (progress - 0.2) / 0.35));
    const rotY = (0.5 - p2) * 18;
    const rotX = (p2 - 0.5) * 10;
    card3d.style.transform = `perspective(900px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
  }

  // Update scene dots & bar
  document.querySelectorAll('.scrolly-dot').forEach((dot, idx) => {
    if (idx === sceneIdx) {
      dot.classList.add('bg-gold-400', 'scale-125');
      dot.classList.remove('bg-white/30');
    } else {
      dot.classList.remove('bg-gold-400', 'scale-125');
      dot.classList.add('bg-white/30');
    }
  });

  const stageBar = document.getElementById('scrolly-stage-progress');
  if (stageBar) {
    stageBar.style.width = `${(progress * 100).toFixed(1)}%`;
  }
}

function jumpToScene(idx) {
  const wrapper = document.getElementById('scrolly-showcase');
  if (!wrapper) return;
  const totalScrollable = wrapper.offsetHeight - window.innerHeight;
  const targetY = wrapper.offsetTop + (totalScrollable * (idx + 0.12) / 4);
  window.scrollTo({ top: targetY, behavior: 'smooth' });
}

// --- Count-Up Animation for Hero KPIs ---
function animateCounters() {
  document.querySelectorAll('[data-count-to]').forEach(el => {
    const target = parseFloat(el.dataset.countTo);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const duration = 1100;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = target * eased;
      el.textContent = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// --- IntersectionObserver for Scroll Reveal ---
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// --- News ---
function renderNews() {
  const list = document.getElementById('news-list');
  const items = state.newsFilter === 'all'
    ? NEWS_DATA
    : NEWS_DATA.filter(n => n.cat === state.newsFilter);

  list.innerHTML = items.map((item, idx) => `
    <button type="button" data-news-id="${item.id}" style="animation-delay:${idx * 60}ms" class="stagger-item news-row w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <div class="flex items-center gap-3 shrink-0">
        <span class="text-xs font-mono text-slate-500">${item.date}</span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${item.cat === '入試情報' ? 'bg-crimson-600/10 text-crimson-600' : item.cat === '模試' ? 'bg-amber-100 text-amber-800' : 'bg-navy-900/10 text-navy-900'}">${item.cat}</span>
      </div>
      <div class="text-sm font-bold text-slate-800 flex-1">${item.title}</div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 hidden sm:block shrink-0"></i>
    </button>
  `).join('');

  lucide.createIcons();
  list.querySelectorAll('.news-row').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = NEWS_DATA.find(x => x.id === btn.dataset.newsId);
      if (!n) return;
      openModal(`
        <div class="space-y-4">
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono text-slate-500">${n.date}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-navy-900 text-gold-400">${n.cat}</span>
          </div>
          <h3 class="text-lg font-black text-navy-900 leading-snug">${n.title}</h3>
          <p class="text-sm text-slate-600 leading-relaxed">${n.body}</p>
          <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <a href="#past-exams" id="news-modal-exam-link" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">過去問解説を見る</a>
            <button type="button" id="news-modal-inquiry-btn" class="px-4 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold">関連資料を請求する</button>
          </div>
        </div>
      `);
      document.getElementById('news-modal-exam-link').addEventListener('click', closeModal);
      document.getElementById('news-modal-inquiry-btn').addEventListener('click', () => openInquiryModal());
    });
  });
}

// --- Past Exam Archive & Explanations ---
function renderPastExams() {
  const exam = PAST_EXAMS_DATA.find(e => e.id === state.selectedExamId) || PAST_EXAMS_DATA[0];

  const selectorContainer = document.getElementById('exam-subject-list');
  selectorContainer.innerHTML = PAST_EXAMS_DATA.map(e => {
    const active = e.id === exam.id;
    return `
      <button type="button" data-exam-id="${e.id}" class="exam-select-btn w-full text-left p-4 rounded-2xl border transition-all ${active ? 'bg-navy-900 text-white border-navy-900 shadow-md' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold ${active ? 'text-gold-400' : 'text-crimson-600'}">${e.year}</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}">${e.difficulty}</span>
        </div>
        <div class="text-sm font-black mt-1">${e.subject}</div>
        <div class="text-[11px] mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}">${e.timeAndScore}</div>
      </button>
    `;
  }).join('');

  selectorContainer.querySelectorAll('.exam-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedExamId = btn.dataset.examId;
      state.selectedExamTab = 'question';
      state.revealedSteps = 1;
      renderPastExams();
    });
  });

  const viewer = document.getElementById('exam-viewer-panel');
  const tabs = [
    { id: 'question', label: '問題抜粋・講評' },
    { id: 'answer', label: '模範解答・配点' },
    { id: 'explanation', label: '真夏独自・徹底解説' },
    { id: 'quiz', label: '実践チャレンジ' }
  ];

  let tabContent = '';
  if (state.selectedExamTab === 'question') {
    tabContent = `
      <div class="space-y-4 step-reveal">
        <p class="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">${exam.summary}</p>
        <div>
          <div class="text-xs font-bold text-navy-900 mb-2">出題内容（抜粋・真夏予備学校再構成）</div>
          <pre class="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-800 bg-navy-950/5 p-4 rounded-xl border border-slate-200 leading-relaxed">${exam.questionExcerpt}</pre>
        </div>
      </div>
    `;
  } else if (state.selectedExamTab === 'answer') {
    tabContent = `
      <div class="space-y-3 step-reveal">
        <div class="text-xs font-bold text-slate-500 mb-1">東京淫夢大学 模範解答・配点基準</div>
        ${exam.modelAnswers.map(m => `
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span class="text-xs font-black text-navy-900">${m.q}</span>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-gold-400/20 text-gold-600">${m.pts}</span>
            </div>
            <div class="text-sm font-semibold text-slate-800 leading-relaxed">${m.ans}</div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (state.selectedExamTab === 'explanation') {
    const totalSteps = exam.explanationSteps.length;
    const shown = exam.explanationSteps.slice(0, state.revealedSteps);
    tabContent = `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-500">ステップ解説（${state.revealedSteps} / ${totalSteps} 表示中）</span>
          <div class="flex gap-2">
            ${state.revealedSteps < totalSteps ? `<button type="button" id="next-step-btn" class="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 transition-colors">次のステップを表示</button>` : ''}
            ${state.revealedSteps < totalSteps ? `<button type="button" id="all-step-btn" class="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors">すべて表示</button>` : ''}
          </div>
        </div>
        <div class="space-y-3">
          ${shown.map(st => `
            <div class="step-reveal p-4 rounded-xl border-l-4 border-crimson-600 bg-slate-50 shadow-sm">
              <div class="text-sm font-black text-navy-900">${st.title}</div>
              <p class="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed">${st.detail}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (state.selectedExamTab === 'quiz') {
    const userChoice = state.quizAnswers[exam.id];
    const isCorrect = userChoice === exam.quiz.correct;
    tabContent = `
      <div class="space-y-4 step-reveal">
        <div class="p-4 rounded-xl bg-navy-900 text-white text-sm font-bold leading-relaxed">${exam.quiz.prompt}</div>
        <div class="grid sm:grid-cols-2 gap-3">
          ${exam.quiz.options.map(opt => {
            let cls = 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50';
            if (userChoice) {
              if (opt.id === exam.quiz.correct) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
              else if (opt.id === userChoice) cls = 'bg-rose-50 border-rose-500 text-rose-900';
            }
            return `
              <button type="button" data-quiz-opt="${opt.id}" class="quiz-opt-btn p-3.5 rounded-xl border-2 text-left text-xs sm:text-sm font-semibold transition-all ${cls}">
                ${opt.text}
              </button>
            `;
          }).join('')}
        </div>
        ${userChoice ? `
          <div class="step-reveal p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-amber-50 border-amber-300 text-amber-900'} text-xs sm:text-sm leading-relaxed">
            <div class="font-black mb-1">${isCorrect ? '◎ 正解！' : '△ 惜しい！'}</div>
            <div>${exam.quiz.feedback}</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  viewer.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
      <div>
        <div class="text-xs font-bold text-crimson-600">${exam.year}｜${exam.timeAndScore}</div>
        <h3 class="text-xl font-black text-navy-900 mt-0.5">${exam.subject}</h3>
      </div>
      <div class="flex flex-wrap gap-2">
        <a href="${exam.officialPdfUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy-900 transition-colors">
          公式問題PDF <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>
        <a href="${exam.officialAnsUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy-900 transition-colors">
          公式模範解答 <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>
      </div>
    </div>

    <div class="flex flex-wrap gap-2 mb-5">
      ${tabs.map(t => `
        <button type="button" data-exam-tab="${t.id}" class="exam-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${state.selectedExamTab === t.id ? 'bg-crimson-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
          ${t.label}
        </button>
      `).join('')}
    </div>

    <div>${tabContent}</div>
  `;

  lucide.createIcons();

  viewer.querySelectorAll('.exam-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedExamTab = btn.dataset.examTab;
      renderPastExams();
    });
  });

  const nextBtn = document.getElementById('next-step-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.revealedSteps = Math.min(state.revealedSteps + 1, exam.explanationSteps.length);
      renderPastExams();
    });
  }
  const allBtn = document.getElementById('all-step-btn');
  if (allBtn) {
    allBtn.addEventListener('click', () => {
      state.revealedSteps = exam.explanationSteps.length;
      renderPastExams();
    });
  }

  viewer.querySelectorAll('.quiz-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.quizAnswers[exam.id] = btn.dataset.quizOpt;
      renderPastExams();
    });
  });
}

// --- Courses ---
function updateBookmarkBadge() {
  document.getElementById('bookmark-count').textContent = String(state.bookmarks.length);
}

function renderCourses() {
  const grid = document.getElementById('courses-grid');
  const items = state.courseTab === 'all'
    ? COURSES_DATA
    : COURSES_DATA.filter(c => c.cat === state.courseTab);

  grid.innerHTML = items.map((c, idx) => {
    const saved = state.bookmarks.includes(c.id);
    return `
      <article style="animation-delay:${idx * 60}ms" class="stagger-item bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col">
        <div class="flex items-center justify-between gap-2 mb-3">
          <span class="px-2.5 py-1 rounded-lg bg-navy-900/10 text-navy-900 text-[11px] font-bold">${c.cat}｜${c.badge}</span>
          <button type="button" data-bookmark-id="${c.id}" class="bookmark-toggle p-1.5 rounded-lg border ${saved ? 'border-gold-500 bg-gold-400/15 text-gold-600' : 'border-slate-200 text-slate-400 hover:text-slate-600'}" title="検討リストに保存">
            <i data-lucide="bookmark" class="w-4 h-4 ${saved ? 'fill-current' : ''}"></i>
          </button>
        </div>
        <h3 class="text-lg font-black text-navy-900 leading-snug">${c.title}</h3>
        <div class="text-xs font-semibold text-crimson-600 mt-1">${c.target}</div>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mt-3 flex-1">${c.desc}</p>
        <div class="mt-4 pt-3 border-t border-slate-100 space-y-2">
          <div class="text-xs font-bold text-slate-700">受講料目安：${c.fee}</div>
          <div class="flex gap-2">
            <button type="button" data-detail-id="${c.id}" class="course-detail-btn flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
              詳細を見る
            </button>
            <button type="button" data-apply-course="${c.title}" class="course-apply-btn flex-1 px-3 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-xs font-bold text-white transition-colors">
              申込・相談
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  lucide.createIcons();

  grid.querySelectorAll('.bookmark-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.bookmarkId;
      if (state.bookmarks.includes(id)) {
        state.bookmarks = state.bookmarks.filter(x => x !== id);
        showToast('検討リストから外しました');
      } else {
        state.bookmarks.push(id);
        showToast('検討リストに追加しました');
      }
      saveBookmarks();
      updateBookmarkBadge();
      renderCourses();
    });
  });

  grid.querySelectorAll('.course-detail-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = COURSES_DATA.find(x => x.id === btn.dataset.detailId);
      if (!c) return;
      openModal(`
        <div class="space-y-4">
          <span class="inline-block px-2.5 py-1 rounded-lg bg-navy-900 text-gold-400 text-xs font-bold">${c.cat}｜${c.badge}</span>
          <h3 class="text-xl font-black text-navy-900">${c.title}</h3>
          <div class="text-xs font-bold text-crimson-600">${c.target} ／ ${c.fee}</div>
          <p class="text-sm text-slate-600 leading-relaxed">${c.desc}</p>
          <div class="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div class="text-xs font-bold text-navy-900 mb-2">講座の特長</div>
            <ul class="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
              ${c.points.map(p => `<li>${p}</li>`).join('')}
            </ul>
          </div>
          <button type="button" id="modal-course-apply" class="w-full py-3 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-sm font-bold">
            この講座の資料請求・体験申込へ
          </button>
        </div>
      `);
      document.getElementById('modal-course-apply').addEventListener('click', () => {
        openInquiryModal(c.title);
      });
    });
  });

  grid.querySelectorAll('.course-apply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openInquiryModal(btn.dataset.applyCourse);
    });
  });
}

// --- Inquiry Modal ---
function openInquiryModal(preselectedCourse = '') {
  const options = COURSES_DATA.map(c =>
    `<option value="${c.title}" ${preselectedCourse === c.title ? 'selected' : ''}>${c.title}</option>`
  ).join('');
  openModal(`
    <div class="space-y-4">
      <div>
        <span class="text-xs font-bold text-crimson-600 uppercase">Contact &amp; Application</span>
        <h3 class="text-xl font-black text-navy-900 mt-0.5">資料請求・無料体験授業 申込</h3>
      </div>
      <form id="inquiry-form" class="space-y-3.5">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">お名前 <span class="text-crimson-600">*</span></label>
          <input id="inq-name" type="text" required placeholder="例：田所 太郎" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">現在の学年</label>
            <select id="inq-grade" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option>高卒生（浪人）</option>
              <option>高校3年生</option>
              <option>高校2年生</option>
              <option>高校1年生</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">希望校舎</label>
            <select id="inq-campus" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option>下北沢本校</option>
              <option>泉南イオンサテライト校</option>
              <option>岡山・県北校</option>
              <option>ソウル特別校</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">ご検討中のコース</label>
          <select id="inq-course" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="総合パンフレット（全コース）">総合パンフレット（全コース）</option>
            ${options}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">メールアドレス <span class="text-crimson-600">*</span></label>
          <input id="inq-email" type="email" required placeholder="example@manatsu-yobiko.jp" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900" />
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-sm font-bold shadow-sm transition-colors">
          送信する（受付完了画面へ）
        </button>
      </form>
    </div>
  `);

  document.getElementById('inquiry-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('inq-name').value.trim();
    const campus = document.getElementById('inq-campus').value;
    const course = document.getElementById('inq-course').value;
    openModal(`
      <div class="text-center py-4 space-y-3">
        <div class="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <i data-lucide="check-circle-2" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-navy-900">お申し込みを受け付けました</h3>
        <p class="text-sm text-slate-600 leading-relaxed">
          <strong>${name}</strong> 様、お問い合わせありがとうございます。<br />
          ご希望の「<strong>${course}</strong>」（${campus}）の資料および体験授業のご案内を準備いたします。
        </p>
        <button type="button" id="done-close-btn" class="mt-2 px-6 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-bold">閉じる</button>
      </div>
    `);
    document.getElementById('done-close-btn').addEventListener('click', closeModal);
    showToast('資料請求を受け付けました');
  });
}

// --- Charts ---
let passTrendChart = null;
let subjectBalanceChart = null;

function initCharts() {
  const ctx1 = document.getElementById('passTrendChart').getContext('2d');
  passTrendChart = new Chart(ctx1, {
    type: 'bar',
    data: {
      labels: ['2024年度', '2025年度', '2026年度'],
      datasets: [
        {
          label: '野獣医学部',
          data: [380, 445, 514],
          backgroundColor: '#0f2347',
          borderRadius: 6
        },
        {
          label: 'その他8学部合計',
          data: [430, 560, 631],
          backgroundColor: '#c59b27',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { beginAtZero: true } }
    }
  });

  const fac = ANALYTICS_FACULTY[state.selectedAnalyticsFaculty];
  const ctx2 = document.getElementById('subjectBalanceChart').getContext('2d');
  subjectBalanceChart = new Chart(ctx2, {
    type: 'line',
    data: {
      labels: ['英語', '数学（超難化対応）', '国語・漢之見本', '専門・淫夢学'],
      datasets: [
        {
          label: '真夏予備学校 合格者平均 (%)',
          data: fac.passAvg,
          borderColor: '#0f2347',
          backgroundColor: 'rgba(15, 35, 71, 0.12)',
          fill: true,
          tension: 0.3,
          borderWidth: 3
        },
        {
          label: '合格最低ライン (%)',
          data: fac.minLine,
          borderColor: '#9e1b32',
          borderDash: [6, 4],
          fill: false,
          tension: 0.3,
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { min: 40, max: 100 } }
    }
  });
}

// --- Simulator ---
function renderSimulatorSliders() {
  const cfg = TRACK_CONFIG[state.simTrack];
  document.getElementById('sim-track-label').textContent = cfg.label;
  const container = document.getElementById('sim-sliders-container');
  container.innerHTML = cfg.subjects.map(sub => `
    <div class="bg-navy-950/60 p-4 rounded-xl border border-white/10">
      <div class="flex justify-between text-xs font-bold mb-2">
        <span>${sub.name}（${sub.max}点満点）</span>
        <span id="val-${sub.id}" class="text-gold-400">${sub.def}点</span>
      </div>
      <input id="slider-${sub.id}" type="range" min="0" max="${sub.max}" value="${sub.def}" class="sim-slider w-full cursor-pointer" />
    </div>
  `).join('');

  container.querySelectorAll('.sim-slider').forEach(sl => {
    sl.addEventListener('input', updateSimulator);
  });
  updateSimulator();
}

function updateSimulator() {
  const cfg = TRACK_CONFIG[state.simTrack];
  let total = 0;
  cfg.subjects.forEach(sub => {
    const el = document.getElementById(`slider-${sub.id}`);
    const val = el ? Number(el.value) : sub.def;
    total += val;
    const valEl = document.getElementById(`val-${sub.id}`);
    if (valEl) valEl.textContent = `${val}点`;
  });

  const rate = ((total / 810) * 100).toFixed(1);
  const facKey = document.getElementById('sim-faculty').value;
  const facInfo = SIM_TARGETS[facKey];

  document.getElementById('sim-total').textContent = String(total);
  document.getElementById('sim-rate').textContent = `${rate}%`;
  document.getElementById('sim-target-label').textContent = facInfo.name;

  const progressBar = document.getElementById('sim-progress-bar');
  if (progressBar) progressBar.style.width = `${Math.min(100, (total / 810) * 100)}%`;

  const diff = total - facInfo.target;
  const badge = document.getElementById('sim-grade-badge');
  const advice = document.getElementById('sim-advice');

  if (diff >= 40) {
    badge.className = 'w-20 h-20 rounded-2xl bg-emerald-100 text-emerald-800 border-2 border-emerald-500 flex flex-col items-center justify-center shrink-0 transition-all';
    badge.innerHTML = '<span class="text-3xl font-black leading-none">A</span><span class="text-[10px] font-bold mt-1">合格確実</span>';
    advice.textContent = `${facInfo.name}の合格目標を大幅に上回っています！2026年度過去問の記述演習で盤石にしましょう。`;
  } else if (diff >= -30) {
    badge.className = 'w-20 h-20 rounded-2xl bg-amber-100 text-amber-800 border-2 border-amber-400 flex flex-col items-center justify-center shrink-0 transition-all';
    badge.innerHTML = '<span class="text-3xl font-black leading-none">B</span><span class="text-[10px] font-bold mt-1">有望圏</span>';
    advice.textContent = `合格ラインまであと一歩です。苦手科目の底上げと「${facInfo.recCourse}」での過去問演習が効果的です。`;
  } else if (diff >= -90) {
    badge.className = 'w-20 h-20 rounded-2xl bg-orange-100 text-orange-800 border-2 border-orange-400 flex flex-col items-center justify-center shrink-0 transition-all';
    badge.innerHTML = '<span class="text-3xl font-black leading-none">C</span><span class="text-[10px] font-bold mt-1">要努力</span>';
    advice.textContent = `基礎の穴を埋めれば十分に逆転可能です。まずは「漢之見本」の語彙固めと数学の基本定理の反復から始めましょう。`;
  } else {
    badge.className = 'w-20 h-20 rounded-2xl bg-rose-100 text-rose-800 border-2 border-rose-500 flex flex-col items-center justify-center shrink-0 transition-all';
    badge.innerHTML = '<span class="text-3xl font-black leading-none">D</span><span class="text-[10px] font-bold mt-1">要対策</span>';
    advice.textContent = `今すぐ真夏予備学校の門を叩こう！下北沢本校の個別カリキュラムで、基礎から一気に810点突破レベルへ引き上げます。`;
  }
}

// --- Campuses ---
function renderCampus() {
  const c = CAMPUSES_DATA[state.selectedCampus];
  document.getElementById('campus-panel').innerHTML = `
    <div class="step-reveal">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-gold-400/20 text-gold-600 text-xs font-bold mb-1">${c.badge}</span>
          <h3 class="text-xl font-black text-navy-900">${c.name}</h3>
        </div>
        <button type="button" id="campus-visit-btn" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold self-start md:self-auto">
          <i data-lucide="calendar" class="w-4 h-4"></i>
          校舎見学を予約
        </button>
      </div>
      <div class="grid sm:grid-cols-2 gap-4 text-sm mb-5">
        <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div class="text-xs font-bold text-slate-500 mb-1">所在地・アクセス</div>
          <div class="font-semibold text-slate-800">${c.address}</div>
        </div>
        <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div class="text-xs font-bold text-slate-500 mb-1">開館・自習室利用時間</div>
          <div class="font-semibold text-slate-800">${c.hours}</div>
        </div>
      </div>
      <div>
        <div class="text-xs font-bold text-navy-900 mb-2">校舎の特徴・設備</div>
        <ul class="space-y-2 text-sm text-slate-700">
          ${c.features.map(f => `<li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-crimson-600 shrink-0 mt-0.5"></i><span>${f}</span></li>`).join('')}
        </ul>
      </div>
    </div>
  `;
  lucide.createIcons();
  document.getElementById('campus-visit-btn').addEventListener('click', () => openInquiryModal());
}


function openFullPdfViewer() {
  const sectionsHtml = PAST_EXAMS_DATA.map((ex, i) => `
    <div class="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div>
          <span class="text-[11px] font-bold text-crimson-600">第${i + 1}章｜${ex.year}</span>
          <h4 class="text-base font-black text-navy-900">${ex.subject}</h4>
        </div>
        <span class="text-xs font-semibold text-slate-500">${ex.timeAndScore}</span>
      </div>
      <p class="text-xs text-slate-600 leading-relaxed">${ex.summary}</p>
      <div class="space-y-2">
        <div class="text-xs font-bold text-navy-900">模範解答・配点</div>
        ${ex.modelAnswers.map(m => `
          <div class="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span class="font-bold text-navy-900">${m.q}：</span>${m.ans} <span class="text-slate-500">（${m.pts}）</span>
          </div>
        `).join('')}
      </div>
      <div class="space-y-2">
        <div class="text-xs font-bold text-crimson-600">真夏予備学校 独自解説</div>
        ${ex.explanationSteps.map(s => `
          <div class="text-xs border-l-2 border-navy-900 pl-3 py-1">
            <div class="font-bold text-slate-800">${s.title}</div>
            <div class="text-slate-600 mt-0.5 leading-relaxed">${s.detail}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  openModal(`
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <span class="text-[11px] font-bold text-gold-600 uppercase">Printable Booklet View</span>
          <h3 class="text-lg font-black text-navy-900">2026年度 東京淫夢大学 全問解答・独自解説集</h3>
        </div>
        <button type="button" id="print-pdf-booklet-btn" class="no-print inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold">
          <i data-lucide="printer" class="w-4 h-4"></i>
          印刷 / PDF保存
        </button>
      </div>
      <div class="space-y-4">${sectionsHtml}</div>
    </div>
  `);
  const modalCard = document.getElementById('modal-card');
  if (modalCard) {
    modalCard.classList.remove('max-w-lg');
    modalCard.classList.add('max-w-3xl');
  }
  const printBtn = document.getElementById('print-pdf-booklet-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }
}

// --- Event Listeners & Init ---
window.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('scroll', updateScrollExperience, { passive: true });
  document.querySelectorAll('.scrolly-dot').forEach((dot, idx) => {
    dot.addEventListener('click', () => jumpToScene(idx));
  });

  document.getElementById('modal-close-btn').addEventListener('click', () => { const mc = document.getElementById('modal-card'); if (mc) { mc.classList.remove('max-w-3xl'); mc.classList.add('max-w-lg'); } closeModal(); });
  const fullPdfBtn = document.getElementById('open-full-pdf-viewer-btn');
  if (fullPdfBtn) fullPdfBtn.addEventListener('click', openFullPdfViewer);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.newsFilter = btn.dataset.newsCat;
      document.querySelectorAll('.news-filter-btn').forEach(b => {
        b.className = b.dataset.newsCat === state.newsFilter
          ? 'news-filter-btn px-3.5 py-1.5 rounded-full text-xs font-bold bg-navy-900 text-white transition-colors'
          : 'news-filter-btn px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors';
      });
      renderNews();
    });
  });

  document.querySelectorAll('.course-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.courseTab = btn.dataset.courseCat;
      document.querySelectorAll('.course-tab-btn').forEach(b => {
        b.className = b.dataset.courseCat === state.courseTab
          ? 'course-tab-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-navy-900 text-white shadow-sm transition-colors'
          : 'course-tab-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors';
      });
      renderCourses();
    });
  });

  document.getElementById('open-bookmarks-btn').addEventListener('click', () => {
    const savedCourses = COURSES_DATA.filter(c => state.bookmarks.includes(c.id));
    openModal(`
      <div class="space-y-4">
        <h3 class="text-lg font-black text-navy-900 flex items-center gap-2">
          <i data-lucide="bookmark" class="w-5 h-5 text-gold-600"></i>
          検討中の講座リスト（${savedCourses.length}件）
        </h3>
        ${savedCourses.length === 0
          ? `<p class="text-sm text-slate-500 py-6 text-center">まだ講座が保存されていません。コース一覧のブックマークアイコンから追加できます。</p>`
          : `<div class="space-y-2.5">
              ${savedCourses.map(c => `
                <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                  <div>
                    <div class="text-sm font-bold text-navy-900">${c.title}</div>
                    <div class="text-xs text-slate-500">${c.fee}</div>
                  </div>
                  <button type="button" data-bm-apply="${c.title}" class="bm-apply px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold shrink-0">相談</button>
                </div>
              `).join('')}
            </div>`
        }
      </div>
    `);
    document.querySelectorAll('.bm-apply').forEach(btn => {
      btn.addEventListener('click', () => openInquiryModal(btn.dataset.bmApply));
    });
  });

  document.getElementById('open-inquiry-header-btn').addEventListener('click', () => openInquiryModal());
  document.getElementById('open-inquiry-hero-btn').addEventListener('click', () => openInquiryModal());
  document.getElementById('open-inquiry-mobile-btn').addEventListener('click', () => {
    document.getElementById('mobile-menu').classList.add('hidden');
    openInquiryModal();
  });

  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('mobile-menu').classList.toggle('hidden');
  });
  document.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', () => {
      document.getElementById('mobile-menu').classList.add('hidden');
    });
  });

  document.getElementById('analytics-faculty-select').addEventListener('change', (e) => {
    state.selectedAnalyticsFaculty = e.target.value;
    const fac = ANALYTICS_FACULTY[state.selectedAnalyticsFaculty];
    document.getElementById('analytics-faculty-badge').textContent = fac.label;
    if (subjectBalanceChart) {
      subjectBalanceChart.data.datasets[0].data = fac.passAvg;
      subjectBalanceChart.data.datasets[1].data = fac.minLine;
      subjectBalanceChart.update();
    }
  });

  document.querySelectorAll('.sim-track-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.simTrack = btn.dataset.track;
      document.querySelectorAll('.sim-track-btn').forEach(b => {
        b.className = b.dataset.track === state.simTrack
          ? 'sim-track-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gold-500 text-navy-950 transition-colors'
          : 'sim-track-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-navy-950 text-slate-300 border border-white/15 hover:text-white transition-colors';
      });
      renderSimulatorSliders();
    });
  });

  document.getElementById('sim-faculty').addEventListener('change', (e) => {
    const info = SIM_TARGETS[e.target.value];
    if (info && info.track !== state.simTrack) {
      state.simTrack = info.track;
      document.querySelectorAll('.sim-track-btn').forEach(b => {
        b.className = b.dataset.track === state.simTrack
          ? 'sim-track-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gold-500 text-navy-950 transition-colors'
          : 'sim-track-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-navy-950 text-slate-300 border border-white/15 hover:text-white transition-colors';
      });
      renderSimulatorSliders();
    } else {
      updateSimulator();
    }
  });

  document.getElementById('sim-reset-btn').addEventListener('click', () => {
    renderSimulatorSliders();
    showToast('スコアを初期値に戻しました');
  });

  document.getElementById('sim-apply-btn').addEventListener('click', () => {
    const facKey = document.getElementById('sim-faculty').value;
    openInquiryModal(SIM_TARGETS[facKey].recCourse);
  });

  document.querySelectorAll('.campus-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedCampus = btn.dataset.campus;
      document.querySelectorAll('.campus-tab-btn').forEach(b => {
        b.className = b.dataset.campus === state.selectedCampus
          ? 'campus-tab-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-navy-900 text-white shadow-sm transition-colors'
          : 'campus-tab-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors';
      });
      renderCampus();
    });
  });

  updateBookmarkBadge();
  renderNews();
  renderPastExams();
  renderCourses();
  renderCampus();
  renderSimulatorSliders();
  initCharts();
  animateCounters();
  initScrollReveal();
  updateScrollExperience();
  lucide.createIcons();
});
