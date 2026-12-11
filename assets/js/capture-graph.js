/* Capture viewport: Unreal-style 3D viewport infographic for the RVR landing page.
 * This file builds the UI shell, tabs, Blueprint node and captions.
 * capture-viewport.js (ES module, Three.js) renders the 3D scene into .cg-3d and listens for 'cg:tab'.
 * Pin names and C++ calls match RuntimeVideoRecorder.h.
 */
(function () {
  'use strict';

  var root = document.getElementById('capture-graph');
  if (!root) return;

  var DOCS = '/docs/products/runtime-video-recorder/';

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


  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function pinDot(type, connected) {
    var c = PIN[type] || '#888';
    if (type === 'exec') {
      return '<svg class="cg-pin" width="11" height="11" viewBox="0 0 12 12"><path d="M1 1h5l5 5-5 5H1z" fill="' + (connected ? c : 'none') + '" stroke="' + c + '" stroke-width="1.4"/></svg>';
    }
    return '<svg class="cg-pin" width="11" height="11" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.2" fill="' + (connected ? c : 'none') + '" stroke="' + c + '" stroke-width="1.6"/></svg>';
  }
  function pinValue(type, v) {
    if (v === null || v === undefined) return '';
    if (type === 'bool') return '<span class="cg-check' + (v ? ' on' : '') + '">' + (v ? '&#10003;' : '') + '</span>';
    return '<span class="cg-val">' + esc(v) + '</span>';
  }

  // ---------- shell (built once; the 3D canvas lives in .cg-3d) ----------
  var tabBar = root.querySelector('.cg-tabs');
  var stage = root.querySelector('.cg-stage');
  stage.innerHTML = '' +
    '<div class="cg-vp">' +
      '<div class="cg-3d" aria-label="Unreal Engine style viewport showing RVR cameras" role="img"></div>' +
      '<div class="cg-pips"></div>' +
      '<div class="cg-tb cg-tb-l"><span class="cg-ico">&#9776;</span><span>Perspective</span><span>Lit</span><span>Show</span></div>' +
      '<div class="cg-tb cg-tb-r"><span>&#8982; 10</span><span>&#8737; 10&deg;</span><span>&#10530; 0.25</span><span>&#9635; 4</span></div>' +
      '<svg class="cg-axis" width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><line x1="12" y1="42" x2="40" y2="42" stroke="#e23b3b" stroke-width="2.5"/><line x1="12" y1="42" x2="26" y2="30" stroke="#5fd35f" stroke-width="2.5"/><line x1="12" y1="42" x2="12" y2="14" stroke="#3b82f6" stroke-width="2.5"/><text x="43" y="46" fill="#e23b3b" font-size="10" font-family="monospace">X</text><text x="27" y="28" fill="#5fd35f" font-size="10" font-family="monospace">Y</text><text x="8" y="11" fill="#3b82f6" font-size="10" font-family="monospace">Z</text></svg>' +
      '<div class="cg-status"><span class="cg-lvl">Lvl_RVR_Demo</span><span class="cg-hint">Drag to orbit</span></div>' +
      '<div class="cg-nodehost"></div>' +
    '</div>' +
    '<div class="cg-enc"></div>' +
    '<div class="cg-caption"></div>' +
    '<pre class="cg-code" hidden><code></code></pre>';

  var nodeHost = stage.querySelector('.cg-nodehost');
  var encEl = stage.querySelector('.cg-enc');
  var capEl = stage.querySelector('.cg-caption');
  var codeEl = stage.querySelector('.cg-code');

  function render(t) {
    var pinsHtml = t.pins.map(function (p) {
      var connected = !!p[3];
      var wrap = typeof p[2] === 'string' && p[2].length > 12 && p[0].length > 12;
      return '<div class="cg-row' + (wrap ? ' cg-wrap' : '') + '">' + pinDot(p[1], connected) +
        '<span class="cg-pinname">' + esc(p[0]) + '</span>' + pinValue(p[1], p[2]) + '</div>';
    }).join('');
    nodeHost.innerHTML = '' +
      '<div class="cg-node cg-fn">' +
        '<div class="cg-head cg-head-fn"><span class="cg-f">f</span>' + esc(t.fn) + '<span class="cg-target">Target is Runtime Video Recorder &middot; ' + esc(t.trigger) + '</span></div>' +
        '<div class="cg-body">' + pinsHtml + '</div>' +
      '</div>';

    encEl.innerHTML = '<span class="cg-enc-label">H.264, native encoder:</span>' + PLATFORMS.map(function (pl) {
      var on = t.platforms.indexOf(pl.id) !== -1;
      return '<span class="cg-encchip' + (on ? ' on' : '') + '"><span class="cg-led"></span>' + pl.name + ' <em>' + pl.api + '</em></span>';
    }).join('') + '<span class="cg-enc-note">No FFmpeg. No extra DLLs.</span>';

    capEl.innerHTML = '' +
      '<div><h3>' + esc(t.title) + '</h3><p>' + esc(t.body) + '</p>' +
      '<p class="cg-who">Who uses it: ' + esc(t.who) + '</p></div>' +
      '<div class="cg-actions">' +
      '<button type="button" class="cg-codebtn" aria-expanded="false">Show C++</button>' +
      '<a class="cg-doclink" href="' + DOCS + t.doc[0] + '">' + esc(t.doc[1]) + ' &rarr;</a>' +
      '</div>';
    codeEl.querySelector('code').textContent = t.cpp.join('\n');
    codeEl.hidden = true;
    capEl.querySelector('.cg-codebtn').addEventListener('click', function () {
      codeEl.hidden = !codeEl.hidden;
      this.textContent = codeEl.hidden ? 'Show C++' : 'Hide C++';
      this.setAttribute('aria-expanded', String(!codeEl.hidden));
    });

    window.__cgTab = t.id;
    window.dispatchEvent(new CustomEvent('cg:tab', { detail: { id: t.id } }));
  }

  // ---------- tabs ----------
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

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cg-tab]');
    if (a) select(a.getAttribute('data-cg-tab'), true);
  });

  var fromHash = (location.hash.match(/^#capture-graph-(\w+)/) || [])[1];
  select(fromHash || 'gameplay', false);
})();
