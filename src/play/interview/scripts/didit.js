export default {
  company: 'didit', name: 'Didit', color: '#2954cc', room: 'glass', gift: 'cap',
  role: { title: 'Product Engineer', team: 'Product, Barcelona or San Francisco', url: 'https://didit.jobs.personio.com/job/2923935', seen: '2026-12-28' },
  people: {
    a: { name: 'Nicandro Quillén', title: 'Co-founder & CEO', invented: true, voice: { gender: 'm', age: 27, mood: 'friendly, fast, likes a concrete example' } },
    b: { name: 'Evandro Quillén', title: 'Co-founder & CTO', invented: true, voice: { gender: 'm', age: 27, mood: 'measured, dry, pauses before a question' } },
  },
  posters: ['One person, one decision', 'Pending is not a no', 'Measure the whole trip'], boardTitle: 'The last train',
  goals: [{ text: 'Hear the rider’s story', flag: 'rider' }, { text: 'Find the false rejection', flag: 'pending' }, { text: 'Prove the fix works', flag: 'pilot' }],
  hints: [
    { id: 'ticket', where: 'desk', text: 'A rider wrote: “I took the photo six times. The kiosk never told me it was waiting.”' },
    { id: 'clock', where: 'demo', text: 'The phone can return to the rental app before the check finishes. The test clock lets you swap the order.' },
    { id: 'counter', where: 'poster', text: 'The rental company counts bikes unlocked, not photos taken.' },
  ],
  start: 'hello', pass: { total: 56, floor: 36 },
  nodes: {
    hello: { who: 'a', say: 'Welcome to Didit. Yes, we’re identical twins. Yes, we started an identity company. Today the problem is a woman stuck outside Sants station.', do: 'stand shake', shot: 'wide', then: 'brief' },
    brief: { who: 'a', say: 'Tirza rents a bike after the last train. Her app says “Verification failed”. The rental shop sees “Approved”. You own this from the first call to release. Where do you start?', do: 'sit lean', shot: 'two', options: [
      { text: 'Ask Tirza to walk me through it and match her timeline to the shop’s.', tone: 'honest', sets: 'rider', add: { fit: 8, craft: 4 }, then: 'walk' },
      { text: 'Change the message to “Please try again”.', tone: 'safe', add: { fit: -6, craft: -3 }, then: 'repeat' },
      { text: 'Six photos in one trip? Ask what she saw after the first.', tone: 'bold', secret: 'ticket', sets: 'rider', add: { fit: 8, nerve: 6 }, then: 'walk' }] },
    repeat: { who: 'a', say: 'She tried six times. Now she thinks it’s her face. Let’s see what the app actually did.', do: 'frown', shot: 'them', then: 'trace' },
    walk: { who: 'a', say: 'She took the photo, switched back and saw red straight away. The shop got its green tick four seconds later.', do: 'nod', shot: 'them', then: 'trace' },
    trace: { who: 'b', say: 'Here’s our fictional rental app. Which line makes a decision it can’t support?', do: 'point', shot: 'screen', task: {
      kind: 'spot', ask: 'Find the first wrong step.', lines: ['23:01:00   Photo submitted', '23:01:01   App resumes · pending', '23:01:01   Pending → show failed', '23:01:05   Final decision · approved'], right: 2, near: [1],
      good: { sets: 'pending', add: { craft: 11, nerve: 4 }, then: 'found' }, ok: { add: { craft: 2 }, then: 'missed' }, bad: { add: { craft: -7 }, then: 'missed' } } },
    found: { who: 'b', say: 'Right. Somewhere between our service and the screen, “not yet” became “no”.', do: 'nod', shot: 'them', then: 'design' },
    missed: { who: 'b', say: 'Resuming the app is fine. It’s the next line. Pending means we don’t have an answer yet.', do: 'point', shot: 'two', then: 'design' },
    design: { who: 'b', say: 'Sketch the screen you’d ship tonight. Tirza needs to know if she can leave the station.', do: 'write', shot: 'board', options: [
      { text: 'Show a countdown. After five seconds call it a failure.', tone: 'safe', add: { craft: -5, fit: -4 }, then: 'late' },
      { text: 'Show “Still checking”. Keep her place and update on the final result.', tone: 'honest', add: { craft: 6, fit: 6 }, then: 'late' },
      { text: 'Ask for another selfie while we wait.', tone: 'bluff', add: { craft: -4, fit: -7 }, then: 'late' }] },
    late: { who: 'b', say: 'It works on my phone. What might still break on Tirza’s?', do: 'phone', shot: 'over', options: [
      { text: 'Test leaving and returning on a slow connection. Check the same rental.', tone: 'honest', add: { craft: 7, nerve: 5 }, then: 'ship' },
      { text: 'It worked here. Let the shop call us if anything changes.', tone: 'bluff', add: { nerve: -6, fit: -4 }, then: 'ship' },
      { text: 'Use the test clock. Finish before and after the app resumes.', tone: 'bold', secret: 'clock', add: { craft: 9, nerve: 5 }, then: 'ship' }] },
    ship: { who: 'a', say: 'The rental company wants this at every station by morning. What will convince you it’s ready?', do: 'lean', shot: 'them', options: [
      { text: 'Pilot at Sants. Track retries and wrong outcomes. Roll back on errors.', tone: 'honest', sets: 'pilot', add: { nerve: 7, fit: 5 }, then: 'end' },
      { text: 'Count successful photo uploads across Barcelona.', tone: 'safe', add: { craft: -5, nerve: -4 }, then: 'end' },
      { text: 'Compare approved riders getting bikes at Sants and a control station.', tone: 'bold', secret: 'counter', sets: 'pilot', add: { fit: 7, nerve: 7 }, then: 'end' }] },
    hired: { who: 'a', say: 'Tirza sent a photo. Of her bike, for a change. Come build the next release with us.', do: 'laugh stand shake', shot: 'two' },
    craft: { who: 'b', say: 'Not yet. Trace the decision all the way to what Tirza sees.', do: 'think', shot: 'them' },
    fit: { who: 'a', say: 'Not this time. Talk to the person standing outside before redesigning the screen.', do: 'lean', shot: 'them' },
    nerve: { who: 'b', say: 'Not yet. Pick a small release you can stand behind and tell us when to stop it.', do: 'nod', shot: 'them' },
  },
  ends: { hired: [{ then: 'hired' }], failed: [
    { low: 'craft', then: 'craft', why: 'Separate a pending check from a final decision.' },
    { low: 'fit', then: 'fit', why: 'Watch a rider use the app before deciding on a fix.' },
    { low: 'nerve', then: 'nerve', why: 'Own the release and choose a rollback signal.' }] },
  dream: { start: 'scope', pass: { total: 60 }, nodes: {
    scope: { who: 'b', say: 'A customer offers a folder of riders’ selfies to help reproduce a bug. What do you ask for instead?', do: 'lean', shot: 'them', options: [
      { text: 'A test session and a timeline with personal details removed.', tone: 'honest', add: { craft: 6, fit: 7 }, then: 'hello' },
      { text: 'Just the last ten photos. I’ll delete them later.', tone: 'safe', add: { fit: -8, craft: -4 }, then: 'hello' }] },
  } },
};
