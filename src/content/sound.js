// The Sound unit. Lessons are plain data: to change the words, edit this file.
//
// unit:    { id, order, title, description, lessons }
// lesson:  { id, title, icon, color, minutes, description, goals, steps }   (soon: true = not built yet)
// step:    { id, title, body (HTML), tasks, question(s), after, view, scene, controls }
//   view      'sim' (the 3D scene), 'tube' (dots with their graph) or 'none' (just the words)
//   scene     what the 3D scene is set to when the step opens (see window.sim.set in explore.html)
//   controls  which buttons show under the scene: clap, tone, freeze, particles, bubble, speed
//   tasks     [{ id, text, on, is?, needs? }]: ticked off when the scene reports the event `on`
//             (and its detail matches `is`, and the task named in `needs` is already done)
//   questions choice, write, fill or drag: see questions.js. `predict: true` = a guess, with no right or wrong yet

const HIGH = [0, 15, 7];     // looking down on the flat slice
const CLOSE = [0, 7.5, 5];

const whatIsSound = {
  id: 'what-is-sound',
  title: 'What is sound?',
  icon: '👏',
  color: 'orange',
  minutes: 45,
  description: 'Clap your hands and follow the sound through the air. Find out what moves, what stays put, and what a sound wave looks like.',
  goals: [
    'Explain how sound gets from one place to another',
    'Describe how air particles move when a sound passes',
    'Find the compressions and rarefactions in a sound wave',
    'Read a graph of a sound wave',
  ],
  steps: [
    {
      id: 'predict',
      title: 'How does a clap reach you?',
      body: `<p>Someone claps outside the school. Red is standing a few steps away and hears it.</p>
        <p>But nothing you can see flew from the hands to Red. So how did the sound get there?</p>`,
      scene: { source: 'person', mode: 'horizontal', particles: false, bubble: false, listeners: ['Red'], camera: [-2.5, 2.2, 9.6] },
      controls: ['clap'],
      tasks: [{ id: 'clap', text: 'Press <b>Clap</b> and watch the scene.', on: 'clap' }],
      questions: [{
        id: 'guess', predict: true,
        prompt: 'What do you think happens? Make your best guess.',
        choices: [
          { text: 'Air near the hands flies all the way to Red’s ears.' },
          { text: 'Air near the hands pushes the air next to it, and that push gets passed along.' },
          { text: 'Sound goes straight to Red. The air has nothing to do with it.' },
        ],
        after: 'Good. Hold on to that guess. You’ll test it in a few minutes.',
      }, {
        id: 'guess-why', type: 'write', min: 10,
        prompt: 'Why do you think that? Explain your guess.',
        look: ['say what you think moves from the hands to Red?', 'give a reason, or something you’ve noticed in real life?'],
      }],
    },
    {
      id: 'particles',
      title: 'Air is full of particles',
      body: `<p>Air looks like nothing, but it’s made of tiny <b>particles</b>. They are everywhere around you, and they’re always jiggling.</p>
        <p>Real air particles are far too small to see. In this model, each dot stands for a huge number of them. You’re looking down on one thin, flat slice of the air, so you can see what’s going on.</p>`,
      scene: { source: 'person', mode: 'horizontal', particles: false, bubble: false, listeners: [], camera: HIGH },
      controls: ['particles'],
      tasks: [{ id: 'on', text: 'Turn on <b>Air particles</b>.', on: 'particles', is: true }],
      questions: [{
        id: 'even',
        prompt: 'Nobody has clapped yet. How are the particles spread out?',
        choices: [
          { text: 'They’re crowded around the person.', why: 'Look close to the person, then far away. Is there really a difference?' },
          { text: 'They’re in rings, like a target.', why: 'You might see rings later. Look at the dots right now, before any clap.' },
          { text: 'They’re spread out about evenly.', ok: true, why: 'Yes. When it’s quiet, the air is spread out evenly. Sound is what changes that.' },
        ],
      }],
    },
    {
      id: 'push',
      title: 'A clap pushes the air',
      body: `<p>When hands come together, they push the particles around them. Those particles bump into the next ones, which bump into the next ones, and so on.</p>
        <p>A push that travels through the air like this is called a <b>sound wave</b>.</p>
        <p class="aside">Real sound is fast: about 343 meters every second. We slowed it down a lot so you can watch it.</p>`,
      scene: { source: 'person', mode: 'horizontal', particles: true, bubble: false, listeners: [], camera: HIGH, speed: 0.6 },
      controls: ['clap', 'freeze', 'speed'],
      tasks: [
        { id: 'clap', text: 'Press <b>Clap</b> and watch the dots.', on: 'clap' },
        { id: 'freeze', text: 'Clap again, then press <b>Freeze</b> while the wave is moving.', on: 'freeze', needs: 'clap' },
      ],
      questions: [{
        id: 'ring',
        prompt: 'What do you see moving away from the hands?',
        choices: [
          { text: 'A ring where the particles are squeezed close together', ok: true, why: 'Right. The clap squeezed the air by the hands, and that squeeze travels outward.' },
          { text: 'A pile of new air made by the clap', why: 'Clapping doesn’t make air. Those dots were already there. What changed about them?' },
          { text: 'A ring with no particles in it', why: 'Freeze the wave and look at the ring that leads the way. Are there fewer dots there, or more?' },
        ],
      }, {
        id: 'push-words', type: 'fill',
        prompt: 'Finish the explanation.',
        bank: ['bump', 'disappear', 'sound wave', 'squeezes'],
        text: 'A clap [[0]] the particles near the hands close together. Those particles [[1]] into the ones next to them, and the push gets passed along. A push that travels through the air like this is called a [[2]].',
        blanks: [
          { accept: ['squeezes', 'squeeze', 'pushes'], hint: 'Freeze the wave just after a clap. What has happened to the space between the dots?' },
          { accept: ['bump', 'bumps', 'push'], hint: 'How does one particle pass the push to the next one?' },
          { accept: ['sound wave', 'wave', 'soundwave'], hint: 'Look for the bold words at the top of this step.' },
        ],
      }],
    },
    {
      id: 'follow',
      title: 'Follow one particle',
      body: `<p>The wave travels a long way. Do the particles travel with it? Pick one and find out.</p>
        <p>When you click a dot, it gets a color. A thin ring marks where it <b>started</b>.</p>`,
      scene: { source: 'person', mode: 'horizontal', particles: true, bubble: false, listeners: [], camera: CLOSE, speed: 0.6 },
      controls: ['clap', 'freeze', 'speed'],
      tasks: [
        { id: 'pick', text: 'Click a dot near the person to follow it.', on: 'pick' },
        { id: 'pass', text: 'Press <b>Clap</b> and watch your dot until the whole wave has gone past it.', on: 'passed', needs: 'pick' },
      ],
      questions: [{
        id: 'dot',
        prompt: 'What did your dot do?',
        choices: [
          { text: 'It rode the wave out to the edge.', why: 'Check the thin ring that marks where your dot started. How far away is the dot now?' },
          { text: 'It moved a little, then came back to where it started.', ok: true, why: 'Exactly. The wave keeps going, but each particle only moves a little and comes back.' },
          { text: 'It never moved.', why: 'Clap again and look closely just as the wave reaches your dot.' },
        ],
      }, {
        id: 'dot-why', type: 'write', min: 15,
        prompt: 'Your dot ended up back where it started, but the wave kept going. How can a wave travel so far when the particles don’t?',
        look: ['say what each particle does?', 'say what gets passed along?', 'use what you saw your own dot do?'],
      }],
      recall: { step: 'predict', question: 'guess', right: 1,
        yes: 'You had it from the start: the push gets passed along, and the air itself stays put.',
        no: 'Now you’ve seen what really happens. The push gets passed from particle to particle, and the air itself stays put.' },
      after: `<p class="aside">It’s like the wave at a stadium. The wave goes all the way around, but everyone stays at their own seat.</p>`,
    },
    {
      id: 'parts',
      title: 'Squeezed and spread out',
      body: `<p>One clap makes one wave. A speaker keeps moving out and in, so it makes one wave after another. That makes the two parts of a sound wave easy to see:</p>
        <dl class="words">
          <div class="w-comp"><dt>Compression</dt><dd>Particles are squeezed <b>close together</b>.</dd></div>
          <div class="w-rare"><dt>Rarefaction</dt><dd>Particles are spread <b>far apart</b>. It’s also called decompression.</dd></div>
        </dl>`,
      scene: { source: 'speaker', mode: 'horizontal', particles: true, bubble: false, listeners: [], camera: HIGH, speed: 0.6, probe: true },
      controls: ['tone', 'freeze'],
      tasks: [
        { id: 'tone', text: 'Press <b>Play tone</b>. Let the waves spread out.', on: 'tone', is: true },
        { id: 'freeze', text: 'Press <b>Freeze</b>.', on: 'freeze', needs: 'tone' },
        { id: 'comp', text: 'Click on a <b>compression</b>.', on: 'band', is: 'compression', needs: 'freeze' },
        { id: 'rare', text: 'Click on a <b>rarefaction</b>.', on: 'band', is: 'rarefaction', needs: 'freeze' },
      ],
      questions: [{
        id: 'sort', type: 'drag',
        prompt: 'Drag each card to where it belongs.',
        bins: ['Compression', 'Rarefaction'],
        tiles: [
          { text: 'Particles far apart', bin: 1 },
          { text: 'Speaker cone pushes out', bin: 0 },
          { text: 'Particles close together', bin: 0 },
          { text: 'Also called decompression', bin: 1 },
          { text: 'Speaker cone pulls back', bin: 1 },
          { text: 'The crowded rings', bin: 0 },
        ],
        hint: 'Watch the speaker cone and the air right in front of it.',
        done: 'All sorted. Pushing out squeezes the air, and pulling back spreads it apart.',
      }, {
        id: 'walk', type: 'write', min: 15,
        prompt: 'Imagine walking from the speaker straight out to the edge of the scene while the wave is frozen. Describe how the air changes as you go.',
        look: ['use the words compression and rarefaction?', 'say what comes right after each compression?', 'say whether the pattern repeats?'],
      }],
    },
    {
      id: 'directions',
      title: 'Sound goes every way',
      body: `<p>So far you’ve seen flat slices of the air. The real wave isn’t flat. Here, each <b>bubble</b> shows where a compression is.</p>
        <p>Six listeners are standing around the clapper, some near and some far.</p>`,
      scene: { source: 'person', mode: 'volume', particles: false, bubble: true, listeners: ['Red', 'Purple', 'Teal', 'Blue', 'Pink', 'Green'], camera: [3, 13.5, 17.2], speed: 0.6 },
      controls: ['clap', 'freeze', 'speed'],
      tasks: [
        { id: 'clap', text: 'Press <b>Clap</b> and watch the bubble grow.', on: 'clap' },
        { id: 'orbit', text: '<b>Drag</b> the scene to see the bubble from another side.', on: 'orbit' },
      ],
      questions: [{
        id: 'who',
        prompt: 'Who will hear the clap?',
        choices: [
          { text: 'Only the people the clapper is facing', why: 'Drag around to the back and clap again. Does the bubble grow that way too?' },
          { text: 'Everyone, all at the same moment', why: 'Everyone does hear it, but watch who the bubble touches first.' },
          { text: 'Everyone, starting with the closest person', ok: true, why: 'Right. The wave spreads out in every direction, so it reaches the closest person first.' },
        ],
      }, {
        id: 'order', type: 'drag', one: true,
        prompt: 'Who hears the clap first? Put these four in order.',
        bins: ['1st', '2nd', '3rd', '4th'],
        tiles: [{ text: 'Blue', bin: 2 }, { text: 'Purple', bin: 1 }, { text: 'Green', bin: 3 }, { text: 'Red', bin: 0 }],
        hint: 'Slow the wave down, clap again, and freeze it when the bubble reaches someone.',
        done: 'That’s the order. The farther away you are, the longer the sound takes to reach you.',
      }],
    },
    {
      id: 'graph',
      title: 'Drawing a sound wave',
      view: 'tube',
      body: `<p>You’ve probably seen sound drawn as a wavy line. Here’s what that line means.</p>
        <p>The top picture is a tube of air with a sound going through it. The line below shows how crowded the particles are <b>at each spot</b>.</p>
        <p class="aside">One dot is orange so you can follow it. It moves side to side, never up and down.</p>`,
      controls: ['freeze'],
      tasks: [
        { id: 'freeze', text: 'Press <b>Freeze</b>.', on: 'freeze' },
        { id: 'high', text: 'Slide the marker to a <b>compression</b>.', on: 'probe', is: 'high', needs: 'freeze' },
        { id: 'low', text: 'Slide the marker to a <b>rarefaction</b>.', on: 'probe', is: 'low', needs: 'freeze' },
      ],
      questions: [{
        id: 'points', type: 'drag', one: true, figure: 'points',
        prompt: 'What is the air like at each point on this graph?',
        bins: ['Point A', 'Point B', 'Point C'],
        tiles: [{ text: 'Spread apart', bin: 2 }, { text: 'Squeezed together', bin: 0 }, { text: 'Normal', bin: 1 }],
        hint: 'Slide the marker to a high point, a low point, and the dashed line. What does the label say?',
        done: 'Yes. High points are compressions, low points are rarefactions, and the dashed line is normal air.',
      }, {
        id: 'line-why', type: 'write', min: 15,
        prompt: 'The line goes up and down, but the orange dot only moves side to side. So what does the line really show?',
        look: ['say what a high point means?', 'say what a low point means?', 'explain why the line isn’t a picture of the dot’s path?'],
      }],
    },
    {
      id: 'check',
      title: 'Show what you know',
      view: 'none',
      quiz: true,
      body: `<p>Six questions: three the app checks, and three to answer in your own words.</p>`,
      questions: [
        {
          id: 'drum-words', type: 'fill',
          prompt: 'Someone hits a drum. Fill in what happens.',
          text: 'The drumhead moves out and squeezes the air next to it. That makes a [[0]]. Then the drumhead moves back in, and the air spreads apart. That makes a [[1]]. The sound travels all the way to you, but the air [[2]] only move back and forth.',
          blanks: [
            { accept: ['compression'], hint: 'What’s the word for air that is squeezed together?' },
            { accept: ['rarefaction', 'decompression'], hint: 'What’s the word for air that is spread apart?' },
            { accept: ['particles', 'particle', 'molecules'], hint: 'What is air made of?' },
          ],
        },
        {
          id: 'strip', figure: 'strip',
          prompt: 'This is a sound wave moving through air. Which letter marks a rarefaction?',
          choices: [
            { text: 'A', why: 'The particles at A are packed close together. That’s a compression.' },
            { text: 'B', ok: true, why: 'Yes. The particles at B are far apart.' },
            { text: 'C', why: 'The particles at C are packed close together. That’s a compression.' },
          ],
        },
        {
          id: 'moon-why', type: 'write', min: 15,
          prompt: 'There’s no air on the Moon. An astronaut drops a hammer on a rock. Could another astronaut hear it through the space between them? Explain why or why not.',
          look: ['answer yes or no?', 'say what sound needs to travel?', 'say what’s missing on the Moon?'],
        },
        {
          id: 'dust',
          prompt: 'A speck of dust floats in the air between you and a speaker. The speaker plays a steady sound. What does the speck do?',
          choices: [
            { text: 'It gets blown across the room to you.', why: 'Remember the dot you followed. Did it end up far from where it started?' },
            { text: 'It floats up and down like a boat.', why: 'The wavy line is a graph, not a path. Which way did the orange dot move?' },
            { text: 'It moves back and forth, close to the same spot.', ok: true, why: 'Right. It moves with the air around it: toward you, then back again.' },
          ],
        },
        {
          id: 'quiet-room', type: 'write', min: 15,
          prompt: 'The graph of the air in a room is a flat line. Then someone claps. Describe how the air was before, and how the graph and the air change.',
          look: ['say how the particles were spread out before the clap?', 'say what the graph looks like as the wave goes by?', 'use the words compression and rarefaction?'],
        },
        {
          id: 'friend', type: 'write', min: 20,
          prompt: 'A friend says, “When I talk, air flies out of my mouth and into your ear.” What would you tell them?',
          look: ['say which part of their idea is wrong?', 'explain what really travels to your ear?', 'use the words particles and compression?'],
        },
      ],
    },
  ],
};

export const units = [{
  id: 'sound',
  order: 1,
  icon: '🔊',
  title: 'Sound',
  description: 'What sound is, how it moves, and why it changes.',
  lessons: [
    whatIsSound,
    { id: 'wave-characteristics', title: 'Wave characteristics', icon: '🎚️', color: 'blue', soon: true,
      description: 'Change the amplitude and frequency of a wave, and hear what each one does.' },
    { id: 'doppler', title: 'The Doppler effect', icon: '🚒', color: 'violet', soon: true,
      description: 'Why a siren sounds different after the fire truck goes by.' },
  ],
}];
