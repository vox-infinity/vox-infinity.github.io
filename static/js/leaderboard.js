(() => {
  const models = JSON.parse(document.querySelector('#model-scores').textContent);
  const providers = {
    'Qwen3-Omni': ['Alibaba Cloud', 'alibabacloud-color'],
    'Qwen3.5-Plus': ['Alibaba Cloud', 'alibabacloud-color'],
    'GLM-4-Voice': ['Zhipu AI', 'zhipu-color'],
    'AudioFlamingo3': ['NVIDIA', 'nvidia-color'],
    'AudioFlamingo Next': ['NVIDIA', 'nvidia-color'],
    'MiMo-Audio': ['Xiaomi', 'xiaomimimo'],
    'Voxtral-Small-24B': ['Mistral AI', 'mistral-color'],
    'Kimi-Audio': ['Moonshot AI', 'moonshot'],
    'Nemotron-3-Nano-Omni': ['NVIDIA', 'nvidia-color'],
    'FireRedAudio': ['FireRed Team', 'firered'],
    'Gemini-3.1-Pro': ['Google', 'google-color']
  };
  const scope = document.querySelector('#leaderboard');
  const body = scope.querySelector('tbody');
  const distance = scope.querySelector('select');
  const headers = scope.querySelectorAll('[data-sort]');
  const tasks = scope.querySelectorAll('[data-task]');
  const taskInfo = {
    Average: 'Equal weight for Ultra Multi-Turn, Monologues and Beyond-Semantic',
    UMT: 'Ultra Multi-Turn · 7,086 questions',
    PM: 'Personal Monologues · 1,050 questions',
    BSD: 'Beyond-Semantic · 5,380 questions',
    Natural: 'Natural speech · 2,758 questions',
    Controlled: 'Semantically controlled speech · 2,622 questions'
  };
  let task = 'Average';
  let sort = 'avg';
  let descending = true;

  function roundScore(value) {
    return Math.sign(value) * Math.round(Math.abs(value) * 10 + 1e-9) / 10;
  }

  function scoresFor(data, bin) {
    if (task === 'Average') {
      const tasks = [data.UMT, data.PM, data.BSD];
      const mean = mode => tasks.reduce((sum, scores) => sum + scores[mode].at(-1), 0) / tasks.length;
      return {audio: mean('Audio'), text: mean('Text')};
    }
    const entry = data[task];
    if (Array.isArray(entry)) {
      const [text, audio, delta] = entry;
      return {audio, text, delta};
    }
    return {audio: entry.Audio.at(bin), text: entry.Text.at(bin)};
  }

  function displayScores({audio, text, delta = audio - text}) {
    return {audio: roundScore(audio), text: roundScore(text),
            avg: roundScore((audio + text) / 2), delta: roundScore(delta)};
  }

  function scoreCell(row, score, kind, wins) {
    const cell = row.insertCell();
    const flex = document.createElement('div');
    flex.className = 'board-score';
    const track = document.createElement('span');
    track.className = 'track ' + kind;
    const fill = document.createElement('i');
    fill.style.width = score + '%';
    track.append(fill);
    const label = document.createElement('span');
    label.className = wins ? 'value best' : 'value';
    label.textContent = score.toFixed(1) + '%';
    flex.append(track, label);
    cell.append(flex);
  }

  function appendScores(tr, {audio, text, avg, delta}) {
    scoreCell(tr, audio, 'audio', audio > text);
    scoreCell(tr, text, 'text', text > audio);
    const average = tr.insertCell();
    average.className = 'average';
    average.textContent = avg.toFixed(1) + '%';
    const gap = tr.insertCell();
    gap.className = 'delta ' + (delta > 0 ? 'positive' : delta < 0 ? 'negative' : '');
    gap.textContent = (delta > 0 ? '+' : delta < 0 ? '−' : '') + Math.abs(delta).toFixed(1);
  }

  function render() {
    const bin = Number(distance.value);
    const totals = {audio: 0, text: 0, delta: 0};
    const rows = Object.entries(models).map(([name, data]) => {
      const {audio, text, delta = audio - text} = scoresFor(data, bin);
      totals.audio += audio;
      totals.text += text;
      totals.delta += delta;
      return {name, ...displayScores({audio, text, delta})};
    });
    rows.sort((a,b) => (descending ? b[sort]-a[sort] : a[sort]-b[sort]) || a.name.localeCompare(b.name));
    body.replaceChildren();
    let rank = 0;
    rows.forEach(({name, ...scores}, i) => {
      if (!i || rows[i][sort] !== rows[i-1][sort]) rank = i + 1;
      const tr = body.insertRow();
      const order = document.createElement('span');
      order.className = rank === 1 ? 'rank top' : 'rank';
      order.textContent = rank;
      tr.insertCell().append(order);
      const [owner, badge] = providers[name];
      const identity = document.createElement('div');
      identity.className = 'board-person';
      const image = document.createElement('img');
      image.alt = '';
      image.src = 'static/logos/' + badge + '.png';
      if (badge === 'firered') image.className = 'round';
      const model = document.createElement('div');
      if (name.startsWith('AudioFlamingo')) {
        model.append('Audio', document.createElement('wbr'), name.slice(5));
      } else {
        model.textContent = name;
      }
      const company = document.createElement('small');
      company.textContent = owner;
      model.append(company);
      identity.append(image, model);
      tr.insertCell().append(identity);
      appendScores(tr, scores);
    });
    const footer = scope.querySelector('tfoot tr');
    footer.replaceChildren(footer.querySelector('th'));
    const mean = displayScores({
      audio: totals.audio / rows.length, text: totals.text / rows.length, delta: totals.delta / rows.length
    });
    // Section 4.1.3 reports means and differences before rounding the per-model scores.
    const emotionMeans = {
      Natural: {audio: 58.9, text: 58.6, delta: 0.3},
      Controlled: {audio: 32.1, text: 24.5, delta: 7.5}
    };
    appendScores(footer, {...mean, ...emotionMeans[task]});
    for (const button of headers) {
      const active = button.dataset.sort === sort;
      button.closest('th').setAttribute('aria-sort',active ? descending ? 'descending' : 'ascending' : 'none');
      button.querySelector('.sort-icon').textContent = active ? descending ? '↓' : '↑' : '↕';
    }
    const criterion = {audio:'audio accuracy',text:'text accuracy',avg:'average accuracy',delta:'audio minus text'}[sort];
    scope.querySelector('#ranking-info').textContent = taskInfo[task] + ' · Sorted by ' + criterion +
      (descending ? ' (high to low)' : ' (low to high)');
    scope.querySelector('#coverage').textContent = task === 'Average'
      ? 'The task scores come from the three overall accuracies in Table 2.'
      : ['Natural','Controlled'].includes(task)
      ? 'The differences in Table 3 and the means in Section 4.1.3 use scores before rounding.'
      : 'Table 2 reports overall accuracy across all questions in each subset and accuracy within each interval.';
  }

  function changeTask(id) {
    task = id;
    for (const button of tasks) button.setAttribute('aria-pressed',String(button.dataset.task === task));
    distance.hidden = ['Average','Natural','Controlled'].includes(task);
    distance.replaceChildren(new Option('All distances', '-1'));
    const labels = ['0–2 min','2–4 min','4–8 min','8+ min'];
    if (task === 'UMT') labels.pop();
    labels.forEach((label,i) => distance.add(new Option(label,i)));
    render();
  }
  tasks.forEach(button => button.addEventListener('click',() => changeTask(button.dataset.task)));
  headers.forEach(button => button.addEventListener('click',() => {
    descending = sort === button.dataset.sort ? !descending : true;
    sort = button.dataset.sort;
    render();
  }));
  distance.addEventListener('change',render);
  changeTask('Average');
})();
