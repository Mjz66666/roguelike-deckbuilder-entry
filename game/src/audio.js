let context;
const NOTES = {play:[330,495], hit:[155,105], turn:[220,165], choose:[392,523], win:[392,523,659], loss:[262,196,131]};
export function sound(kind, muted) {
  if (muted || !globalThis.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  const start = context.currentTime;
  (NOTES[kind] ?? NOTES.choose).forEach((frequency,index)=>{
    const at = start + index*.06;
    const oscillator = new OscillatorNode(context,{type:'triangle',frequency});
    const gain = new GainNode(context,{gain:0.0001});
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(.1,at+.013);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.13);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at+.14);
  });
}
