export default {
  company: 'remotely', name: 'Remotely', color: '#24364f', room: 'glass', gift: 'mug',
  role: { title: 'AI Engineer (practice)', team: 'Forward Deployed Engineering', url: 'https://www.remotely.works/deploy-ai', seen: '2026-12-26' },
  people: {
    a: { name: 'Leandro Valdeluna', title: 'Co-founder & CTO', invented: true, voice: { gender: 'm', age: 38, mood: 'warm, direct, asks who gets to decide' } },
    b: { name: 'Anselmo Pietramora', title: 'AI Engineer', invented: true, voice: { gender: 'm', age: 29, mood: 'curious, dry, enjoys breaking his own demo' } },
  },
  receptionist: { gender: 'f', name: 'Iloria' },
  posters: ['Drafts only', 'Ask about the range', 'Who has the keys?'], boardTitle: 'Breakfast for 12',
  goals: [{ text: 'Get Maruxa the full pay range', flag: 'range' }, { text: 'Find the extra 132 croissants', flag: 'dozen' }, { text: 'Let the team run the fix', flag: 'keys' }],
  hints: [
    { id: 'offer', where: 'desk', text: 'Iloria hands you two envelopes. “This one is the engineer’s offer. That one is our fee. Different envelopes for a reason.”' },
    { id: 'units', where: 'demo', text: 'You type “one dozen” into the demo. The preview says 12. The kitchen printer keeps going until it runs out of paper.' },
    { id: 'switch', where: 'poster', text: 'The bakery has a red “Drafts only” button. Taped above it: a croissant. In case of emergency, break pastry.' },
  ],
  start: 'hello', pass: { total: 62, floor: 36 },
  nodes: {
    hello: { who: 'a', say: 'Welcome to Remotely. We help developers in Latin America and Europe land better-paid jobs with US companies. Today, you’re helping someone else get hired first.', do: 'stand shake', shot: 'wide', then: 'offer' },
    offer: { who: 'a', say: 'Maruxa’s a developer in Córdoba, Argentina. She wants $6k a month. A New York bakery software startup can pay $6k–$8k. What do you tell her?', do: 'sit lean', shot: 'them', options: [
      { text: 'They can meet your target. Shall I lock in $6k?', tone: 'safe', add: { fit: -5, nerve: -3 }, then: 'ceiling' },
      { text: 'The range is $6k–$8k. What would make you switch?', tone: 'honest', add: { fit: 7, nerve: 4 }, sets: 'range', then: 'deal' },
      { text: 'I can get you $8k. Consider it done.', tone: 'bluff', add: { nerve: 3, fit: -6 }, then: 'promise' },
      { text: 'It’s $6k–$8k, all yours. Our fee is separate.', say: 'You negotiate directly with them. The full $6k to $8k range is salary. They pay our fee separately.', tone: 'bold', secret: 'offer', add: { fit: 8, nerve: 6 }, sets: 'range', then: 'deal' }] },
    ceiling: { who: 'a', say: 'You just turned her floor into a ceiling. I’d show her the whole range. Let her make the case for more.', do: 'think', shot: 'them', then: 'join' },
    promise: { who: 'a', say: 'I like your confidence. The person who signs the offer would like a word. Let’s get them on the call together.', do: 'laugh', shot: 'them', then: 'join' },
    deal: { who: 'a', say: 'She says, “I’d like to own the product, not just close tickets.” Good. Let her tell them about the ordering system she built.', do: 'nod', shot: 'them', then: 'join' },
    join: { who: 'b', say: 'Maruxa asked about the range herself and landed $7k a month. Now you and I are her forward-deployed engineers. We’re building an AI order desk together.', says: [
      { needs: 'range', say: 'Maruxa negotiated $7,500 a month and joined the team. You and I are her forward-deployed engineers. We’re building an AI order desk together.' }], do: 'sit point', shot: 'them', then: 'bakery' },
    bakery: { who: 'b', say: 'We’re in Barcelona. Tirza’s in her bakery in Brooklyn, drowning in voice notes. She wants her mornings back. How do we spend our first hour with her?', do: 'lean', shot: 'them', options: [
      { text: 'Ask her to show us the counter during the rush.', tone: 'bold', add: { fit: 6, craft: 5 }, sets: 'counter', then: 'listen' },
      { text: 'Compare speech models on a few clear recordings.', tone: 'safe', add: { craft: 2, fit: -4 }, then: 'demo' },
      { text: 'Order breakfast by voice note. Follow it to the oven.', tone: 'funny', add: { craft: 5, nerve: 5 }, sets: 'breakfast', then: 'listen' },
      { text: 'Put the preview and the kitchen ticket side by side.', tone: 'honest', secret: 'units', add: { craft: 8, fit: 5 }, then: 'listen' }] },
    listen: { who: 'b', say: 'Tirza plays a message, then shows us the kitchen ticket. The customer sounds hungry. Not quite this hungry.', says: [
      { needs: 'breakfast', say: 'I ordered a dozen croissants for the team. Tirza just called to ask if we’re feeding the whole of Norrsken.' },
      { needs: 'counter', say: 'Tirza turns her camera. “Forget the oven. Watch what happens between my phone and that printer.”' }], do: 'laugh', shot: 'them', then: 'trace' },
    demo: { who: 'b', say: 'All three got the words right. Tirza still wants to know why she’s going to need a bigger oven.', do: 'think', shot: 'them', then: 'trace' },
    trace: { who: 'b', say: 'One dozen croissants. Our test kitchen got a ticket for 144. Where does the order first go wrong?', do: 'point', shot: 'screen', task: {
      kind: 'spot', ask: 'Pick the first wrong line.', lines: ['Audio    “One dozen croissants”', 'AI       1 dozen', 'Adapter  12 dozen', 'Printer  144 croissants'], right: 2, near: [3],
      good: { add: { craft: 11, nerve: 3 }, sets: 'dozen', then: 'caught' }, ok: { add: { craft: 2 }, then: 'printer' }, bad: { add: { craft: -7, nerve: -2 }, then: 'missed' } } },
    caught: { who: 'b', say: 'Exactly. We changed the number and kept the unit. The printer did the maths. I owe the model an apology.', do: 'nod', shot: 'them', then: 'fix' },
    printer: { who: 'b', say: 'The printer’s innocent. Twelve dozen really is 144. One line earlier, the adapter changed “one” to “twelve” but kept “dozen”.', do: 'point', shot: 'two', then: 'fix' },
    missed: { who: 'b', say: 'The AI heard her perfectly. Our adapter turned one dozen into twelve dozen. Very good news for the butter supplier.', do: 'lean', shot: 'them', then: 'fix' },
    fix: { who: 'a', say: 'Maruxa fixes the conversion. Tirza’s next message is “same as last Friday, but half”. What can we safely put in her hands today?', do: 'lean', shot: 'over', options: [
      { text: 'Print automatically if the AI is 95% sure.', tone: 'safe', add: { craft: -5, fit: -3 }, then: 'pilot' },
      { text: 'Show Friday’s order and the draft. Tirza confirms both.', tone: 'honest', add: { craft: 7, fit: 5 }, sets: 'draft', then: 'pilot' },
      { text: 'Run beside Tirza. Compare tickets and time saved.', tone: 'bold', add: { craft: 6, nerve: 4 }, sets: 'shadow', then: 'pilot' }] },
    pilot: { who: 'b', say: 'The AI was 99% sure. Tirza meant half the usual quantity, not half the usual price. We kept a human check for the pilot.', says: [
      { needs: 'draft', say: 'She taps the original. “Half the croissants. Same number of coffees.” That confirmation just earned its place on the screen.' },
      { needs: 'shadow', say: 'You saved Tirza 23 minutes. You also caught six wrong orders. She wants the time back and a say in what gets printed.' }], do: 'write', shot: 'two', then: 'rush' },
    rush: { who: 'b', say: 'Friday, 7:01. The same ticket just printed twice. Tirza’s on the phone. The second tray is going in. What do you say?', do: 'phone', shot: 'them', seconds: 18, late: 'silence', options: [
      { text: 'Hold tray two. Pause printing. I’ll check the queue.', tone: 'bold', add: { nerve: 7, fit: 5 }, sets: 'held', then: 'retry' },
      { text: 'Restart the printer. I’ll resend the order.', tone: 'safe', add: { craft: -6, nerve: -2 }, then: 'extra' },
      { text: 'Start a loyalty card. Every croissant comes with one free.', tone: 'funny', add: { nerve: 3, fit: -5 }, then: 'extra' },
      { text: 'Hit “Drafts only”. I’ll read back each order ID.', tone: 'honest', secret: 'switch', add: { fit: 6, nerve: 8 }, sets: 'held', then: 'retry' }] },
    silence: { who: 'b', say: 'I can hear the oven door closing. That’s a very expensive way to say “yes”.', do: 'phone', shot: 'two', then: 'extra' },
    extra: { who: 'b', say: 'The second tray went in. Tirza gave the extras to the night shift. Now she wants to know how we’ll stop a retry printing twice.', do: 'think', shot: 'them', then: 'keys' },
    retry: { who: 'b', say: 'Tray two is safe. We sent the same order ID twice after a timeout. Maruxa’s already written a test called “breakfast happens once”.', do: 'nod', shot: 'them', then: 'keys' },
    keys: { who: 'a', say: 'Monday we step away. Maruxa says the fix is ready. How do you know the team can run this without us?', do: 'lean', shot: 'them', options: [
      { text: 'Record a walkthrough. Leave them my number.', tone: 'honest', add: { fit: 2, craft: -2 }, then: 'ask' },
      { text: 'Replay the same order twice. Maruxa runs it, Tirza counts tickets.', tone: 'bold', add: { craft: 6, fit: 5, nerve: 3 }, sets: 'keys', then: 'replay' },
      { text: 'Keep deploy access with us until the next incident.', tone: 'safe', add: { fit: -7, nerve: -2 }, then: 'ask' }] },
    replay: { who: 'b', say: 'Two requests. One ticket. Maruxa even made the printer say “nice try” on the second one.', do: 'laugh', shot: 'them', then: 'ask' },
    ask: { who: 'a', say: 'You’ve interviewed with us. Your turn to interview us.', do: 'coffee', shot: 'two', options: [
      { text: 'What did Maruxa get besides a raise?', tone: 'honest', add: { fit: 6, nerve: 3 }, then: 'owner' },
      { text: 'Which part would you build without AI?', tone: 'bold', add: { craft: 5, nerve: 5 }, then: 'rules' },
      { text: 'So who got the croissants?', tone: 'funny', add: { fit: 4, nerve: 1 }, then: 'pastry' }] },
    owner: { who: 'a', say: 'A seat at the product meeting. She’s the one who gets to tell the CEO why the kitchen needs a button more than it needs a chatbot.', do: 'nod', shot: 'them', then: 'end' },
    rules: { who: 'b', say: 'The bit that counts to twelve. I’m happy to put that in writing.', do: 'laugh', shot: 'them', then: 'end' },
    pastry: { who: 'b', say: 'The night shift. They’ve asked us to leave the bug in.', says: [{ needs: 'held', say: 'Nobody got extras. You stopped the second tray. A great day for engineering, a difficult one for me personally.' }], do: 'think', shot: 'them', then: 'end' },
    hired: { who: 'a', say: 'You’re in. First call on Monday is with Maruxa. She’s got a new customer for us.', says: [{ needs: ['range', 'dozen', 'keys'], say: 'You backed Maruxa, caught the bug and gave her the keys. She just asked if we could hire you. We’d like to.' }], do: 'stand shake', shot: 'two', then: 'mug' },
    mug: { who: 'b', say: 'Here’s your mug. I ordered a dozen for the team. If we get 144, you’re on call.', do: 'coffee', shot: 'them' },
    craft: { who: 'b', say: 'Not yet. Next time, follow one voice note all the way to the printer. I’ll bring the coffee.', do: 'nod', shot: 'them' },
    fit: { who: 'a', say: 'Not this time. Try again, and let Maruxa and Tirza make a few more of the calls.', do: 'lean', shot: 'them' },
    nerve: { who: 'b', say: 'Not yet. Give Tirza one thing she can do right now. You can debug after breakfast.', do: 'think', shot: 'them' },
  },
  ends: { hired: [{ then: 'hired' }], failed: [
    { low: 'craft', then: 'craft', why: 'Find where the order changes, then replay it to prove the fix.' },
    { low: 'fit', then: 'fit', why: 'Give the engineer and the baker a say in what happens next.' },
    { low: 'nerve', then: 'nerve', why: 'Make a clear call before the next tray goes in.' }] },
  dream: {
    start: 'chain', nodes: {
      chain: { who: 'b', say: 'Bonus round. One bakery in New York, one in Lisbon. Both send “six rolls for eight”. Your AI wants to schedule both deliveries for 08:00 in Barcelona. Ship it?', do: 'think', shot: 'them', options: [
        { text: 'Use each shop’s local time. Ask if eight means AM or PM.', tone: 'honest', add: { craft: 7, fit: 5 }, then: 'hello' },
        { text: 'Use the customer’s phone time zone for both.', tone: 'safe', add: { craft: -6, fit: -2 }, then: 'hello' },
        { text: 'Eight people or eight o’clock? Confirm before dispatch.', tone: 'bold', add: { craft: 7, nerve: 6 }, then: 'hello' }] },
    },
  },
};
