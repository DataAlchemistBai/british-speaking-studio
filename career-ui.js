let careerPractice = false;
let careerAllowedAnswer = -1;
let careerGatedLine = null;
let careerFrame = null;
const careerRevealed = new Set();

function topicChapters() {
  return activeTopic === 'career' ? careerChapters : chapters;
}

function topicSessions() {
  return sessions.filter(session => session.topic === activeTopic);
}

function chooseTopic(topic) {
  if (topic === activeTopic) return;
  const pool = sessions.filter(session => session.topic === topic);
  const remembered = localStorage.getItem(`speaking-studio-last-${topic}`);
  const next = pool.find(session => session.id === remembered) || pool[0];
  if (!next) return;
  activeChapter = 'all';
  localStorage.setItem('speaking-studio-chapter', activeChapter);
  chooseSession(next.id);
  history.replaceState(null, '', topic === 'career' ? '#career' : location.pathname + location.search);
}

function renderTopicButtons() {
  document.querySelectorAll('.topic-button').forEach(button => {
    const selected = button.dataset.topic === activeTopic;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function escapeCareerText(text) {
  return text.replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
}

function revealCareerAnswer(index) {
  if (dialogue[index]?.[0] !== 'Candidate') return;
  careerRevealed.add(index);
  lines.children[index]?.classList.add('answer-visible');
}

function allowCareerAnswer(index) {
  careerAllowedAnswer = index;
  careerGatedLine = null;
  revealCareerAnswer(index);
}

function careerBeforePlay() {
  if (careerPractice) allowCareerAnswer(findIndex(audio.currentTime));
}

function careerGateResponse(time) {
  if (!careerPractice || !timingReady || pendingJump) return false;
  const index = timing.findIndex(item => time >= item.start - .025 && time < item.end);
  if (index < 0 || dialogue[index][0] !== 'Candidate' || careerAllowedAnswer === index) return false;
  if (careerGatedLine === index && audio.paused) return true;
  careerGatedLine = index;
  pause();
  setCurrent(index);
  audio.currentTime = timing[index].start;
  document.querySelector('#practiceStatus').textContent = '轮到你回答。先自己说，再点“查看参考回答”；点播放可听参考原音。';
  document.querySelector('#revealAnswer').disabled = false;
  return true;
}

function careerPlaybackFrame() {
  careerFrame = null;
  if (activeSession.topic !== 'career' || !careerPractice || audio.paused) return;
  update();
  if (!audio.paused) careerFrame = requestAnimationFrame(careerPlaybackFrame);
}

function renderCareerSession() {
  const career = activeSession.topic === 'career';
  if (!career) careerPractice = false;
  careerAllowedAnswer = -1;
  careerGatedLine = null;
  careerRevealed.clear();
  document.body.classList.toggle('career-mode', career);
  document.body.classList.toggle('practice-mode', careerPractice);
  document.querySelector('#careerStudy').hidden = !career;
  document.querySelector('#practiceBtn').hidden = !career;
  document.querySelector('#practiceBtn').classList.toggle('active', careerPractice);
  document.querySelector('#practiceBtn').setAttribute('aria-pressed', String(careerPractice));
  document.querySelector('#revealAnswer').hidden = !careerPractice;
  document.querySelector('#revealAnswer').disabled = true;
  document.querySelector('#practiceStatus').hidden = !career;
  document.querySelector('#practiceStatus').textContent = careerPractice
    ? '先听面试官提问。进入你的回答前会自动暂停，参考回答已隐藏。'
    : '点击“自主作答”可隐藏回答，听完问题后先自己说。';
  document.querySelector('#libraryTitle').textContent = career ? '职场与面试' : 'Choose a dialogue';
  renderTopicButtons();
  if (!career) return;
  document.querySelector('#careerPrompt').textContent = activeSession.prompt;
  const grid = document.querySelector('#expressionGrid');
  grid.replaceChildren();
  for (const expression of activeSession.expressions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'expression';
    button.innerHTML = `<strong lang="en">${escapeCareerText(expression.en)}</strong><span>${escapeCareerText(expression.zh)}</span>`;
    button.addEventListener('click', () => jump(expression.line, true));
    grid.append(button);
  }
  const answerMap = document.querySelector('#answerMap');
  answerMap.replaceChildren();
  for (const step of activeSession.answerMap) {
    const item = document.createElement('li');
    item.textContent = step;
    answerMap.append(item);
  }
  document.querySelector('#evidenceNote').textContent = activeSession.evidence.join(' ');
}

document.querySelectorAll('.topic-button').forEach(button => {
  button.addEventListener('click', () => chooseTopic(button.dataset.topic));
});

document.querySelector('#practiceBtn').addEventListener('click', () => {
  pause();
  careerPractice = !careerPractice;
  renderCareerSession();
  const selected = current;
  current = -1;
  render();
  setCurrent(selected, false);
  if (careerPractice) {
    document.querySelector('#loopToggle').checked = false;
    careerGateResponse(audio.currentTime);
  }
});

document.querySelector('#revealAnswer').addEventListener('click', () => {
  const index = careerGatedLine ?? current;
  revealCareerAnswer(index);
});

document.querySelector('#audio').addEventListener('play', () => {
  if (activeSession.topic === 'career' && careerPractice && careerFrame === null) {
    careerFrame = requestAnimationFrame(careerPlaybackFrame);
  }
});

window.addEventListener('hashchange', () => {
  if (location.hash === '#career') chooseTopic('career');
  if (location.hash === '#stories') chooseTopic('stories');
});
