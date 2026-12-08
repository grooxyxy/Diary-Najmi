// horrorcraft / templates / stage-3d / dialog.js: the dialog of "Hollow Lane" (Indonesian), one entry per caption.
// Pure data: scene.js shows it (lib/dread-caption.js), `node scripts/export_srt.mjs` turns it into captions.srt.
//   at / dur   seconds on the film clock (the film is 22 s; the scare is at 17.6, the cut to black at ~18.4)
//   style      'thought' (the viewer's own voice, italic) | 'say' | 'whisper' (small, trembling, cold) | 'shout'
//   who        a small label above the line ('???': the voice that is not the viewer)
// Keep a line to ~45 characters or two short rows, 1.5 to 2.6 s on screen (about 14 characters a second is the most a
// phone viewer reads comfortably); end it before a hit lands, and leave the dark windows (6.4 9.7 12.5 15.0) alone: the
// picture is the point there.
export const DIALOG = [
  { at: 0.5,  dur: 1.5, style: 'thought', text: 'Lampu itu masih menyala…' },
  { at: 2.5,  dur: 2.5, style: 'thought', text: 'Warga bilang, jangan lewat sini setelah pukul tiga.' },
  { at: 5.4,  dur: 2.2, style: 'thought', text: 'Tadi dia membelakangiku, kan?' },
  { at: 8.0,  dur: 1.6, style: 'thought', text: 'Cuma bayangan. Cuma bayangan.' },
  { at: 10.4, dur: 2.0, style: 'whisper', who: '???', text: '…kau melihatku?' },
  { at: 13.0, dur: 1.6, style: 'thought', text: 'Dia makin dekat.' },
  { at: 15.4, dur: 1.9, style: 'whisper', who: '???', text: 'Sudah pukul tiga.' },
  { at: 19.3, dur: 2.3, style: 'whisper', who: '???', text: 'Sekarang giliranmu.' },
];
