chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'EXPORT_NOTE') return;

  const { title, url, question, answer, selection } = message.payload;
  const content = [
    `# ${title}`,
    '',
    `来源：${url}`,
    '',
    '## Question',
    question,
    '',
    '## Selection',
    selection || '（无）',
    '',
    '## Answer',
    answer,
    ''
  ].join('\n');

  const blob = new Blob([content], { type: 'text/markdown' });
  const objectUrl = URL.createObjectURL(blob);

  chrome.downloads.download({
    url: objectUrl,
    filename: `kortex-note-${Date.now()}.md`,
    saveAs: true
  });
});
