const sourceMeta = document.getElementById('source-meta');
const selectionMeta = document.getElementById('selection-meta');
const questionEl = document.getElementById('question');
const answerEl = document.getElementById('answer');

const captureBtn = document.getElementById('capture-page');
const clearBtn = document.getElementById('clear-source');
const runBtn = document.getElementById('run-ask');
const templateBtn = document.getElementById('template');
const copyBtn = document.getElementById('copy-answer');
const exportBtn = document.getElementById('export-note');

const state = {
  source: null,
  selection: '',
  answer: ''
};

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

function renderSourceMeta() {
  if (!state.source) {
    sourceMeta.textContent = '还未抓取来源';
    return;
  }
  const words = state.source.text.trim().split(/\s+/).length;
  sourceMeta.textContent = `已抓取：${state.source.title}（约 ${words} 词）`;
}

function renderSelectionMeta() {
  if (!state.selection) {
    selectionMeta.textContent = '未检测到选中文本';
    return;
  }
  selectionMeta.textContent = `已检测到选中片段：${state.selection.slice(0, 70)}...`;
}

function buildNotebookAnswer(sourceText, question, selection) {
  const scopedSource = selection ? `${selection}\n${sourceText}` : sourceText;
  const paragraphs = scopedSource
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 10);

  const highlights = paragraphs
    .slice(0, 4)
    .map((line, idx) => `- 观点 ${idx + 1}: ${line.slice(0, 150)}...`);

  return [
    `问题：${question}`,
    '',
    selection ? `【选中片段优先】${selection.slice(0, 180)}...` : '【未使用选中片段】',
    '',
    '【核心总结】',
    paragraphs[0] ? paragraphs[0].slice(0, 220) + '...' : '来源内容较短，建议补充更多文本来源。',
    '',
    '【关键观点】',
    ...(highlights.length ? highlights : ['- 暂无可提取观点']),
    '',
    '【可执行建议】',
    '- 先基于关键观点建立 1 页执行清单。',
    '- 为每条建议定义可度量指标与截止时间。',
    '- 下一轮提问可聚焦“风险点与反例”。'
  ].join('\n');
}

async function capturePage() {
  const tab = await getActiveTab();
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const text = document.body?.innerText || '';
      return {
        title: document.title || 'Untitled',
        url: location.href,
        text: text.slice(0, 28000)
      };
    }
  });

  state.source = result.result;
  await chrome.storage.local.set({ kortexSource: state.source });
  renderSourceMeta();
}

async function loadState() {
  const { kortexSource, kortexSelection } = await chrome.storage.local.get(['kortexSource', 'kortexSelection']);
  if (kortexSource) {
    state.source = kortexSource;
  }
  if (kortexSelection) {
    state.selection = kortexSelection;
  }
  renderSourceMeta();
  renderSelectionMeta();
}

captureBtn.addEventListener('click', async () => {
  await capturePage();
});

clearBtn.addEventListener('click', async () => {
  state.source = null;
  state.selection = '';
  state.answer = '';
  answerEl.textContent = '等待提问...';
  await chrome.storage.local.remove(['kortexSource', 'kortexSelection']);
  renderSourceMeta();
  renderSelectionMeta();
});

runBtn.addEventListener('click', () => {
  if (!state.source?.text) {
    answerEl.textContent = '请先抓取当前页面内容。';
    return;
  }

  const question = questionEl.value.trim();
  if (!question) {
    answerEl.textContent = '请先输入问题。';
    return;
  }

  state.answer = buildNotebookAnswer(state.source.text, question, state.selection);
  answerEl.textContent = state.answer;
});

templateBtn.addEventListener('click', () => {
  questionEl.value = '请结合页面主线与选中片段，输出：1）四条关键结论 2）两条可执行建议 3）一个风险提醒';
});

copyBtn.addEventListener('click', async () => {
  if (!state.answer) return;
  await navigator.clipboard.writeText(state.answer);
});

exportBtn.addEventListener('click', () => {
  if (!state.answer || !state.source) return;
  chrome.runtime.sendMessage({
    type: 'EXPORT_NOTE',
    payload: {
      title: state.source.title,
      url: state.source.url,
      question: questionEl.value,
      answer: state.answer,
      selection: state.selection
    }
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.kortexSelection) {
    state.selection = changes.kortexSelection.newValue || '';
    renderSelectionMeta();
  }
});

loadState();
