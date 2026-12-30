(() => {
  const chart = document.querySelector('.delta-chart');
  const scores = JSON.parse(document.getElementById('model-scores').textContent);
  const rows = Object.entries(scores).map(([name, data]) => ({
    name, natural:data.Natural[2], controlled:data.Controlled[2]
  })).sort((a,b)=>b.controlled-a.controlled);
  const reversals = rows.filter(m=>m.natural<0 && m.controlled>0);
  const fmt = v => (v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(1);
  const controls = chart.querySelectorAll('button');
  function draw(scope) {
    const all=scope==='all';
    controls.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.scope===scope)));
    const data=all?rows:reversals;
    const mobile=window.matchMedia('(max-width:700px)').matches;
    const ticks=all?(mobile?[-40,-20,0,20,40]:[-30,-20,-10,0,10,20,30]):(mobile?[-10,0,10,20]:[-10,-5,0,5,10,15,20]);
    const span=ticks.at(-1)-ticks[0];
    const pct=v=>100*v/span+'%';
    chart.style.setProperty('--zero',pct(-ticks[0]));
    chart.querySelector('.range').innerHTML=ticks.map(v=>'<span style="left:'+pct(v-ticks[0])+'">'+(v>0?'+':'')+v+'</span>').join('');
    chart.querySelector('.chart-intro').textContent=all?
       'Audio leads for 5 of 11 models on natural speech and 10 of 11 on controlled speech.':
       'Five models favor text on natural speech and audio on controlled speech.';
    const list=document.getElementById('gap-rows');
    list.replaceChildren();
    for(const {name,natural,controlled} of data) {
      const group=document.createElement('div');
      group.className='gap-row';
      const title=document.createElement('div');
      title.className='gap-name';
      title.textContent=name;
      const bars=document.createElement('div');
      bars.className='bars';
      bars.setAttribute('role','img');
      bars.setAttribute('aria-label',name+' — Natural '+fmt(natural)+' pp, controlled '+fmt(controlled)+' pp');
      for(const [key,v] of [['natural',natural],['controlled',controlled]]){
        const bar=document.createElement('div');
        bar.className='measure '+key+(v<0?' neg':'');
        bar.style.setProperty('--width',pct(Math.abs(v)));
        bar.innerHTML='<i></i><b>'+fmt(v)+'</b>';
        bars.append(bar);
      }
      group.append(title,bars);
      list.append(group);
    }
  }
  controls.forEach(b=>b.addEventListener('click',()=>draw(b.dataset.scope)));
  window.matchMedia('(max-width:700px)').addEventListener('change',()=>draw(chart.querySelector('[aria-pressed=true]').dataset.scope));
  draw('shift');
})();
