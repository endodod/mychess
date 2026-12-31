// Lesson content. Each line is "move: what the trainer says about it".
// `share: [line, plies]` reuses the first plies of an earlier line, so only new moves are written out.
// Goal marks: "c4f7" draws an arrow, "f7" lights a square, on the main line after `ply` half-moves.
const OPENINGS = [
{
  id: 'italian-game', name: 'Italian Game', side: 'w', eco: 'C50 to C59', start: true,
  tag: 'Aim a bishop at f7, castle fast and build the centre. The best first opening for White.',
  goals: [
    { t: 'Pressure f7', d: 'Only the king guards f7 at the start. Your bishop on c4 stares straight at it, so Black must be careful from move three.', ply: 5, m: 'c4f7 f7' },
    { t: 'Prepare d4', d: 'The small move c3 supports a later d4. If you get both pawns to e4 and d4, you control the middle of the board.', ply: 7, m: 'c3d4 d2d4 d4 e4' },
    { t: 'Swing the knight to the kingside', d: 'In slow lines the b1 knight travels d2, f1, g3. From there it eyes f5, right beside the black king.', ply: 19, m: 'd2f1 f1g3 g3f5' },
  ],
  slips: [
    ['Attacking too early', 'Moving Ng5 before Black has played Nf6 just lets the queen on d8 take your knight.'],
    ['Leaving e4 loose', 'Black’s knight on f6 hits e4. Defend it with d3 before you go on adventures.'],
  ],
  lines: [
    { n: 'Quiet main line', when: 'Black answers 3...Bc5', plan: 'Bring the d2 knight to f1 and g3, then play d4 when it is well supported.', m: `
e4: Take the centre and open the way for your bishop and queen.
e5: Black claims an equal share of the centre.
Nf3: Develop with a threat. The knight attacks the pawn on e5.
Nc6: Black defends e5 with a developing move.
Bc4: This is the Italian Game. The bishop points at f7, the weakest square near the black king.
Bc5: Black copies the idea and points at f2.
c3: A quiet move with a big plan. It prepares d4 and gives your bishop a retreat on c2.
Nf6: Black develops and attacks your e4 pawn.
d3: Protect e4 first. You can still play d4 later, once you are castled.
d6: Black supports e5 and frees the c8 bishop.
O-O: King to safety, rook into the game. Always a good trade for one move.
O-O: Black does the same.
Re1: The rook backs up e4, so d4 will be stronger when it comes.
a6: Black makes a hiding place for the bishop on a7.
Bb3: Step back before Black can hit the bishop with Na5 or b5. It still looks at f7.
Ba7: Black tucks the bishop away on the same diagonal.
h3: Stop a black piece landing on g4, where it would annoy your knight.
h6: Black does the same against Bg5.
Nbd2: Start the knight’s trip to f1 and g3. You have a safe king, a firm centre and a clear plan.` },
    { n: 'Open centre', when: 'You choose 5.d4 at once', share: [0, 8], plan: 'You have a lone pawn on d4 and more space. Use the open lines and keep pieces on.', m: `
d4: The direct way. You hit the bishop and open the centre.
exd4: Black has to take, or the centre rolls forward.
cxd4: Now you have the pair of pawns you wanted, and the bishop is attacked again.
Bb4+: The best answer. Black moves the bishop with check.
Bd2: Block with a developing move and offer a trade.
Bxd2+: Black accepts.
Nbxd2: Recapture with the knight. It also protects e4.
d5: Black must break your centre before it gets going.
exd5: Take, and leave the black knight standing in the middle.
Nxd5: The position is open and both sides have free pieces.
Qb3: Attack the knight on d5 and look at b7 and f7 behind it.
Nce7: Black holds d5 with the second knight.
O-O: Safe king first. Your rooks will take the open e and c files.
O-O: The opening is over. You have more space, Black has the solid d5 square.` },
    { n: 'Two Knights, 4.Ng5', when: 'Black answers 3...Nf6', share: [0, 5], plan: 'You are a pawn up but behind in development. Finish developing calmly and keep the pawn.', m: `
Nf6: The Two Knights Defence. Black attacks e4 and leaves f7 with one defender.
Ng5: Two pieces now attack f7. Black has only one good way to respond.
d5: Black blocks the bishop’s diagonal and gives a pawn for time.
exd5: Take the pawn. The bishop will soon see f7 again.
Na5: The correct reply. Black hits the bishop instead of taking back on d5.
Bb5+: Move the bishop with check so you lose no time.
c6: Black blocks and offers another pawn.
dxc6: Open things up while Black’s king is still in the middle.
bxc6: The bishop on b5 is attacked again.
Be2: A solid home for the bishop. It also guards g4 and h5.
h6: Black kicks the knight.
Nf3: Back to safety.
e4: Black gains more time by chasing it again.
Ne5: The knight lands on a strong central square. You are a pawn up, Black has quicker development.` },
    { n: 'Fried Liver attack', when: 'Black takes back with 5...Nxd5', share: [2, 9], plan: 'Pile up on the pinned knight on d5. Add d4 and castle, and the black king stays stuck in the open.', m: `
Nxd5: Very natural, and a serious mistake. Black’s king is about to be dragged out.
Nxf7: The famous sacrifice. The knight forks the queen and the rook.
Kxf7: Black has to take.
Qf3+: Check, and the queen also attacks the knight on d5.
Ke6: The only way to keep the knight. The king walks into the middle of the board.
Nc3: Attack the pinned knight a third time. Black is under heavy pressure for just one extra piece.` },
  ],
},
{
  id: 'ruy-lopez', name: 'Ruy Lopez', side: 'w', eco: 'C60 to C99',
  tag: 'Lean on the knight that guards e5. A lifelong opening with slow, lasting pressure.',
  goals: [
    { t: 'Question the e5 pawn', d: 'The bishop attacks the knight on c6, and that knight is what protects e5. The pressure is indirect but it never goes away.', ply: 5, m: 'b5c6 f3e5 e5' },
    { t: 'Build c3 and d4', d: 'As in the Italian, c3 prepares d4. Here your bishop is already safe on b3 or c2 behind the pawns.', ply: 17, m: 'c3d4 d2d4 d4' },
    { t: 'Keep the bishop alive', d: 'On b3 this bishop looks at f7. Later it often drops to c2, where it aims at h7.', ply: 17, m: 'b3f7 b3c2 f7' },
  ],
  slips: [
    ['Grabbing e5 too soon', 'After 3...a6 4.Bxc6 dxc6 5.Nxe5, Black plays Qd4 and wins the pawn back with a good game.'],
    ['Losing the bishop', 'If you play d4 too early, ideas with b5, Na5 and c4 can trap the bishop on b3. The move c3 gives it a way out.'],
  ],
  lines: [
    { n: 'Closed main line', when: 'Black builds with 3...a6 and 5...Be7', plan: 'Play d4, then bring the b1 knight round to f1 and g3 for kingside play.', m: `
e4: Take the centre and open lines.
e5: Black meets you in the middle.
Nf3: Attack e5 while developing.
Nc6: Black defends the pawn.
Bb5: The Ruy Lopez. You put pressure on the defender instead of the pawn.
a6: Black asks the bishop what it wants.
Ba4: Keep the tension. The bishop still watches c6.
Nf6: Black develops and attacks e4.
O-O: Castle and let Black take e4 if they dare. You will win the pawn back.
Be7: Black prepares to castle and blocks the e file.
Re1: Now e4 is truly protected, so Bxc6 followed by Nxe5 becomes a real threat.
b5: Black stops that threat by pushing the bishop away.
Bb3: The bishop moves to a fine diagonal towards f7.
d6: Black supports e5 firmly.
c3: Prepare d4 and open the c2 square for the bishop.
O-O: Black’s king is safe too.
h3: Stop Bg4 before you play d4. This is the starting point of thousands of master games.` },
    { n: 'Berlin Defence', when: 'Black answers 3...Nf6', share: [0, 5], plan: 'Use your extra space and open e file. Develop with Nc3 and Bf4.', m: `
Nf6: The Berlin. Black ignores the bishop and hits e4.
O-O: Castle. The e4 pawn is bait.
Nxe4: Black takes it.
Re1: The simple way. The rook attacks the knight, and e5 is next.
Nd6: The knight retreats and attacks your bishop.
Nxe5: Win the pawn back at once.
Be7: Black blocks the e file to protect the king.
Bf1: The bishop steps home. It is safe there and does not block anything.
Nxe5: Black trades a pair of knights.
Rxe5: Your rook is active in the middle.
O-O: Black castles.
d4: Take the centre. You have a little more space and an easy game.` },
    { n: 'Open variation', when: 'Black grabs e4 with 5...Nxe4', share: [0, 9], plan: 'Attack the d5 pawn and the knight on e4 with Nbd2, Bc2 and pressure on the d file.', m: `
Nxe4: Black takes the pawn and wants active pieces.
d4: Open the centre while the black king is still at home.
b5: Black first chases the bishop.
Bb3: Same good diagonal as before.
d5: Black supports the knight on e4.
dxe5: You have won the pawn back, and e5 takes squares away from Black.
Be6: Black protects d5.
c3: Keep the bishop safe with a retreat on c2. Next comes Nbd2 to challenge the knight.` },
  ],
},
{
  id: 'scotch-game', name: 'Scotch Game', side: 'w', eco: 'C44 to C45',
  tag: 'Open the centre on move three. Direct play with less theory to remember.',
  goals: [
    { t: 'Open the centre now', d: 'You play d4 at once and trade pawns. Your pieces get open lines from the start.', ply: 7, m: 'd4 c1h6 f1a6' },
    { t: 'Claim space with e5', d: 'After trading on c6 your pawn runs to e5 and drives the black knight away.', ply: 11, m: 'e4e5 e5f6 e5' },
    { t: 'Keep a strong knight on d4', d: 'If Black does not trade, support the knight. From d4 it reaches b5 and f5.', ply: 7, m: 'd4b5 d4f5 d4' },
  ],
  slips: [
    ['Forgetting d4 is attacked', 'After 4...Bc5 or 4...Qf6 your knight on d4 needs help. Be3 does the job.'],
    ['Bringing the queen out', 'Taking on d4 with the queen lets Black attack it with Nc6 and gain time.'],
  ],
  lines: [
    { n: 'Mieses variation', when: 'Black answers 4...Nf6', plan: 'Finish with Bb2, g3 and Bg2, and castle. The e5 pawn cramps Black.', m: `
e4: Start in the centre.
e5: Black does the same.
Nf3: Attack e5.
Nc6: Black defends.
d4: The Scotch. Strike in the centre immediately.
exd4: Black has little choice.
Nxd4: Recapture with a strong central knight.
Nf6: Black attacks e4.
Nxc6: Trade first, so that the next push comes with more force.
bxc6: Black takes towards the centre.
e5: Chase the knight.
Qe7: Black pins the e5 pawn against your king.
Qe2: Unpin and protect. The queen block looks odd but it is the standard move.
Nd5: The knight finds a central square.
c4: Hit it again.
Ba6: Black pins the c4 pawn against your queen.
b3: Protect c4 and open a diagonal for the other bishop. The game is sharp and you have more space.` },
    { n: 'Classical, 4...Bc5', when: 'Black attacks d4 with the bishop', share: [0, 7], plan: 'Kick the pieces with f3 and Nd2, then use your space in the centre.', m: `
Bc5: Black attacks your knight on d4.
Be3: Defend it and develop.
Qf6: Black attacks d4 again and looks at f2.
c3: A second firm defender for d4.
Nge7: Black develops while keeping the queen’s line open.
Bc4: An active square that watches f7.
Ne5: Black attacks the bishop.
Be2: Step back. The knight on e5 can be chased later with f4.
Qg6: The queen looks at e4 and g2.
O-O: Castle. Taking on e4 would lose time and open lines for you.
d6: Black finishes developing.
f3: Lock e4 in place. You have a stable centre and easy moves.` },
    { n: 'Queen raid, 4...Qh4', when: 'Black goes pawn hunting', share: [0, 7], plan: 'Black has lost the right to castle. Open lines with Ba3, Rb1 or Nd4 and chase the king.', m: `
Qh4: Black attacks e4 at once. It is greedy and risky.
Nc3: Protect e4 and develop.
Bb4: Black pins that knight, so e4 hangs again.
Be2: Let the pawn go. Quick development is worth more.
Qxe4: Black takes it.
Nb5: Now you threaten Nxc7+ with a fork.
Bxc3+: Black gives up the bishop.
bxc3: Take back and open lines for your own bishops.
Kd8: The only good way to protect c7. Black can no longer castle.
O-O: You are a pawn down with a big lead in development against a king in the middle.` },
  ],
},
{
  id: 'queens-gambit', name: 'Queen’s Gambit', side: 'w', eco: 'D06 to D69',
  tag: 'Offer a side pawn to win the centre. The classic way to play 1.d4.',
  goals: [
    { t: 'Pull the d5 pawn away', d: 'The c pawn attacks d5. If Black takes it, you can take the centre with e4 or e3.', ply: 3, m: 'c4d5 d5' },
    { t: 'Pin the defender', d: 'Bg5 leans on the knight that protects d5. Every piece you add puts more weight on that one square.', ply: 9, m: 'g5f6 c3d5 d5' },
    { t: 'Attack on the queenside', d: 'In the exchange line, push b4 and b5. When Black’s c6 pawn is traded or weakened, you have a target.', ply: 21, m: 'b2b4 b4b5 c6' },
  ],
  slips: [
    ['Clinging to the c4 pawn', 'It is not a real gambit. If Black takes on c4, play e3 and win the pawn back with Bxc4.'],
    ['Grabbing d5 in the pin', 'After 4.Bg5 Nbd7 5.cxd5 exd5 6.Nxd5 loses a piece. This is the Elephant Trap, and you can play it from the other side in the Queen’s Gambit Declined lesson.'],
  ],
  lines: [
    { n: 'Declined, exchange', when: 'Black holds with 2...e6', plan: 'Advance b4 and b5 to weaken c6, or play f3 and e4 for a central push.', m: `
d4: Take the centre with a pawn the queen already protects.
d5: Black stops you from playing e4.
c4: The Queen’s Gambit. You attack d5 from the side.
e6: Black supports d5. This is the Queen’s Gambit Declined.
Nc3: Add pressure on d5.
Nf6: Black defends it again.
cxd5: Trade at the right moment. It fixes the pawns and gives you a clear plan.
exd5: Black takes back and frees the c8 bishop.
Bg5: Pin the knight that guards d5.
Be7: Black breaks the pin.
e3: Protect d4 and open your other bishop.
O-O: Black castles.
Bd3: A great diagonal, aiming at h7.
Nbd7: Black develops the last knight.
Nge2: Place this knight on e2 so that f3 and e4 stay possible.
Re8: Black takes the open file.
Qc2: The queen joins the bishop in looking at h7.
c6: Black strengthens d5.
O-O: Castle. Next you can push b4 on the queenside or f3 and e4 in the centre.
Nf8: Black guards h7. The opening is over and both sides know their plan.
Rab1: Support b4 and b5. This is called the minority attack.` },
    { n: 'Accepted', when: 'Black takes with 2...dxc4', share: [0, 3], plan: 'Use your central pawns. Qe2 and Rd1 prepare e4.', m: `
dxc4: Black takes the pawn. They cannot keep it for long.
e3: Open the bishop’s path to c4. Simple and strong.
Nf6: Black develops.
Bxc4: You have the pawn back and a well placed bishop.
e6: Black opens the way for the f8 bishop.
Nf3: Develop and get ready to castle.
c5: Black hits your centre.
O-O: Safe king before anything opens.
a6: Black plans b5 to gain time on the bishop.
Bb3: Step back early so b5 comes without tempo. You have easy, active play.` },
    { n: 'Punish the pawn grab', when: 'Black tries to keep c4 with 3...b5', share: [1, 5], plan: 'Black must give up a piece to save the rook. Take it, develop, and win.', m: `
b5: Black tries to hold the extra pawn. This is a mistake.
a4: Attack the chain straight away.
c6: Black props it up.
axb5: Open the a file for your rook.
cxb5: Black takes back and leaves the long diagonal empty.
Qf3: The point. The queen attacks the rook on a8 and nothing can protect it without losing a piece.` },
    { n: 'Slav Defence', when: 'Black supports with 2...c6', share: [0, 3], plan: 'Play Qe2 and e4 to gain space. Black is solid but a little passive.', m: `
c6: The Slav. Black guards d5 and keeps the c8 bishop free.
Nf3: Develop calmly.
Nf6: Black does too.
Nc3: More pressure on d5.
dxc4: Black takes now that b5 can protect the pawn.
a4: Stop b5. You will win the pawn back in peace.
Bf5: The bishop gets out before e6 shuts the door.
e3: Prepare to recapture on c4.
e6: Black opens the other bishop.
Bxc4: Material is level again.
Bb4: Black uses the b4 square you weakened with a4.
O-O: Castle and prepare Qe2 with e4. You have more space.` },
  ],
},
{
  id: 'london-system', name: 'London System', side: 'w', eco: 'D02, A48',
  tag: 'One reliable setup against almost everything. Easy to learn and hard to break.',
  goals: [
    { t: 'Bishop out before e3', d: 'The dark bishop goes to f4 first, then e3 locks in a solid pawn triangle. The other way round, the bishop gets stuck.', ply: 5, m: 'f4 e3d4' },
    { t: 'Build the triangle', d: 'Pawns on c3, d4 and e3 support each other. Black finds it hard to open the centre.', ply: 7, m: 'c3 d4 e3 c3d4 e3d4' },
    { t: 'Plant a knight on e5', d: 'A knight on e5, backed by f4 and the bishop on d3, starts a natural kingside attack.', ply: 17, m: 'e5 d3h7 f2f4' },
  ],
  slips: [
    ['Ignoring Qb6', 'When Black plays c5 and Qb6, your b2 pawn is in danger. Answer with Qb3.'],
    ['Playing on autopilot', 'If Black’s bishop reaches d6, trade it or drop back to g3. Do not let Black double your pawns for nothing.'],
  ],
  lines: [
    { n: 'Main setup', when: 'Black plays d5, c5 and e6', plan: 'Play Qf3, then Qh3 or g4, and attack the black king behind your knight on e5.', m: `
d4: Take the centre.
d5: Black takes their share.
Bf4: The London bishop. It gets out before the pawns close.
Nf6: Black develops.
e3: Support d4 and open the other bishop.
c5: Black attacks the centre.
c3: Complete the pawn triangle.
Nc6: Black adds pressure on d4.
Nd2: Develop this knight first, so Qb6 can be met more easily.
e6: Black opens the f8 bishop.
Ngf3: Your second knight watches e5.
Bd6: Black offers a trade of bishops.
Bg3: Let Black trade if they want. You would then get an open h file.
O-O: Black castles.
Bd3: Point at h7.
b6: Black prepares Bb7.
Ne5: The dream square. The knight cannot be kicked easily.
Bb7: Black develops.
f4: Cement the knight. This pawn shape, the Stonewall, is the base for a kingside attack.` },
    { n: 'Against early Qb6', when: 'Black attacks b2 with 4...Qb6', share: [0, 7], plan: 'Finish developing with Be2 and castle, then break with e4 or b3.', m: `
Qb6: Black goes for the b2 pawn, which your bishop no longer protects.
Qb3: The cleanest reply. You protect b2 and offer a queen trade.
c4: Black avoids the trade and gains space.
Qc2: Drop back. Black’s centre is now fixed and you can hit it later.
Nc6: Black develops.
Nf3: You do too.
g6: Black wants to play Bf5.
Nbd2: Support a later e4 push.
Bf5: Black attacks the queen.
Qc1: A calm step. Your next aims are Be2, castling, and b3 against the c4 pawn.` },
    { n: 'Against the King’s Indian', when: 'Black plays Nf6 and g6', share: [0, 1], plan: 'Gain space on the queenside with a4 and b4, and keep the centre solid.', m: `
Nf6: Black waits before choosing a pawn setup.
Bf4: Your setup stays the same.
g6: Black will put the bishop on g7.
e3: Support d4.
Bg7: That bishop aims at your centre, which is why the triangle helps.
Nf3: Control e5.
O-O: Black castles.
Be2: Against g6 the d3 square is less useful, so choose the modest one.
d6: Black prepares e5.
h3: Make a hiding place on h2 for your bishop.
c5: Black hits d4.
c3: The triangle is complete again. You are solid everywhere.` },
  ],
},
{
  id: 'caro-kann', name: 'Caro-Kann Defence', side: 'b', eco: 'B10 to B19', against: '1.e4', start: true,
  tag: 'Challenge e4 and still free your bishop. A solid first answer to 1.e4.',
  goals: [
    { t: 'Fight for d5', d: 'The pawn on c6 supports d5. If White trades, you can take back with a pawn and keep a foot in the centre.', ply: 4, m: 'c6d5 d5e4 d5' },
    { t: 'Free the light bishop', d: 'In the French this bishop gets stuck. Here it comes out to f5 before you play e6.', ply: 8, m: 'f5 c8f5' },
    { t: 'Stay solid, then hit c5', d: 'Your structure has no weak points. Once you are developed, the push c5 challenges White’s centre.', ply: 24, m: 'c6c5 c5d4 d4' },
  ],
  slips: [
    ['Forgetting h6', 'After 6.h4 your bishop on g6 is about to be trapped by h5. Play h6 to give it h7.'],
    ['Playing e6 too soon', 'If e6 comes before Bf5, your light bishop is locked in and you have a worse French.'],
  ],
  lines: [
    { n: 'Classical main line', when: 'White defends with 3.Nc3', plan: 'Castle, then challenge the centre with c5. You are very solid.', m: `
e4: White takes the centre.
c6: The Caro-Kann. You prepare to hit back with d5.
d4: White takes even more space.
d5: Challenge e4 straight away.
Nc3: White protects the pawn.
dxe4: Trade, so your bishop gets an open diagonal.
Nxe4: White’s knight stands in the centre.
Bf5: Develop the bishop with tempo by attacking the knight.
Ng3: White hits back at your bishop.
Bg6: Keep it on the good diagonal.
h4: White threatens h5 to trap the bishop.
h6: Give it an escape square on h7. Do not forget this move.
Nf3: White plans Ne5.
Nd7: Cover e5 before the knight gets there.
h5: White gains space on the kingside.
Bh7: The bishop is safe.
Bd3: White offers to trade your best piece.
Bxd3: Accept. Your position gets easier with fewer pieces.
Qxd3: White’s queen comes out.
e6: Now this is right, because the light bishop is already gone.
Bd2: White prepares to castle long.
Ngf6: Develop and look at h5.
O-O-O: White’s king goes queenside.
Be7: Prepare to castle. You are safe and ready to play c5.` },
    { n: 'Advance variation', when: 'White pushes 3.e5', share: [0, 4], plan: 'Put knights on c6 and f5 and keep pressing d4.', m: `
e5: White grabs space and closes the centre.
Bf5: Get the bishop out before e6. This is the whole point of 1...c6.
Nf3: White develops quietly.
e6: Now lock the chain. The bishop is already outside.
Be2: White prepares to castle.
c5: Attack the base of the chain at d4.
Be3: White defends it.
cxd4: Trade and open the c file.
Nxd4: White’s knight attacks your bishop.
Ne7: Protect the bishop and prepare to bring the other knight to c6.
O-O: White castles.
Nbc6: Develop and press d4. You have a healthy game.` },
    { n: 'Exchange variation', when: 'White trades with 3.exd5', share: [0, 4], plan: 'Develop with Bd6 and castle. Use the half open c file.', m: `
exd5: White simplifies.
cxd5: Take back towards the centre.
Bd3: White stops Bf5.
Nc6: Attack d4.
c3: White protects it.
Nf6: Develop and control e4.
Bf4: White takes the good diagonal first.
Bg4: Your bishop gets out on the other side.
Qb3: White attacks b7, now that the bishop has left.
Qd7: Protect b7 and connect the pieces.
Nd2: White develops.
e6: Solid. Next come Bd6, castling, and a level game.` },
  ],
},
{
  id: 'sicilian-najdorf', name: 'Sicilian Defence', side: 'b', eco: 'B20 to B99', against: '1.e4',
  tag: 'Unbalance the game from move one. The sharpest and most popular answer to 1.e4.',
  goals: [
    { t: 'Trade a side pawn for a centre pawn', d: 'Your c pawn takes on d4. You then have two central pawns against one.', ply: 6, m: 'c5d4 d7 e7' },
    { t: 'Use the half open c file', d: 'Your rook and queen take over the c file and press against c2 and c3.', ply: 22, m: 'd8c7 a8c8 c2' },
    { t: 'Expand on the queenside', d: 'The move a6 prepares b5 and b4. That push gains space and chases the knight on c3.', ply: 22, m: 'b5b4 b4c3' },
  ],
  slips: [
    ['Ignoring your king', 'White attacks fast in the open lines. Do not grab pawns while your king is still on e8.'],
    ['Leaving d5 to a knight', 'After e5 the d5 square is weak. Keep Be6 and Nf6 watching it.'],
  ],
  lines: [
    { n: 'Najdorf, English attack', when: 'White plays 6.Be3 and castles long', plan: 'It is a race. Push b4 and a5 before White’s g and h pawns arrive.', m: `
e4: White opens with the king’s pawn.
c5: The Sicilian. You fight for d4 without copying White.
Nf3: White prepares d4.
d6: Control e5 and open the bishop.
d4: White opens the centre.
cxd4: Trade your side pawn for a centre pawn.
Nxd4: White has active pieces.
Nf6: Attack e4 so White must defend it.
Nc3: White does.
a6: The Najdorf. You take b5 away from White’s pieces and prepare your own b5.
Be3: White plans Qd2 and long castling.
e5: Gain space and push the knight.
Nb3: The knight steps back.
Be6: Cover the d5 square, your one weak point.
f3: White supports e4 and prepares g4.
Be7: Get ready to castle.
Qd2: White clears the way for long castling.
O-O: Your king is safe for now.
O-O-O: Kings on opposite sides. Expect attacks.
Nbd7: The knight can go to b6 or c5.
g4: White starts the storm.
b5: Start yours. Speed matters more than anything here.` },
    { n: 'Najdorf, quiet 6.Be2', when: 'White castles short', share: [0, 10], plan: 'Bring the knight to d7, play for b5 and the d5 break.', m: `
Be2: White chooses calm development.
e5: The same central push works here.
Nb3: The knight retreats.
Be7: Develop and prepare to castle.
O-O: White’s king goes short.
O-O: So does yours.
Be3: White watches b6 and c5.
Be6: Fight for d5. If you ever get to push d5 safely, you stand well.` },
    { n: 'Najdorf, sharp 6.Bg5', when: 'White pins your knight', share: [0, 10], plan: 'Play b5 and Bb7, and be careful about the e5 push.', m: `
Bg5: The most aggressive choice. White leans on f6.
e6: Protect f6 with the queen and keep the structure flexible.
f4: White threatens e5.
Be7: Break the pin.
Qf3: White prepares to castle long.
Qc7: Control e5 and c4, and take the c file.
O-O-O: White is ready to attack.
Nbd7: Everything is protected. Next comes b5.` },
    { n: 'Alapin, 2.c3', when: 'White avoids the main lines', share: [0, 2], plan: 'Trade on e5, finish developing and press the d4 pawn.', m: `
c3: White wants d4 with a pawn recapture.
Nf6: Attack e4 now, since c3 took the knight’s square.
e5: White chases the knight.
Nd5: A fine central post. No knight can attack it from c3.
d4: White builds the centre.
cxd4: Trade.
Nf3: White develops before taking back.
Nc6: You develop too.
cxd4: White has the centre.
d6: Start taking it apart.
Bc4: White attacks your knight.
Nb6: Move away and hit the bishop. You are doing well.` },
  ],
},
{
  id: 'french-defence', name: 'French Defence', side: 'b', eco: 'C00 to C19', against: '1.e4',
  tag: 'Let White take space, then chip away at the centre. Strong plans and a tough structure.',
  goals: [
    { t: 'Attack the base of the chain', d: 'White’s e5 pawn depends on d4. Your move c5 attacks that base, and Nc6 and Qb6 add to it.', ply: 10, m: 'c5d4 b6d4 c6d4 d4' },
    { t: 'Bring a knight to f5', d: 'From f5 the knight attacks d4 a third time and cannot be kicked easily.', ply: 16, m: 'f5d4 f5' },
    { t: 'Solve the c8 bishop', d: 'This is the one problem piece. Bring it to b5 through d7, or open its path later with f6.', ply: 16, m: 'c8d7 d7b5 c8' },
  ],
  slips: [
    ['Waiting too long with c5', 'If you never attack d4, White’s space turns into a kingside attack.'],
    ['Winning d4 at a bad moment', 'In the advance line, count carefully before taking on d4. A check on b5 can win your queen.'],
  ],
  lines: [
    { n: 'Advance variation', when: 'White pushes 3.e5', plan: 'Keep pressing d4. Play Be7 or Bd7 and castle, and consider f6 later.', m: `
e4: White takes the centre.
e6: The French. You prepare d5 with solid support.
d4: White takes both centre squares.
d5: Challenge e4 at once.
e5: White closes the centre and gains space.
c5: Attack the base of the chain without delay.
c3: White supports d4.
Nc6: Add a second attacker.
Nf3: White adds a defender.
Qb6: Attack d4 again and look at b2.
a3: White prepares b4 to push you back.
Nh6: The knight heads for f5.
b4: White gains space on the queenside.
cxd4: Trade now, before White can take on c5.
cxd4: White keeps the chain.
Nf5: Three pieces press d4. White has to stay passive to protect it.` },
    { n: 'Classical, 3.Nc3', when: 'White defends with the knight', share: [0, 4], plan: 'Attack with c5 and Nc6, and use f6 to break White’s centre.', m: `
Nc3: White protects e4.
Nf6: Attack it again.
Bg5: White pins your knight.
Be7: Break the pin.
e5: White pushes forward.
Nfd7: Step back. The knight will support c5.
Bxe7: White trades your good bishop.
Qxe7: Take back and develop.
f4: White supports e5.
O-O: Get the king safe first.
Nf3: White develops.
c5: Now strike at d4. This is the normal French plan.` },
    { n: 'Tarrasch, 3.Nd2', when: 'White avoids a pin on c3', share: [0, 4], plan: 'You get a lone d pawn and free pieces. Keep them active.', m: `
Nd2: White protects e4 and keeps the c pawn free.
c5: The knight on d2 blocks the queen, so strike right away.
exd5: White opens the centre.
exd5: Take back with the pawn. Your c8 bishop is finally free.
Ngf3: White develops.
Nc6: You develop too.
Bb5: White pins your knight.
Bd6: Get ready to castle.
dxc5: White gives you a lone d pawn.
Bxc5: Your pieces become active.
O-O: White castles.
Ne7: Protect c6 and prepare to castle.` },
    { n: 'Exchange, 3.exd5', when: 'White trades early', share: [0, 4], plan: 'Develop naturally. The position is equal, so the better plan wins.', m: `
exd5: White makes the position symmetrical.
exd5: Your problem bishop on c8 is now open.
Nf3: White develops.
Nf6: So do you.
Bd3: White aims at h7.
Bd6: You aim at h2.
O-O: White castles.
O-O: The game is level. Use Bg4 and Re8 to become active first.` },
  ],
},
{
  id: 'queens-gambit-declined', name: 'Queen’s Gambit Declined', side: 'b', eco: 'D30 to D69', against: '1.d4', start: true,
  tag: 'Hold d5 and develop behind it. The most trusted answer to 1.d4.',
  goals: [
    { t: 'Never lose control of d5', d: 'Pawn on e6, knight on f6, queen behind. White’s whole opening is aimed at d5, and so is your defence.', ply: 8, m: 'e6d5 f6d5 d8d5 d5' },
    { t: 'Trade pieces to breathe', d: 'You have a bit less space, so swapping a pair or two of minor pieces makes your game easier.', ply: 16, m: 'd5e7 e7' },
    { t: 'Break with c5', d: 'When you are ready, c5 frees your position and opens the c file for your rooks.', ply: 22, m: 'c7c5 c5d4 d4' },
  ],
  slips: [
    ['Playing c5 undeveloped', 'If you break before castling, White opens the centre against your king.'],
    ['Forgetting the c8 bishop', 'It is shut in by e6. Plan b6 and Bb7, or wait until White trades on d5.'],
  ],
  lines: [
    { n: 'Tartakower main line', when: 'White plays 4.Bg5 and 5.e3', plan: 'Prepare c5 with Rc8 or c6. Your pieces are active and your king is safe.', m: `
d4: White takes the centre with the queen’s pawn.
d5: Claim your share.
c4: White offers the Queen’s Gambit.
e6: Decline it and support d5.
Nc3: White adds pressure.
Nf6: Add a defender.
Bg5: White pins that defender.
Be7: Break the pin and get closer to castling.
e3: White prepares the other bishop.
O-O: King safe.
Nf3: White develops.
h6: Ask the bishop to decide.
Bh4: It keeps the pin.
b6: The Tartakower. The c8 bishop gets a new way out.
cxd5: White trades before you play Bb7.
Nxd5: Take back with the knight to trade pieces.
Bxe7: White swaps bishops.
Qxe7: Take back and develop the queen.
Nxd5: White swaps knights as well.
exd5: Now the c8 bishop sees daylight.
Rc1: White takes the c file.
Be6: Protect d5. You are ready for c5 with a comfortable game.` },
    { n: 'Exchange variation', when: 'White trades on d5 early', share: [0, 6], plan: 'Bring a knight to e4 or g6 and play on the kingside, while White pushes on the queenside.', m: `
cxd5: White fixes the pawn structure.
exd5: Your c8 bishop is free.
Bg5: White pins the knight.
c6: Make d5 rock solid.
e3: White develops slowly.
Be7: Break the pin.
Bd3: White points at h7.
O-O: Castle.
Qc2: White adds pressure on h7.
Nbd7: Protect the f6 knight.
Nf3: White develops.
Re8: Take the open file.
O-O: White castles.
Nf8: This knight guards h7 and can go to e6 or g6.` },
    { n: 'Catalan setup', when: 'White plays g3 and Bg2', share: [0, 4], plan: 'Finish with Nbd7 and c5 to challenge the centre and open your b7 bishop.', m: `
Nf3: White delays the queen’s knight.
Nf6: Develop as usual.
g3: The Catalan. White’s bishop will press on the long diagonal.
Be7: Prepare to castle.
Bg2: The bishop looks at d5 and b7.
O-O: Safe king.
O-O: White castles.
dxc4: Take now, when White needs time to win it back.
Qc2: White goes after the pawn.
a6: Prepare b5.
Qxc4: White has it back.
b5: Gain time on the queen.
Qc2: She retreats.
Bb7: Your bishop faces White’s on the long diagonal. The problem piece is solved.` },
    { n: 'Elephant Trap', when: 'You play 4...Nbd7 and White gets greedy', share: [0, 7], plan: 'You are a piece up for a pawn. Trade pieces and win the endgame.', m: `
Nbd7: A sound move that also sets a trap.
cxd5: White trades.
exd5: Your knight on f6 looks pinned, so d5 seems to be free.
Nxd5: White falls for it.
Nxd5: You take anyway and leave the queen hanging.
Bxd8: White takes your queen.
Bb4+: The point. White has only one legal way to stop this check.
Qd2: The queen must block.
Bxd2+: Win her back with check.
Kxd2: White recaptures.
Kxd8: Count the pieces. You are a piece up for a single pawn.` },
  ],
},
{
  id: 'kings-indian', name: 'King’s Indian Defence', side: 'b', eco: 'E60 to E99', against: '1.d4',
  tag: 'Give White the centre, then attack the king. For players who like a fight.',
  goals: [
    { t: 'Build a fortress on the kingside', d: 'Knight f6, pawn g6, bishop g7, castle. You are safe before White has done anything.', ply: 10, m: 'g7 f6 g6 g8' },
    { t: 'Strike with e5', d: 'You let White build a big centre and then hit it. The bishop on g7 stands behind the push.', ply: 12, m: 'e5d4 g7d4 e5' },
    { t: 'Storm with f5 and f4', d: 'When the centre is closed, your pawns run at the white king. White is quicker on the other side, so do not wait.', ply: 20, m: 'f5f4 g6g5 g1' },
  ],
  slips: [
    ['Being too passive', 'If you never play e5 or c5, White’s centre simply squeezes you.'],
    ['Trading the g7 bishop cheaply', 'It protects your king and powers your attack. Think twice before swapping it.'],
  ],
  lines: [
    { n: 'Classical main line', when: 'White plays Nf3 and Be2', plan: 'Continue Nf6, f4, g5 and g4. Your whole army goes at the white king.', m: `
d4: White takes the centre.
Nf6: Stop e4 for a moment and stay flexible.
c4: White takes more space.
g6: Prepare the bishop’s new home.
Nc3: White wants e4.
Bg7: Your key piece. It aims at the centre along the diagonal.
e4: White has a big centre.
d6: Stop e5 and prepare your own strike.
Nf3: White develops.
O-O: The king is safe and you are ready to act.
Be2: White prepares to castle.
e5: Hit the centre.
O-O: White ignores it. Winning the e5 pawn would not last.
Nc6: Add pressure on d4 to force a decision.
d5: White closes the centre.
Ne7: The knight heads for the kingside, where you will attack.
Ne1: White prepares c5 and supports f3.
Nd7: Clear the way for the f pawn.
Nd3: White supports c5.
f5: The attack begins. Next come f4, g5 and a pawn storm.` },
    { n: 'Sämisch, 5.f3', when: 'White builds with f3 and Be3', share: [0, 8], plan: 'Break with f5 and use the dark squares around f4.', m: `
f3: White makes e4 very solid.
O-O: Castle as planned.
Be3: White wants Qd2 and long castling.
e5: Hit the centre as usual.
d5: White closes it.
Nh5: Clear the f pawn and look at f4.
Qd2: White prepares to castle long.
f5: Strike. You get active play before White’s g and h pawns move.` },
    { n: 'Fianchetto, g3', when: 'White puts a bishop on g2', share: [0, 4], plan: 'Take on d4 at the right time and put pressure on e4 and c4.', m: `
Nf3: White plays quietly.
Bg7: Same setup.
g3: White’s bishop will face yours.
O-O: Castle.
Bg2: It protects the white king well, so attack in the centre instead.
d6: Prepare e5.
O-O: White castles.
Nbd7: Support e5 with the knight.
Nc3: White develops.
e5: The thematic push.
e4: White builds the centre.
c6: Take d5 from the knight and open a path for your queen.` },
    { n: 'Four Pawns attack', when: 'White plays 5.f4', share: [0, 8], plan: 'Attack e4 with the rook and Bg4. White’s big centre can become weak.', m: `
f4: White takes as much space as possible.
O-O: Stay calm and castle.
Nf3: White develops.
c5: Here c5 is better than e5, because White’s f pawn controls e5.
d5: White pushes on.
e6: Open the centre while White is behind in development.
Be2: White hurries to castle.
exd5: Trade.
cxd5: White keeps a big centre.
Re8: Put pressure on e4. You have active play against a loose centre.` },
  ],
},
];
for (const o of OPENINGS) {
  for (const l of o.lines) {
    const own = l.m.trim().split('\n').map(s => { const i = s.indexOf(': '); return { san: s.slice(0, i), say: s.slice(i + 2) }; });
    l.moves = l.share ? o.lines[l.share[0]].moves.slice(0, l.share[1]).concat(own) : own;
  }
}
if (typeof module !== 'undefined') module.exports = OPENINGS;
