export default {
  company: 'melso', name: 'Melso', color: '#d13b32', room: 'loft', gift: 'mug',
  role: { title: 'Asesor fiscal', team: 'Tax and accounting, Barcelona (hybrid)', url: 'https://es.linkedin.com/jobs/view/asesor-fiscal-at-melso-yc-w27-4505984457', seen: '2026-12-28' },
  people: {
    a: { name: 'Aurelio Brisamar', title: 'Founder & CEO', invented: true, voice: { gender: 'm', age: 28, mood: 'warm, curious, gets straight to the numbers' } },
    b: { name: 'Ondina Puigneu', title: 'Tax adviser', invented: true, voice: { gender: 'f', age: 37, mood: 'precise, quietly amused' } },
  },
  posters: ['One invoice, one entry', 'Ask before filing', 'A receipt for every return'], boardTitle: 'The second oven',
  goals: [{ text: 'Stop the filing', flag: 'pause' }, { text: 'Find the extra €210', flag: 'tax' }, { text: 'Test the import rule', flag: 'test' }],
  hints: [
    { id: 'oven', where: 'desk', text: 'A postcard from Selimena: “The bakery is so small we had to take the door off to get our one oven inside.”' },
    { id: 'copy', where: 'demo', text: 'The same PDF arrived by email and through the old accountant’s export. Only the filenames differ.' },
    { id: 'series', where: 'poster', text: 'Two suppliers can both send invoice 42. A supplier can even have two numbering series.' },
  ],
  start: 'hello', pass: { total: 56, floor: 36 },
  nodes: {
    hello: { who: 'a', say: 'Welcome to Melso. It’s filing day. Selimena just moved her bakery to us. Our draft VAT return says she owes €210 less than her old adviser expected. She wants to file now.', do: 'stand shake', shot: 'wide', then: 'call' },
    call: { who: 'a', say: 'She’s on the phone. What do you tell her?', do: 'sit phone', shot: 'over', options: [
      { text: 'Good news! We saved you €210.', tone: 'bluff', add: { fit: -7, craft: -5 }, then: 'rush' },
      { text: 'I’ll hold the draft, compare the ledgers and call back at noon.', tone: 'honest', sets: 'pause', add: { fit: 7, nerve: 6 }, then: 'ledger' },
      { text: 'File the old figure. We can find the difference later.', tone: 'safe', add: { nerve: -5, craft: -4 }, then: 'rush' },
      { text: 'Before we file, did you buy one oven or two?', tone: 'bold', secret: 'oven', sets: 'pause', add: { nerve: 8, fit: 6 }, then: 'kitchen' }] },
    kitchen: { who: 'b', say: 'One. To fit a second one she’d have to bake on the pavement.', do: 'laugh', shot: 'two', then: 'ledger' },
    rush: { who: 'b', say: 'Neither total is evidence. I’ve stopped the submission. We have time to check the source documents.', do: 'frown', shot: 'them', then: 'ledger' },
    ledger: { who: 'b', say: 'One oven invoice: €1,000 plus €210 VAT. One payment. Which line first makes the draft wrong?', do: 'point', shot: 'screen', task: {
      kind: 'spot', ask: 'Find the first incorrect entry.', lines: ['Import: Forns A42 · VAT €210', 'Bank: payment €1,210 matched to A42', 'Email: Forns A42 · post another €210 VAT', 'Draft: oven VAT €420'], right: 2, near: [3],
      good: { sets: 'tax', add: { craft: 12, nerve: 3 }, then: 'proof' }, ok: { add: { craft: 2 }, then: 'trace' }, bad: { add: { craft: -8 }, then: 'trace' } } },
    trace: { who: 'b', say: 'The payment just settles the invoice. The email copy created a second purchase. That’s our €210.', do: 'write', shot: 'board', then: 'repair' },
    proof: { who: 'a', say: 'One oven, two entries. The tax engine did the maths correctly on the wrong books.', do: 'nod', shot: 'two', then: 'repair' },
    repair: { who: 'a', say: 'What do you change before we submit the Modelo 303?', do: 'lean', shot: 'them', options: [
      { text: 'Override the total in the return to match the old one.', tone: 'safe', add: { craft: -7 }, then: 'rule' },
      { text: 'Check the original, reverse the duplicate with a note and rerun the draft.', tone: 'honest', add: { craft: 7, fit: 5 }, then: 'rule' },
      { text: 'Link both copies to one entry and reconcile the corrected draft.', tone: 'bold', secret: 'copy', add: { craft: 8, nerve: 6 }, then: 'rule' }] },
    rule: { who: 'a', say: 'An engineer suggests ignoring any invoice number we’ve seen before. The next firm brings us 800 clients tomorrow. How do you test that rule?', do: 'coffee', shot: 'two', options: [
      { text: 'Import this file twice. One oven means we’re done.', tone: 'safe', add: { craft: -3, nerve: -3 }, then: 'trap' },
      { text: 'Replay copies and genuine purchases with the same number. Compare both.', tone: 'honest', sets: 'test', add: { craft: 7, nerve: 5 }, then: 'close' },
      { text: 'Test same number, different suppliers and series. Flag uncertain matches.', tone: 'bold', secret: 'series', sets: 'test', add: { craft: 9, nerve: 6 }, then: 'close' }] },
    trap: { who: 'b', say: 'We just lost a flour invoice. Different supplier, same number. Put both in the test set.', do: 'think', shot: 'them', then: 'close' },
    close: { who: 'b', say: 'It’s noon. The books agree and the return is ready for approval. Selimena asks if she’s been fined.', do: 'phone', shot: 'over', options: [
      { text: 'No fine. We counted the oven twice. Here’s the corrected draft for review.', tone: 'honest', add: { fit: 8, nerve: 5 }, then: 'end' },
      { text: 'It was a reconciliation issue in the ingestion pipeline.', tone: 'safe', add: { fit: -6 }, then: 'end' },
      { text: 'It’s all sorted. The return is already filed.', tone: 'bluff', add: { fit: -8, nerve: -4 }, then: 'end' }] },
    hired: { who: 'a', say: 'You found the second oven and you called back on time. I’d like you to review the next migration with us.', do: 'stand shake', shot: 'two' },
    craft: { who: 'b', say: 'Not yet. Walk the numbers from one invoice all the way to the return.', do: 'think', shot: 'them' },
    fit: { who: 'a', say: 'Not this time. The baker needs to understand the change before she approves it.', do: 'lean', shot: 'them' },
    nerve: { who: 'a', say: 'Not yet. It’s your call to hold a filing when the numbers don’t add up.', do: 'nod', shot: 'them' },
  },
  ends: { hired: [{ then: 'hired' }], failed: [
    { low: 'craft', then: 'craft', why: 'Reconcile the source documents before changing the return.' },
    { low: 'fit', then: 'fit', why: 'Explain what changed in the client’s own words.' },
    { low: 'nerve', then: 'nerve', why: 'Pause a doubtful filing and set a time to call back.' }] },
  dream: { start: 'handover', pass: { total: 60 }, nodes: {
    handover: { who: 'a', say: 'A firm sends its client list on Friday. Some returns are already filed. Who submits what on Monday?', do: 'lean', shot: 'them', options: [
      { text: 'Agree an owner per return and check filing receipts together.', tone: 'honest', add: { craft: 7, nerve: 6 }, then: 'hello' },
      { text: 'Start from scratch. Our software will catch any overlaps.', tone: 'bluff', add: { craft: -7, fit: -3 }, then: 'hello' }] },
  } },
};
