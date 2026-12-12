export function bindInput(root, getState, dispatch) {
  root.addEventListener('click',event=>{
    if (event.target.matches('dialog')) dispatch('close');
    const button = event.target.closest('button[data-action]');
    if (button && !button.disabled) dispatch(button.dataset.action,button.dataset.value,button);
  });
  root.addEventListener('cancel',event=>{
    event.preventDefault();
    dispatch('close');
  },true);
  document.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const {screen,modal,locked,aiming} = getState();
    if (modal || locked) return;
    const key = event.key;
    let button;
    if (/^[1-9]$/.test(key)) {
      const n = Number(key)-1;
      const actions = {map:'room',combat:'card',reward:'reward',shop:'buy',rest:'rest'};
      const matches = [...root.querySelectorAll(`[data-action="${actions[screen]}"]`)];
      button = (screen==='rest'?matches.slice(1):matches)[n];
    } else if (screen==='combat' && ['ArrowLeft','ArrowRight','Escape'].includes(key)) {
      event.preventDefault();
      dispatch(key==='Escape'?'cancel':'aim',key==='ArrowLeft'?-1:1);
      return;
    } else if (screen==='combat' && aiming && key==='Enter') {
      event.preventDefault();
      dispatch('confirm');
      return;
    } else if (key === ' ' || key === 'Enter') {
      // A focused control still responds to its standard keyboard activation.
      if (event.target.matches('button:focus-visible') && !(screen==='combat' && key===' ')) return;
      const actions = {title:'start',combat:'turn',reward:'reward',shop:'leave',rest:'rest',victory:'restart',defeat:'restart'};
      const attr = ['rest','reward'].includes(screen) ? '[data-value="-1"]' : '';
      button = root.querySelector(`[data-action="${actions[screen]}"]${attr}`);
    } else if (key.toLowerCase()==='m') button = root.querySelector('[data-action="route"]');
    if (button && !button.disabled) {
      event.preventDefault();
      button.click();
    }
  });
}
