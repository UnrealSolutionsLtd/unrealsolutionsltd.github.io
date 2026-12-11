/* Capture graph: interactive Blueprint-style infographic for the RVR landing page.
 * Renders into #capture-graph. Pin names and C++ calls match RuntimeVideoRecorder.h.
 */
(function () {
  'use strict';

  var root = document.getElementById('capture-graph');
  if (!root) return;

  var DOCS = '/docs/products/runtime-video-recorder/';

  // Pin colors follow Unreal's Blueprint defaults.
  var PIN = {
    exec: '#ffffff', bool: '#a30000', int: '#1fe0a6', float: '#9ee34a',
    string: '#f218c9', object: '#00a8f4', struct: '#1f6ed4', enumv: '#0a8a7a'
  };

  var PLATFORMS = [
    { id: 'win', name: 'Windows', api: 'Media Foundation' },
    { id: 'apple', name: 'macOS / iOS', api: 'AVFoundation' },
    { id: 'android', name: 'Android / Quest', api: 'MediaCodec' },
    { id: 'linux', name: 'Linux', api: 'OpenH264' }
  ];

  var TABS = [
    {
      id: 'gameplay', label: 'Gameplay',
      trigger: 'InputAction Clip', source: { kind: 'viewport', title: 'Game Viewport', sub: 'Recorded by default, with UI' },
      fn: 'Start Recording',
      pins: [
        ['Out Filename', 'string', '%auto%'], ['Target FPS', 'int', '60'], ['Width', 'int', '-1'], ['Height', 'int', '-1'],
        ['Record UI', 'bool', true], ['Enable Audio Recording', 'bool', true], ['Frame Rate Independent', 'bool', false],
        ['Last Seconds To Record', 'float', '30.0']
      ],
      platforms: ['win', 'apple', 'android', 'linux'],
      scene: 'gameplay', file: 'Saved/2026.12.11-21.04.17.mp4', extra: 'Last 30 s from a rolling buffer in memory',
      title: 'Instant replay for players',
      body: 'The viewport goes into a rolling buffer in memory. The player presses Clip and gets the last 30 seconds as MP4.',
      who: 'Indie, mobile and VR games',
      doc: ['how-to/instant-replay', 'Instant replay guide'],
      cpp: [
        'Recorder->StartRecording(TEXT("%auto%"), 60, -1, -1, FRuntimeEncoderSettings(),',
        '    /*bRecordUI*/ true, /*bEnableAudioRecording*/ true,',
        '    /*bFrameRateIndependent*/ false, /*bAllowManualCaptureOnly*/ false,',
        '    /*LastSecondsToRecord*/ 30.f);',
        '',
        '// Player pressed Clip: the buffer is encoded to MP4',
        'Recorder->StopRecording_NativeAPI();'
      ]
    },
    {
      id: 'capture', label: 'Capture artist',
      trigger: 'Event On Shot Start', source: { kind: 'cine', title: 'Trailer Cam', sub: 'CineCamera Component' },
      fn: 'Start Recording Cine Camera',
      pins: [
        ['Camera', 'object', null, true], ['Out Filename', 'string', 'shot_010.mp4'], ['Target FPS', 'int', '60'],
        ['Width', 'int', '3840'], ['Height', 'int', '2160'], ['Enable Audio Recording', 'bool', false],
        ['Frame Rate Independent', 'bool', true], ['Render Channel', 'enumv', 'Default'],
        ['Selective Rendering Settings', 'struct', 'Hide: HUD, debug']
      ],
      platforms: ['win', 'apple', 'linux'],
      scene: 'capture', file: 'Capture/shot_010.mp4', extra: '3840 x 2160, locked 60 fps, no HUD',
      title: 'Trailer footage from the real build',
      body: 'Fly a CineCamera through the packaged game. Record 4K at a locked 60 fps, even when the game dips. Hide the HUD and debug actors for that camera only.',
      who: 'Game capture artists and marketing teams',
      doc: ['quick-start', 'Quick start'],
      cpp: [
        'FRuntimeSelectiveRenderingSettings Clean;',
        'Clean.HiddenActors.Add(HudActor);',
        '',
        'Recorder->StartRecordingCineCamera(TrailerCam, TEXT("E:/Capture/shot_010.mp4"),',
        '    60, 3840, 2160, FRuntimeEncoderSettings(),',
        '    /*bEnableAudioRecording*/ false, /*bFrameRateIndependent*/ true,',
        '    false, -1.f, nullptr, 100.f, ERenderChannel::Default, nullptr, Clean);'
      ]
    },
    {
      id: 'training', label: 'Training',
      trigger: 'Event On Session Start', source: { kind: 'rt', title: 'Instructor Capture', sub: 'Scene Capture 2D > Texture Target' },
      fn: 'Start Recording Render Target',
      pins: [
        ['Render Target', 'object', null, true], ['Out Filename', 'string', '%auto%'], ['Target FPS', 'int', '30'],
        ['Width', 'int', '1920'], ['Height', 'int', '1080'], ['Enable Audio Recording', 'bool', true],
        ['Frame Rate Independent', 'bool', false], ['Last Seconds To Record', 'float', '-1.0'], ['In Submix', 'object', 'Voice']
      ],
      platforms: ['win', 'android'],
      scene: 'training', file: 'Saved/session_trainee_042.mp4', extra: 'Full session, voice submix only',
      title: 'Record the instructor view for the debrief',
      body: 'A Scene Capture 2D writes an overhead camera into a render target. RVR records that target, not the headset view. Works on a PC sim or on a standalone Quest, offline.',
      who: 'VR training and simulator vendors',
      doc: ['how-to/security-camera', 'Render target guide'],
      cpp: [
        'UTextureRenderTarget2D* RT = InstructorCapture->TextureTarget;',
        '',
        'Recorder->StartRecordingRenderTarget(RT, TEXT("%auto%"), 30, 1920, 1080,',
        '    FRuntimeEncoderSettings(), /*bEnableAudioRecording*/ true,',
        '    false, false, /*LastSecondsToRecord*/ -1.f, VoiceSubmix);'
      ]
    },
    {
      id: 'simulation', label: 'Simulation',
      trigger: 'Event On Episode Start', source: { kind: 'multi', title: 'Sensor Cameras', sub: 'Array of Camera Components' },
      fn: 'Start Recording Multiple Cameras',
      pins: [
        ['Cameras', 'object', null, true], ['Render Channels', 'enumv', 'Lit, Depth, Normal, Mask'],
        ['Selective Rendering Settings Array', 'struct', null], ['Out Filename', 'string', '%auto%'],
        ['Target FPS', 'int', '30'], ['Width', 'int', '1920'], ['Height', 'int', '1080'],
        ['Enable Audio Recording', 'bool', false], ['Frame Rate Independent', 'bool', true]
      ],
      platforms: ['win', 'apple', 'linux'],
      scene: 'simulation', file: 'Saved/episode_0193.mp4', extra: 'Same frame, four channels, one grid video',
      title: 'Lit, depth, normals and masks in one take',
      body: 'Each camera gets its own render channel. Same frame, same timestamp, one grid video. For perception datasets, digital twins and robotics sims.',
      who: 'Simulation teams and ML researchers',
      doc: ['how-to/multi-camera', 'Multi-camera guide'],
      cpp: [
        'Recorder->StartRecordingMultipleCameras(',
        '    { CamA, CamB, CamC, CamD },',
        '    { ERenderChannel::Default, ERenderChannel::SceneDepth,',
        '      ERenderChannel::WorldNormal, ERenderChannel::ObjectMask },',
        '    {}, {}, TEXT("%auto%"), 30, 1920, 1080, FRuntimeEncoderSettings(),',
        '    /*bEnableAudioRecording*/ false, /*bFrameRateIndependent*/ true);'
      ]
    },
    {
      id: 'ar', label: 'AR & mobile',
      trigger: 'OnClicked (Record)', source: { kind: 'viewport', title: 'Game Viewport', sub: 'Camera feed + virtual objects' },
      fn: 'Start Recording',
      pins: [
        ['Out Filename', 'string', '%auto%'], ['Target FPS', 'int', '30'], ['Width', 'int', '1080'], ['Height', 'int', '1920'],
        ['Record UI', 'bool', false], ['Enable Audio Recording', 'bool', true], ['Frame Rate Independent', 'bool', false],
        ['Last Seconds To Record', 'float', '-1.0']
      ],
      platforms: ['apple', 'android'],
      scene: 'ar', file: 'Saved/ar_take.mp4', extra: 'Vertical 1080 x 1920. Android: Copy Video To Gallery',
      title: 'Record the AR view on the phone',
      body: 'Camera feed and virtual objects, encoded on the device. No buttons or menus in the video. On Android one node copies it to the gallery.',
      who: 'AR apps, configurators, mobile games',
      doc: ['how-to/photo-mode', 'Photo mode guide'],
      cpp: [
        'Recorder->StartRecording(TEXT("%auto%"), 30, 1080, 1920, FRuntimeEncoderSettings(),',
        '    /*bRecordUI*/ false, /*bEnableAudioRecording*/ true);',
        '',
        'Recorder->StopRecording_NativeAPI();',
        '#if PLATFORM_ANDROID',
        'UAndroidMediaStoreLibrary::CopyVideoToGallery(Recorder->GetLastRecordingFilepath());',
        '#endif'
      ]
    },
    {
      id: 'previz', label: 'Previz',
      trigger: 'Event On Shot Start', source: { kind: 'cine', title: 'Shot Cam 020', sub: 'CineCamera, 35mm, f/2.8' },
      fn: 'Start Recording Cine Camera',
      pins: [
        ['Camera', 'object', null, true], ['Out Filename', 'string', 'sq010_sh020.mp4'], ['Target FPS', 'int', '24'],
        ['Width', 'int', '1920'], ['Height', 'int', '1080'], ['Enable Audio Recording', 'bool', false],
        ['Frame Rate Independent', 'bool', true], ['Render Channel', 'enumv', 'Default'],
        ['Selective Rendering Settings', 'struct', 'all actors']
      ],
      platforms: ['win', 'apple', 'linux'],
      scene: 'previz', file: 'Previz/sq010_sh020.mp4', extra: 'Exact 24 fps, lens and filmback from the CineCamera',
      title: 'Shots at an exact 24 fps, outside the editor',
      body: 'Record a CineCamera with its lens and filmback from a packaged build. Every frame lands at 24 fps, even in a heavy scene. Good for blocking passes and AI motion reference.',
      who: 'Previz, virtual production and AI film teams',
      doc: ['quick-start', 'Quick start'],
      cpp: [
        'Recorder->StartRecordingCineCamera(ShotCam, TEXT("E:/Previz/sq010_sh020.mp4"),',
        '    24, 1920, 1080, FRuntimeEncoderSettings(),',
        '    /*bEnableAudioRecording*/ false, /*bFrameRateIndependent*/ true);'
      ]
    }
  ];

  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function pinDot(type, connected, id) {
    var c = PIN[type] || '#888';
    var idAttr = id ? ' data-pin="' + id + '"' : '';
    if (type === 'exec') {
      return '<svg class="cg-pin" width="12" height="12" viewBox="0 0 12 12"' + idAttr + '><path d="M1 1h5l5 5-5 5H1z" fill="' + (connected ? c : 'none') + '" stroke="' + c + '" stroke-width="1.4"/></svg>';
    }
    return '<svg class="cg-pin" width="12" height="12" viewBox="0 0 12 12"' + idAttr + '><circle cx="6" cy="6" r="4.2" fill="' + (connected ? c : 'none') + '" stroke="' + c + '" stroke-width="1.6"/></svg>';
  }

  function pinValue(type, v) {
    if (v === null || v === undefined) return '';
    if (type === 'bool') {
      return '<span class="cg-check' + (v ? ' on' : '') + '">' + (v ? '&#10003;' : '') + '</span>';
    }
    return '<span class="cg-val">' + esc(v) + '</span>';
  }

  // ---------- mini scene renderer (SVG 320x180) ----------
  var PAL = {
    lit: { sky1: '#4f74a0', sky2: '#c5d3e2', f1: '#6c727b', f2: '#33373d', top: '#f2a964', front: '#d9822b', side: '#9e5718', s1: '#9ff3e8', s2: '#0f766e', ch: '#c9ccd6', head: '#e7e9ef', sh: 'rgba(0,0,0,.35)' },
    depth: { sky1: '#f2f2f2', sky2: '#f2f2f2', f1: '#a9a9a9', f2: '#1c1c1c', top: '#5a5a5a', front: '#4c4c4c', side: '#555', s1: '#7a7a7a', s2: '#6a6a6a', ch: '#606060', head: '#636363', sh: 'rgba(0,0,0,0)' },
    normal: { sky1: '#000', sky2: '#000', f1: '#8080ff', f2: '#8080ff', top: '#8080ff', front: '#ff8a80', side: '#80ff8a', s1: '#b3a6ff', s2: '#ff9a7a', ch: '#ff8f86', head: '#a99bff', sh: 'rgba(0,0,0,0)' },
    mask: { sky1: '#000', sky2: '#000', f1: '#1e1e44', f2: '#1e1e44', top: '#ff3b3b', front: '#ff3b3b', side: '#ff3b3b', s1: '#36e06a', s2: '#36e06a', ch: '#3b7bff', head: '#3b7bff', sh: 'rgba(0,0,0,0)' }
  };
  var uid = 0;
  function scene(palName, opts) {
    opts = opts || {};
    var p = PAL[palName], k = 'cgs' + (uid++);
    var tx = opts.dx || 0;
    return '' +
      '<defs>' +
      '<linearGradient id="' + k + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.sky1 + '"/><stop offset="1" stop-color="' + p.sky2 + '"/></linearGradient>' +
      '<linearGradient id="' + k + 'fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.f1 + '"/><stop offset="1" stop-color="' + p.f2 + '"/></linearGradient>' +
      '<radialGradient id="' + k + 'sp" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="' + p.s1 + '"/><stop offset="1" stop-color="' + p.s2 + '"/></radialGradient>' +
      '</defs>' +
      '<rect width="320" height="104" fill="url(#' + k + 'sky)"/>' +
      '<rect y="104" width="320" height="76" fill="url(#' + k + 'fl)"/>' +
      '<g transform="translate(' + tx + ',0)">' +
      '<ellipse cx="102" cy="142" rx="50" ry="8" fill="' + p.sh + '"/>' +
      '<polygon points="60,92 82,76 142,76 120,92" fill="' + p.top + '"/>' +
      '<rect x="60" y="92" width="60" height="48" fill="' + p.front + '"/>' +
      '<polygon points="120,92 142,76 142,124 120,140" fill="' + p.side + '"/>' +
      '<ellipse cx="176" cy="133" rx="16" ry="5" fill="' + p.sh + '"/>' +
      '<rect x="167" y="84" width="18" height="48" rx="9" fill="' + p.ch + '"/>' +
      '<circle cx="176" cy="76" r="9" fill="' + p.head + '"/>' +
      '<ellipse cx="236" cy="143" rx="30" ry="6" fill="' + p.sh + '"/>' +
      '<circle cx="236" cy="115" r="28" fill="url(#' + k + 'sp)"/>' +
      '</g>';
  }

  function viewfinder(t) {
    var s = t.scene, inner = '';
    if (s === 'simulation') {
      var tiles = [['lit', 'Lit'], ['depth', 'Scene Depth'], ['normal', 'World Normal'], ['mask', 'Object Mask']];
      tiles.forEach(function (tile, i) {
        var x = (i % 2) * 160, y = Math.floor(i / 2) * 90;
        inner += '<svg x="' + x + '" y="' + y + '" width="160" height="90" viewBox="0 0 320 180">' + scene(tile[0]) + '</svg>' +
          '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (tile[1].length * 5.4 + 8) + '" height="13" rx="2" fill="rgba(0,0,0,.6)"/>' +
          '<text x="' + (x + 8) + '" y="' + (y + 13.5) + '" font-size="9" fill="#fff" font-family="ui-monospace,monospace">' + tile[1] + '</text>';
      });
      inner += '<line x1="160" y1="0" x2="160" y2="180" stroke="#000" stroke-width="2"/><line x1="0" y1="90" x2="320" y2="90" stroke="#000" stroke-width="2"/>';
    } else if (s === 'ar') {
      inner = '<rect width="320" height="180" fill="#15171b"/>' +
        '<rect x="118" y="6" width="84" height="168" rx="12" fill="#0b0c0e" stroke="#555" stroke-width="2"/>' +
        '<svg x="123" y="14" width="74" height="152" viewBox="0 0 74 152">' +
        '<rect width="74" height="90" fill="#cdb79a"/><rect y="90" width="74" height="62" fill="#7a5b3f"/>' +
        '<rect x="6" y="20" width="22" height="30" fill="#e9dcc6" stroke="#a88f70"/>' +
        '<polygon points="22,92 32,84 56,84 46,92" fill="#f2a964"/><rect x="22" y="92" width="24" height="22" fill="#d9822b"/><polygon points="46,92 56,84 56,106 46,114" fill="#9e5718"/>' +
        '<ellipse cx="38" cy="118" rx="20" ry="4" fill="rgba(0,0,0,.35)"/>' +
        '</svg>';
    } else {
      inner = scene('lit', { dx: s === 'training' ? -10 : 0 });
    }

    // overlays
    if (s === 'gameplay') {
      inner += '<rect x="10" y="10" width="70" height="7" rx="2" fill="rgba(0,0,0,.5)"/><rect x="11" y="11" width="48" height="5" rx="1" fill="#ef4444"/>' +
        '<g stroke="#fff" stroke-width="1.5" opacity=".9"><line x1="160" y1="84" x2="160" y2="92"/><line x1="160" y1="102" x2="160" y2="110"/><line x1="147" y1="97" x2="155" y2="97"/><line x1="165" y1="97" x2="173" y2="97"/></g>' +
        '<rect x="10" y="160" width="300" height="10" rx="3" fill="rgba(0,0,0,.55)"/><rect class="cg-buffer" x="11" y="161" width="298" height="8" rx="2" fill="#6366f1"/>' +
        '<text x="14" y="157" font-size="9" fill="#fff" font-family="ui-monospace,monospace">LAST 30 s IN MEMORY</text>';
    } else if (s === 'capture') {
      inner += '<g stroke="rgba(255,255,255,.35)" stroke-width="1"><line x1="107" y1="0" x2="107" y2="180"/><line x1="213" y1="0" x2="213" y2="180"/><line x1="0" y1="60" x2="320" y2="60"/><line x1="0" y1="120" x2="320" y2="120"/></g>' +
        '<rect x="226" y="8" width="86" height="14" rx="2" fill="rgba(0,0,0,.6)"/><text x="231" y="18.5" font-size="9" fill="#fff" font-family="ui-monospace,monospace">4K  60 fps LOCK</text>';
    } else if (s === 'training') {
      inner += '<rect x="8" y="8" width="96" height="14" rx="2" fill="rgba(0,0,0,.6)"/><text x="13" y="18.5" font-size="9" fill="#fff" font-family="ui-monospace,monospace">RT_Instructor</text>' +
        '<rect x="228" y="8" width="84" height="14" rx="2" fill="rgba(0,0,0,.6)"/><text x="233" y="18.5" font-size="9" fill="#fff" font-family="ui-monospace,monospace">00:12:47:03</text>' +
        '<circle cx="176" cy="76" r="15" fill="none" stroke="#facc15" stroke-width="1.5" stroke-dasharray="3 2"/>' +
        '<text x="194" y="64" font-size="8" fill="#facc15" font-family="ui-monospace,monospace">TRAINEE</text>';
    } else if (s === 'previz') {
      inner += '<rect width="320" height="23" fill="#000"/><rect y="157" width="320" height="23" fill="#000"/>' +
        '<g stroke="#f59e0b" stroke-width="1" fill="none" opacity=".8"><path d="M14 30v-6h6M306 30v-6h-6M14 150v6h6M306 150v6h-6"/></g>' +
        '<text x="8" y="15" font-size="9" fill="#e5e7eb" font-family="ui-monospace,monospace">SQ010 SH020  TAKE 3</text>' +
        '<text x="200" y="172" font-size="9" fill="#e5e7eb" font-family="ui-monospace,monospace">35mm  f/2.8  24 fps</text>';
    }
    if (s !== 'simulation') {
      inner += '<g class="cg-rec"><circle cx="' + (s === 'capture' || s === 'training' ? 16 : 300) + '" cy="' + (s === 'gameplay' ? 26 : (s === 'previz' ? 36 : (s === 'ar' ? 20 : 34))) + '" r="4" fill="#ef4444"/></g>';
    }
    return '<svg class="cg-vf" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Example of the recorded frame">' + inner + '</svg>';
  }

  // ---------- render ----------
  function sourceIcon(kind) {
    if (kind === 'viewport') return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/></svg>';
    if (kind === 'rt') return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>';
    if (kind === 'multi') return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/></svg>';
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 10l5-3v10l-5-3z"/><rect x="2" y="6" width="13" height="12" rx="2"/></svg>';
  }

  function render(t) {
    var hasSource = t.source.kind !== 'viewport';
    var pinsHtml = t.pins.map(function (p, i) {
      var connected = !!p[3];
      var wrap = typeof p[2] === 'string' && p[2].length > 12 && p[0].length > 12;
      return '<div class="cg-row' + (wrap ? ' cg-wrap' : '') + '">' + pinDot(p[1], connected, connected ? 'src-in' : null) +
        '<span class="cg-pinname">' + esc(p[0]) + '</span>' + pinValue(p[1], p[2]) + '</div>';
    }).join('');

    var platHtml = PLATFORMS.map(function (pl) {
      var on = t.platforms.indexOf(pl.id) !== -1;
      return '<div class="cg-plat' + (on ? ' on' : '') + '"><span class="cg-led"></span><span class="cg-platname">' + pl.name + '</span><span class="cg-api">' + pl.api + '</span></div>';
    }).join('');

    var html = '' +
      '<div class="cg-graph">' +
      '<svg class="cg-wires" aria-hidden="true"></svg>' +
      // column 1
      '<div class="cg-col">' +
      '<p class="cg-colhead">Trigger &amp; source</p>' +
      '<div class="cg-node cg-event"><div class="cg-head cg-head-event"><span class="cg-diamond"></span>' + esc(t.trigger) + '</div>' +
      '<div class="cg-body"><div class="cg-row cg-right"><span class="cg-pinname"></span>' + pinDot('exec', true, 'ev-out') + '</div></div></div>' +
      '<div class="cg-node cg-var' + (hasSource ? '' : ' cg-implicit') + '"><div class="cg-varbody">' +
      '<span class="cg-srcicon">' + sourceIcon(t.source.kind) + '</span>' +
      '<span class="cg-vartext"><span class="cg-vartitle">' + esc(t.source.title) + '</span><span class="cg-varsub">' + esc(t.source.sub) + '</span></span>' +
      (hasSource ? pinDot(t.source.kind === 'rt' ? 'object' : 'object', true, 'src-out') : '') +
      '</div></div>' +
      '</div>' +
      // column 2
      '<div class="cg-col">' +
      '<p class="cg-colhead">Blueprint node</p>' +
      '<div class="cg-node cg-fn"><div class="cg-head cg-head-fn"><span class="cg-f">f</span>' + esc(t.fn) +
      '<span class="cg-target">Target is Runtime Video Recorder</span></div>' +
      '<div class="cg-body cg-fnbody">' +
      '<div class="cg-fnleft">' +
      '<div class="cg-row">' + pinDot('exec', true, 'fn-in') + '<span class="cg-pinname"></span></div>' +
      pinsHtml + '</div>' +
      '<div class="cg-fnright">' +
      '<div class="cg-row cg-right">' + pinDot('exec', true, 'fn-out') + '</div>' +
      '<div class="cg-row cg-right"><span class="cg-pinname">Return Value</span>' + pinDot('bool', false) + '</div>' +
      '</div></div></div>' +
      '</div>' +
      // column 3
      '<div class="cg-col">' +
      '<p class="cg-colhead">Under the hood</p>' +
      '<div class="cg-node cg-enc"><div class="cg-head cg-head-enc">' + pinDot('exec', true, 'enc-in') + 'H.264 encoder' + pinDot('exec', true, 'enc-out') + '</div>' +
      '<div class="cg-body">' + platHtml + '<p class="cg-encnote">Native platform encoder. No FFmpeg, no extra DLLs.</p></div></div>' +
      '</div>' +
      // column 4
      '<div class="cg-col">' +
      '<p class="cg-colhead">What you get</p>' +
      '<div class="cg-node cg-out"><div class="cg-head cg-head-out">' + pinDot('exec', true, 'out-in') + 'MP4 file</div>' +
      '<div class="cg-body">' + viewfinder(t) +
      '<p class="cg-file">' + esc(t.file) + '</p><p class="cg-extra">' + esc(t.extra) + '</p></div></div>' +
      '</div>' +
      '</div>' +
      // caption
      '<div class="cg-caption">' +
      '<div><h3>' + esc(t.title) + '</h3><p>' + esc(t.body) + '</p>' +
      '<p class="cg-who">Who uses it: ' + esc(t.who) + '</p></div>' +
      '<div class="cg-actions">' +
      '<button type="button" class="cg-codebtn" aria-expanded="false">Show C++</button>' +
      '<a class="cg-doclink" href="' + DOCS + t.doc[0] + '">' + esc(t.doc[1]) + ' &rarr;</a>' +
      '</div></div>' +
      '<pre class="cg-code" hidden><code>' + esc(t.cpp.join('\n')) + '</code></pre>';

    stage.innerHTML = html;
    stage.querySelector('.cg-codebtn').addEventListener('click', function () {
      var pre = stage.querySelector('.cg-code');
      pre.hidden = !pre.hidden;
      this.textContent = pre.hidden ? 'Show C++' : 'Hide C++';
      this.setAttribute('aria-expanded', String(!pre.hidden));
    });
    drawWires();
  }

  // ---------- wires ----------
  function center(el, box) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  }
  function curve(a, b) {
    var dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return 'M' + a.x + ' ' + a.y + ' C' + (a.x + dx) + ' ' + a.y + ' ' + (b.x - dx) + ' ' + b.y + ' ' + b.x + ' ' + b.y;
  }
  function drawWires() {
    var graph = stage.querySelector('.cg-graph');
    var svg = stage.querySelector('.cg-wires');
    if (!graph || !svg) return;
    if (graph.clientWidth < 1000) { svg.innerHTML = ''; return; }
    var box = graph.getBoundingClientRect();
    var w = graph.clientWidth, h = graph.clientHeight;
    box = { left: box.left + graph.clientLeft, top: box.top + graph.clientTop };
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    function q(id) { return stage.querySelector('[data-pin="' + id + '"]'); }
    var links = [
      ['ev-out', 'fn-in', PIN.exec, 'exec'],
      ['src-out', 'src-in', PIN.object, 'data'],
      ['fn-out', 'enc-in', PIN.exec, 'exec'],
      ['enc-out', 'out-in', PIN.exec, 'exec']
    ];
    var out = '';
    links.forEach(function (l) {
      var a = q(l[0]), b = q(l[1]);
      if (!a || !b) return;
      var d = curve(center(a, box), center(b, box));
      out += '<path d="' + d + '" stroke="' + l[2] + '" stroke-width="' + (l[3] === 'exec' ? 2.6 : 2.2) + '" fill="none" opacity=".85"/>' +
        '<path class="cg-flow" d="' + d + '" stroke="' + (l[3] === 'exec' ? '#a5b4fc' : '#7dd3fc') + '" stroke-width="2.6" fill="none"/>';
    });
    svg.innerHTML = out;
  }

  // ---------- tabs ----------
  var tabBar = root.querySelector('.cg-tabs');
  var stage = root.querySelector('.cg-stage');
  var current = null;

  TABS.forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cg-tab';
    b.setAttribute('role', 'tab');
    b.dataset.tab = t.id;
    b.textContent = t.label;
    b.addEventListener('click', function () { select(t.id, true); });
    tabBar.appendChild(b);
  });

  function select(id, user) {
    var t = TABS.filter(function (x) { return x.id === id; })[0] || TABS[0];
    if (current === t.id) return;
    current = t.id;
    Array.prototype.forEach.call(tabBar.children, function (b) {
      var on = b.dataset.tab === t.id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    render(t);
    if (user && typeof gtag === 'function') {
      gtag('event', 'select_content', { content_type: 'capture_graph_tab', item_id: t.id });
    }
  }

  // Hero tiles and other links can open a tab: <a href="#capture-graph" data-cg-tab="ar">
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cg-tab]');
    if (a) select(a.getAttribute('data-cg-tab'), true);
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawWires, 80);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWires);

  var fromHash = (location.hash.match(/^#capture-graph-(\w+)/) || [])[1];
  select(fromHash || 'gameplay', false);
})();
