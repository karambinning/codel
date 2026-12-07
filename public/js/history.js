// HISTORY: a short, original walk through the story of coding, and the "hits":
// classic programs rewritten from scratch in Codel's own draw(x, y) style.
// Every hit runs in both runtimes: the puzzle worker (for the still preview) and the studio
// (where it animates). So hits only use W, H, put-free buffers and the shared maths
// functions: abs min max floor ceil round sqrt sin cos tan atan2 hypot sign pow random PI.

// Each era: a year, a short "why", then the "more info" layer (people, what changed, a longer story),
// a small ASCII picture, and the key of a hands-on toy in tryit.js (try). Written for Codel, in plain English.
export const ERAS = [
  { id: 'loom', year: '1804', title: 'the loom that read cards', try: 'loom',
    why: 'Jacquard\'s loom wove patterns from punched cards: a row of holes, a row of cloth. Pictures made from a grid of yes/no, exactly like a Codel grid.',
    people: 'Joseph Marie Jacquard, a weaver in Lyon',
    changed: ['a machine followed instructions stored outside it', 'swap the cards and the same loom weaves a different picture', 'Babbage later borrowed punched cards for his engines'],
    more: 'Before Jacquard, a helper sat on top of the loom lifting threads by hand. His cards did that job: a hole let a hook through and lifted its thread, no hole kept it down. Chains of thousands of cards wove portraits in silk. The idea that a pattern can live on cards, separate from the machine, is the seed of software.',
    art: '┌─────┐\n│● ○ ●│\n│○ ● ○│\n│● ○ ●│\n└─────┘' },
  { id: 'engine', year: '1822', title: 'the difference engine', try: 'engine',
    why: 'Charles Babbage designed a machine to print mathematical tables without mistakes, using nothing but addition.',
    people: 'Charles Babbage; the engineer Joseph Clement built part of it',
    changed: ['calculation as a mechanical, repeatable process', 'the "method of differences": hard sums turned into easy additions', 'a full Difference Engine No. 2 was finally built from his plans in 1991, and it works'],
    more: 'Tables of logarithms and tides were worked out by people called computers, and they made errors that sank ships. Babbage noticed that for many formulas, the gaps between answers follow a pattern you can add your way through. He never finished the brass machine in his lifetime, but the Science Museum in London built one from his drawings and it printed correct tables.',
    art: '╔═╦═╦═╗\n║4║1║2║\n╠═╬═╬═╣\n║⚙║⚙║⚙║\n╚═╩═╩═╝' },
  { id: 'noteg', year: '1843', title: 'the first program', try: 'noteg',
    why: 'Ada Lovelace wrote out steps for Babbage\'s Analytical Engine to work out Bernoulli numbers, and guessed machines could one day make music and art.',
    people: 'Ada Lovelace, working with Charles Babbage',
    changed: ['a program written down before the machine existed', 'loops and variables, on paper', 'the idea that machines could work with symbols, not only numbers'],
    more: 'Lovelace translated an article about Babbage\'s new Analytical Engine and added notes three times longer than the original. Note G is a step-by-step table for computing Bernoulli numbers, with numbered variables and a repeating section: a program. She also wrote that such an engine might compose music if notes could be expressed as numbers.',
    art: ' ╔═╗╔═╗\n ║1║║2║\n ╚╦╝╚╦╝\n  ╚══╝ \n  ⚙ ⚙  ' },
  { id: 'morse', year: '1844', title: 'messages down a wire', try: 'morse',
    why: 'The telegraph sent "What hath God wrought" from Washington to Baltimore in a code of short and long pulses.',
    people: 'Samuel Morse and Alfred Vail',
    changed: ['text turned into a code of two signals', 'messages crossed a country in seconds', 'the first network of wires that later carried data'],
    more: 'Morse code gives the shortest codes to the most common letters: E is a single dot. It is an early example of designing a code around how it is used, an idea Shannon made precise a century later.',
    art: '•— —•••\n—•—• ••\n▁▁▁▁▁▁▁' },
  { id: 'logic', year: '1854', title: 'the laws of thought', try: 'logic',
    why: 'George Boole wrote logic as algebra: true and false, combined with AND, OR and NOT.',
    people: 'George Boole; in 1937 Claude Shannon showed it fits electrical switches',
    changed: ['reasoning written as calculation', 'two values are enough to build any logic', 'every chip today is billions of Boole\'s gates'],
    more: 'Boole\'s algebra was a curiosity for decades. Then Shannon\'s master\'s thesis showed that relay circuits do exactly Boolean algebra, so you could design a circuit by working out the logic on paper. The if statements in your Codel code are still Boole.',
    art: 'A ─┐   \n   ├D─ Y\nB ─┘   ' },
  { id: 'census', year: '1890', title: 'counting a nation', try: 'census',
    why: 'Herman Hollerith\'s punched cards and tabulating machines counted the United States census far faster than clerks could.',
    people: 'Herman Hollerith; his company later became part of IBM',
    changed: ['data stored on cards that machines could read', 'counting and sorting done by electricity', 'the start of the data-processing business'],
    more: 'The 1880 census took years to count by hand. Hollerith punched each person onto a card; metal pins dropped through the holes into cups of mercury, closing a circuit that moved a dial. Punched cards stayed the main way to feed computers until the 1970s.',
    art: '┌──────┐\n│▪ ▪  ▪│\n│ ▪ ▪▪ │\n└──────┘' },
  { id: 'turing', year: '1936', title: 'what can be computed', try: 'turing',
    why: 'Alan Turing imagined a machine with a tape, a head and a few rules, and showed it could compute anything that can be computed at all.',
    people: 'Alan Turing; Alonzo Church reached the same limit another way',
    changed: ['a precise meaning for "computable"', 'one universal machine can run any other machine\'s rules: the idea of software', 'some questions no program can ever answer, like whether any program will stop'],
    more: 'Turing\'s paper "On Computable Numbers" was about a puzzle in mathematics, but his imaginary machine became the model for every computer. The universal machine reads another machine\'s rules from its tape and imitates it, which is what your browser does when it runs Codel.',
    art: '[0|1|1|0|1]\n     ▲     \n   ┌─┴─┐   \n   │ q │   \n   └───┘   ' },
  { id: 'eniac', year: '1945', title: 'ENIAC', try: 'eniac',
    why: 'A room-sized electronic computer with about 17,500 valves. Programming it meant rewiring cables, mostly done by six women mathematicians.',
    people: 'J. Presper Eckert and John Mauchly built it; Kay McNulty, Betty Jennings, Betty Snyder, Marlyn Wescoff, Fran Bilas and Ruth Lichterman programmed it',
    changed: ['electronic speed: thousands of additions a second', 'programming became its own skill', 'firing tables that took days by hand took seconds'],
    more: 'ENIAC was built to calculate artillery tables. There was no stored program: the team studied the wiring diagrams, planned each calculation, then set switches and plugged cables. For decades they were left out of the photos and the history; their work is now recognised.',
    art: '▐█▌▐█▌▐█▌\n▐▓▌▐▓▌▐▓▌\n ╰─┬─┴─╯ \n   ⌁⌁⌁   ' },
  { id: 'bits', year: '1948', title: 'the bit', try: 'bits',
    why: 'Claude Shannon showed that any message can be measured and sent as bits: yes-or-no answers.',
    people: 'Claude Shannon; the word "bit" came from John Tukey',
    changed: ['information became something you can measure', 'error-correcting codes, compression, the internet', 'text, pictures and sound all reduced to 0s and 1s'],
    more: 'In "A Mathematical Theory of Communication" Shannon worked out how much a noisy wire can carry and how to send it reliably. Every Codel character is 7 bits of ASCII travelling exactly this way.',
    art: '0 1 0 0\n0 0 0 1\n= "A"  ' },
  { id: 'compiler', year: '1952', title: 'the first compiler', try: 'compiler',
    why: 'Grace Hopper built a program that turned human-ish instructions into machine code. Code became something people could read.',
    people: 'Grace Hopper, who later shaped COBOL',
    changed: ['programs that write programs', 'code closer to words than to numbers', 'the path to every language since'],
    more: 'People told Hopper computers could only do arithmetic. Her A-0 system translated reusable routines into machine code, and her later FLOW-MATIC used English words. She also kept the logbook with the moth taped in it: the famous computer "bug".',
    art: ' words  \n   │    \n  ┌▼┐   \n  │C│   \n  └┬┘   \n 0101   ' },
  { id: 'fortran', year: '1957', title: 'FORTRAN', try: 'fortran',
    why: 'The first widely used high-level language, for scientists. Loops and formulas you could write almost like maths.',
    people: 'John Backus and a team at IBM',
    changed: ['the compiler made code as fast as hand-written machine code', 'scientists could program without becoming engineers', 'still used for weather and physics today'],
    more: 'Backus said he started FORTRAN because he was lazy: hand-coding was slow and full of mistakes. The team\'s compiler was so good at optimising that people trusted high-level code for the first time.',
    art: 'DO 10 I=1,N\n  X=X+I    \n10 CONTINUE' },
  { id: 'lisp', year: '1958', title: 'LISP', try: 'lisp',
    why: 'Code made of lists that can build more code. Still behind ideas in nearly every language, including functions like draw.',
    people: 'John McCarthy, at MIT',
    changed: ['functions as values you can pass around', 'automatic memory clean-up (garbage collection)', 'code and data in the same shape'],
    more: 'McCarthy designed LISP for artificial-intelligence research. Because a program is just a list, a LISP program can write and change other programs. Arrow functions in JavaScript, like (x, y) => ..., come from the same family of ideas.',
    art: '(((( ))))\n( λ x . x)\n(((( ))))' },
  { id: 'spacewar', year: '1962', title: 'Spacewar!', try: 'spacewar',
    why: 'Students at MIT wrote one of the first video games: two ships, a star pulling them in. Games have pushed computers ever since.',
    people: 'Steve Russell, Martin Graetz, Wayne Wiitanen and friends',
    changed: ['a computer as something to play with', 'real-time graphics and physics', 'code shared freely between labs'],
    more: 'Spacewar! ran on a PDP-1 with a round screen. Copies spread to other universities on paper tape, and people added features: a star field, hyperspace. It was the start of game culture.',
    art: '  ▷    \n    ✶  \n      ◁' },
  { id: 'ascii', year: '1963', title: 'ASCII', try: 'ascii',
    why: '128 characters every computer agreed on: letters, digits, punctuation. The 95 you can print are every brush you have in Codel.',
    people: 'an American standards committee; Bob Bemer pushed for it',
    changed: ['machines from different makers could share text', '7 bits per character', 'the alphabet of email, the web and ASCII art'],
    more: 'Before ASCII, each company had its own codes, so text was garbled between machines. ASCII fixed letters, digits and symbols to numbers 0 to 127. Unicode grew out of it later and keeps ASCII as its first 128 characters.',
    art: '! " # $ %\n& \' ( ) *\n+ , - . /' },
  { id: 'sketch', year: '1963', title: 'Sketchpad', try: 'sketch',
    why: 'Ivan Sutherland drew straight on a screen with a light pen, and the computer remembered the shapes.',
    people: 'Ivan Sutherland, at MIT',
    changed: ['the first graphical user interface', 'drawings made of objects you can move and copy', 'the start of computer graphics and CAD'],
    more: 'Sketchpad let you draw a line, then tell the computer it must stay parallel to another. Moving one moved both. Copies of a shape were linked to the original. Many ideas in today\'s design tools appear first here.',
    art: ' ╱‾‾╲ \n│    │\n ╲__╱ \n   ✎  ' },
  { id: 'basic', year: '1964', title: 'BASIC', try: 'basic',
    why: 'A language made for beginners, so any student could program. On home computers it became the first thing millions typed.',
    people: 'John Kemeny and Thomas Kurtz, at Dartmouth College',
    changed: ['programming for everyone, not only experts', 'type a line, run it, see the result', 'built into nearly every home computer'],
    more: 'Kemeny and Kurtz wanted every student, not just scientists, to use a computer. BASIC ran on a shared time-sharing system so many people could type at once. Twenty years later, kids learned it from magazines on their home machines.',
    art: '10 PRINT "HI"\n20 GOTO 10   ' },
  { id: 'arpanet', year: '1969', title: 'ARPANET', try: 'arpanet',
    why: 'Two computers 350 miles apart exchanged the first message. It was meant to be LOGIN; the system crashed after LO.',
    people: 'Leonard Kleinrock\'s lab at UCLA, student Charley Kline, and SRI',
    changed: ['packet switching: messages cut into pieces and sent separately', 'the network that grew into the internet', 'the same year, Margaret Hamilton\'s team\'s code landed Apollo 11'],
    more: 'Packets can take different routes and be put back together at the end, so the network keeps working if one link breaks. TCP/IP, the internet\'s shared language, joined networks together in 1983.',
    art: '[UCLA]──L──▶\n       O   \n────▶[SRI] ' },
  { id: 'life', year: '1970', title: 'the Game of Life', try: 'life', hit: 'life',
    why: 'John Conway\'s grid of cells with four rules. Simple rules, endless surprises: gliders, guns, even working computers built from cells.',
    people: 'John Conway; Martin Gardner shared it in Scientific American',
    changed: ['complex behaviour from tiny rules', 'a favourite first program for generations', 'it can simulate any computer, given enough room'],
    more: 'Readers raced to find patterns. Bill Gosper found the glider gun, which makes gliders forever. People have since built clocks, calculators and even Life inside Life.',
    art: ' ·█· \n ··█ \n ███ ' },
  { id: 'pong', year: '1972', title: 'Pong and the arcade', try: 'pong', hit: 'pong',
    why: 'A ball, two paddles and a score: Pong put a computer game in bars and then living rooms, and showed that people would pay to play with computers.',
    people: 'Allan Alcorn at Atari, founded by Nolan Bushnell and Ted Dabney; Ralph Baer\'s Magnavox Odyssey came first at home',
    changed: ['video games became a business', 'a computer in a public place, used by anyone', 'simple rules, endless play: the bounce you can write in one line'],
    more: 'Pong was a training project for Alcorn. The prototype in a California bar reportedly stopped working because its coin box was too full. It was built from logic chips rather than a programmable processor, yet its rules are a classic first program: move, check the wall, flip the direction.',
    art: '│   ●   │\n│       │\n│▌     ▐│' },
  { id: 'maze', year: '1982', title: 'home computers and 10 PRINT', try: 'maze', hit: 'maze',
    why: 'One line of BASIC printed / or \\ at random, forever, and a maze appeared. Proof that tiny code can make big pictures.',
    people: 'printed in Commodore\'s manuals; later a whole book was written about it',
    changed: ['computers in bedrooms and classrooms', 'programs typed in from magazines', 'creative coding as play'],
    more: 'On the Commodore 64 the two slashes are next to each other in the character set, so a random pick between them is one short line. It is the same trick as a Codel puzzle: a rule per cell, and the picture appears.',
    art: '╱╲╲╱╱╲\n╲╱╲╲╱╱\n╱╱╲╱╲╲' },
  { id: 'demo', year: '1985', title: 'the demoscene', try: 'plasma', hit: 'plasma',
    why: 'Coders competed to make the wildest music and graphics in a few kilobytes: plasma, scrollers, spinning shapes.',
    people: 'crackers, artists and musicians on the Commodore 64 and the Amiga',
    changed: ['squeezing effects out of tiny machines', 'code as art, shown at parties', 'many game developers started here'],
    more: 'Demo groups met at parties to show their work on a big screen. Competitions with size limits (4 kilobytes, even 256 bytes) pushed people to find clever maths, much like a Codel budget.',
    art: '░▒▓█▓▒░\n▒▓█▓▒░▒\n▓█▓▒░▒▓' },
  { id: 'ansi', year: '1980s', title: 'ASCII and ANSI art', try: 'ansi', hit: 'scroller',
    why: 'From typewriter art to bulletin boards: people drew with characters because characters were all a screen could show.',
    people: 'typewriter artists, then bulletin-board artists and art groups',
    changed: ['art made from text', 'shaded blocks and colour codes', 'the look Codel is built on'],
    more: 'Long before screens, people made pictures on typewriters. Bulletin-board systems in the 1980s and 90s greeted callers with big coloured logos drawn in block characters, sent through ANSI escape codes.',
    art: ' /\\_/\\ \n( o.o )\n > ^ < ' },
  { id: 'web', year: '1991', title: 'the web', try: 'web',
    why: 'Tim Berners-Lee linked documents across the internet with HTML, addresses (URLs) and HTTP.',
    people: 'Tim Berners-Lee, at CERN',
    changed: ['anyone could publish a page', 'links between any two pages', 'CERN made it free for all to use'],
    more: 'The first website explained what the web was and how to make your own page. CERN released the technology royalty-free in 1993, which is a big reason it spread so fast.',
    art: ' ┌─www─┐\n─┤ ◉ ◉ ├─\n └──┬──┘\n    ⋮    ' },
  { id: 'js', year: '1995', title: 'JavaScript', try: 'js',
    why: 'A language for making web pages move, written in about ten days. It now runs in every browser, and it is what you write in Codel.',
    people: 'Brendan Eich, at Netscape',
    changed: ['pages that react without reloading', 'the most widely used language in the world', 'code you can run instantly, anywhere'],
    more: 'JavaScript borrowed ideas from many languages, including functions from the LISP family. Today it also runs servers, apps and games. Every draw(x, y) you write is JavaScript.',
    art: 'const d =\n (x, y) =>\n  "#"     ' },
  { id: 'open', year: '2008', title: 'GitHub and sharing code',
    why: 'Sharing code in public became normal. Anyone can read, learn from and build on millions of projects.',
    people: 'GitHub launched in 2008; Linux (1991) and free-software licences came first',
    changed: ['learning by reading real code', 'strangers fixing each other\'s bugs', 'most software today is built on shared parts'],
    more: 'Open-source licences let you use and change code as long as you follow their terms. Every hit in this timeline is written fresh for Codel, but the tricks behind them were shared openly by the people who found them.',
    art: ' fork  \n ┌─┴─┐ \n ●   ● ' },
  { id: 'ai', year: 'today', title: 'coding with AI',
    why: 'You can now describe what you want and get code back. Knowing how code works is what lets you check it, fix it and make it yours.',
    people: 'everyone',
    changed: ['ideas to working code in minutes', 'more people can build things', 'reading and testing code matters more than ever'],
    more: 'AI tools write code from plain words, and they also make mistakes. The skills Codel trains (seeing the rule in a picture, writing it short, checking the output) are exactly what you need to steer them.',
    art: '> make it\n  snow ▌ \n*  * *  ' },
  // ---- the rest of the arc (added December 2026): the deep text and sources for every stop live in history-deep.js ----
  { id: 'abacus', year: 'c. 2500 BC', sort: -2500, title: 'counting with beads', try: 'abacus',
    why: 'Long before machines, people counted with pebbles on lined boards, then with beads on rods. The abacus holds a number in where its beads sit, one column per digit.',
    people: 'clerks and merchants in Mesopotamia, Greece, Rome, China, Japan and beyond',
    changed: ['a number stored as a pattern you can see and touch', 'place value: the same bead is worth ten times more one column to the left', 'quick, reliable sums for thousands of years'],
    more: 'The oldest counting boards were flat tables ruled with lines, with pebbles moved between them; the Latin word for pebble, calculus, gives us "calculate". Bead frames like the Chinese suanpan and the Japanese soroban are still taught today, and skilled users can beat a person with a pocket calculator at addition.',
    art: '╔═════════╗\n║● │ ● │ ●║\n╟─────────╢\n║│ ●●│● ●│║\n╚═════════╝' },
  { id: 'pascal', year: '1642', title: 'the Pascaline', try: 'pascal',
    why: 'At nineteen, Blaise Pascal built a brass box of toothed wheels that added and subtracted, carrying tens by itself, to help his father with tax sums.',
    people: 'Blaise Pascal, in Rouen, France',
    changed: ['arithmetic done by a machine, not a mind', 'an automatic carry: 9 + 1 rolls the next wheel on', 'the first calculator made and sold in numbers'],
    more: 'Turning a wheel past 9 lifted a little weighted arm that nudged the next wheel along by one: the carry, done by gravity. About twenty were built and several survive in museums. They were too expensive and delicate to sell well, but they proved that a part of thinking could be handed to gears.',
    art: '┌───────┐\n│0 4 2 9│\n│◎ ◎ ◎ ◎│\n└───────┘' },
  { id: 'leibniz', year: '1673', title: 'Leibniz: the stepped drum and binary', try: 'bits',
    why: 'Gottfried Leibniz built a machine that could also multiply, and later showed that every number can be written with just 0 and 1.',
    people: 'Gottfried Wilhelm Leibniz',
    changed: ['the stepped drum, used in calculators for almost 300 years', 'binary arithmetic, written down and explained', 'the dream of a calculus of reasoning'],
    more: 'His Stepped Reckoner used a drum with teeth of nine different lengths, so one turn could add a digit up to nine times: repeated addition, which is multiplication. In 1703 he published a paper on binary, noting how simple its sums are. Two centuries later, electronic switches made his 0 and 1 the language of every computer.',
    art: ' 1 0 1 1\n ═══════\n  = 11  ' },
  { id: 'typeart', year: '1898', title: 'pictures from a typewriter',
    why: 'Typists drew pictures by placing letters and marks on the page\'s grid. In 1898 Flora Stacey typed a butterfly from brackets, dashes and slashes: character art before ASCII existed.',
    people: 'Flora Stacey and many unnamed typists; later artists made typed portraits and patterns',
    changed: ['pictures built from a fixed grid of characters', 'tone made by choosing heavy or light letters', 'the direct ancestor of ASCII art and of Codel'],
    more: 'A typewriter moves one fixed step per letter and one line per return, so every page is a grid. Typing manuals and contests encouraged decorative borders and pictures. The trick of picking a character for how dark it looks, @ for heavy and . for light, is exactly the shading ramp you use in Codel.',
    art: '  \\  /\n (>()<)\n  /  \\ ' },
  { id: 'zuse', year: '1941', title: 'the Z3',
    why: 'Konrad Zuse built the Z3 in Berlin: the first working programmable, fully automatic digital computer, made from telephone relays and reading its program from punched film.',
    people: 'Konrad Zuse, a civil engineer, working largely on his own',
    changed: ['binary and floating-point numbers inside a real machine', 'a program on tape, separate from the hardware', 'Plankalkül, an early design for a high-level language'],
    more: 'Zuse wanted to escape endless hand calculations in engineering. His Z3 used about 2,600 relays and was destroyed in an air raid in 1943; a replica stands in the Deutsches Museum in Munich. During the war he also designed Plankalkül, a programming language with data types and loops, though it was not published or run until much later.',
    art: '┌─┬─┬─┬─┐\n│1│0│1│1│\n└─┴─┴─┴─┘\n ○●○●○●○ ' },
  { id: 'colossus', year: '1944', title: 'Colossus at Bletchley Park',
    why: 'Engineer Tommy Flowers built Colossus to help break the German Lorenz cipher: a large electronic machine with about 2,400 valves in the later version.',
    people: 'Tommy Flowers and the Post Office Research Station; Max Newman\'s section at Bletchley Park',
    changed: ['electronic valves trusted for big, fast, reliable work', 'thousands of characters per second read from paper tape', 'proof that electronics could do logic at speed'],
    more: 'Colossus compared the enciphered message with possible wheel settings, counting matches at about 5,000 characters a second. Ten were running by the end of the war. They were broken up and kept secret until the 1970s, so for decades people did not know they existed. A working rebuild now runs at The National Museum of Computing.',
    art: '╔═══════╗\n║▓▓▓▓▓▓▓║\n║◌◌◌◌◌◌◌║\n║▓▓▓▓▓▓▓║\n╚═══════╝' },
  { id: 'stored', year: '1945', title: 'the stored program',
    why: 'Instead of rewiring the machine, put the program in memory next to the data. John von Neumann\'s 1945 report on the EDVAC spelled out the plan most computers still follow.',
    people: 'John von Neumann, with ideas from Eckert, Mauchly and the ENIAC team; in 1948 the Manchester Baby ran the first stored program',
    changed: ['programs became data: loaded, saved and changed in seconds', 'one memory, one processor, a step-by-step cycle', 'the way your phone and laptop still work'],
    more: 'The First Draft of a Report on the EDVAC was only meant for the team, but it was copied and spread widely. On 21 June 1948 the Manchester Baby, built by Freddie Williams, Tom Kilburn and Geoff Tootill, ran a 17-line program from its memory. Cambridge\'s EDSAC followed in 1949 and offered a regular computing service.',
    art: '┌───────┐\n│CODE   │\n│DATA   │\n└──┬────┘\n   ⚙     ' },
  { id: 'assembly', year: '1947', title: 'assembly language',
    why: 'Writing raw machine numbers was slow and easy to get wrong. Short words like ADD and JUMP, turned into numbers by a program, made code a little more human.',
    people: 'Kathleen Booth, who described an early assembly language in 1947; David Wheeler, whose "initial orders" loaded EDSAC programs',
    changed: ['names instead of numbers for instructions', 'a program that translates another program', 'the layer every compiler still produces underneath'],
    more: 'Each processor understands only its own numbered instructions. Assembly language gives each a short name and lets you label memory, then an assembler swaps the names back for numbers. Wheeler also popularised the subroutine: a piece of code you jump into and return from. Some programmers still write assembly for tiny chips and for speed.',
    art: 'LOAD  A\nADD   B\nJUMP  L1' },
  { id: 'cobol', year: '1959', title: 'COBOL',
    why: 'A committee of companies and the US government designed a common business language that read almost like English, built on Grace Hopper\'s FLOW-MATIC.',
    people: 'the CODASYL committee, with Jean Sammet and others; Grace Hopper as adviser',
    changed: ['one language for business across different computers', 'long, readable names for data and steps', 'code that still runs many banks and governments'],
    more: 'COBOL programs say things like ADD TAX TO TOTAL. Critics found it wordy, but it let managers read the logic and let programs move between machines. Huge amounts of COBOL are still in daily use, which is why its programmers were in demand again when old systems had to change.',
    art: 'ADD TAX\n TO TOTAL\nSTOP RUN.' },
  { id: 'algol', year: '1960', title: 'ALGOL',
    why: 'An international committee designed ALGOL 60 to describe algorithms clearly. Its report introduced a precise way to write a language\'s grammar, and its ideas run through most languages since.',
    people: 'John Backus and Peter Naur, among a committee from Europe and the US',
    changed: ['blocks: begin ... end, the ancestor of { }', 'recursion and local variables as normal tools', 'Backus–Naur form, still used to define languages'],
    more: 'ALGOL was rarely used to sell software, but for decades it was how computer scientists published algorithms. Pascal, C, Java and JavaScript all inherit its shape: nested blocks, if/else and functions that can call themselves.',
    art: 'begin\n  x := 1\nend    ' },
  { id: 'timeshare', year: '1961', title: 'time-sharing',
    why: 'Computers were expensive, so people queued with stacks of cards. Time-sharing let many people use one machine at once from typewriter terminals, each getting tiny slices of time.',
    people: 'Fernando Corbató and his team at MIT (CTSS); John McCarthy argued for the idea',
    changed: ['typing to a computer and getting answers back', 'files, passwords and messages between users', 'the road to Multics, Unix and BASIC'],
    more: 'The Compatible Time-Sharing System was first shown at MIT in 1961. Switching between users many times a second made each person feel they had the machine. Users began leaving files and notes for each other, an early form of email, and a whole interactive way of working followed.',
    art: '▣ ▣ ▣ ▣\n ╲│ │╱ \n  ╔═╗  \n  ╚═╝  ' },
  { id: 'unix', year: '1969', title: 'Unix and C',
    why: 'At Bell Labs, Ken Thompson and Dennis Ritchie built Unix, then the C language to rewrite it. Small tools, plain text and pipes shaped how software is still made.',
    people: 'Ken Thompson and Dennis Ritchie at Bell Labs, with Brian Kernighan, Doug McIlroy and others',
    changed: ['an operating system written in a portable language', 'small programs joined with pipes: one\'s output is the next\'s input', 'C, the ancestor of C++, Java, C# and JavaScript syntax'],
    more: 'Unix began on a spare PDP-7 in 1969. C appeared around 1972, and in 1973 most of Unix was rewritten in it, so it could move to new machines. The 1978 book by Kernighan and Ritchie made "hello, world" every programmer\'s first program. Linux, macOS, iOS and Android all descend from these ideas.',
    art: '$ ls |\n  grep a\nhello  ' },
  { id: 'alto', year: '1973', title: 'Xerox PARC: the Alto and Smalltalk',
    why: 'Researchers at Xerox PARC built the Alto: a personal computer with a mouse, windows, a bitmapped screen and a network, and Smalltalk, a language made of objects.',
    people: 'Alan Kay, Adele Goldberg, Dan Ingalls, Butler Lampson, Chuck Thacker and others; building on Douglas Engelbart\'s 1968 demo',
    changed: ['windows, icons and a pointer: the GUI', 'object-oriented programming', 'Ethernet and laser printing, from the same lab'],
    more: 'In 1968 Engelbart had shown a mouse, linked text and video calls in one famous demo. PARC turned those ideas into machines people used daily. Kay imagined a computer for children, the Dynabook. Visitors including Steve Jobs saw the Alto in 1979, and its ideas reached millions through the Macintosh and Windows.',
    art: '┌──┬───┐\n│▤ │ ▢ │\n├──┘ ↖ │\n└──────┘' },
  { id: 'home', year: '1977', title: 'home computers arrive',
    why: 'The Apple II, Commodore PET and TRS-80 came out in 1977, ready to plug in and switch on. BASIC was built in, so the first thing many owners did was write a program.',
    people: 'Steve Wozniak and Steve Jobs (Apple II), Chuck Peddle (PET), Tandy (TRS-80); later Sinclair, Commodore 64, BBC Micro and more',
    changed: ['a computer in the house, not the office', 'magazines full of programs to type in', 'built-in graphics characters, like PETSCII, for drawing on screen'],
    more: 'Kids learned to code by copying listings from magazines and fixing their typing mistakes. Machines like the Commodore PET and 64 put drawing characters right on the keys: lines, corners, blocks and suits. Making pictures from characters was the normal way to draw, which is the craft Codel keeps alive.',
    art: '┌──────┐\n│READY.│\n│▌     │\n└──────┘\n ▀▀▀▀▀▀ ' },
  { id: 'mac', year: '1984', title: 'the Macintosh and Windows',
    why: 'The Macintosh brought windows, menus and a mouse to a mass-market computer in 1984. Windows followed in 1985 and, by Windows 95, the GUI was everywhere.',
    people: 'the Macintosh team at Apple, including Jef Raskin, Bill Atkinson, Andy Hertzfeld and Susan Kare; Microsoft for Windows',
    changed: ['pointing and clicking instead of typed commands', 'fonts and pictures on every screen', 'desktop publishing and digital art at home'],
    more: 'Susan Kare drew the Mac\'s icons on a grid of tiny squares, the same pixel-by-pixel thinking as ASCII art. The GUI made computers easier, while terminals and text remained where programmers often work, which is why command lines and character art never went away.',
    art: '┌─ ─ ─ ─┐\n│ ◕‿◕  │\n│  ▭   │\n└──────┘' },
  { id: 'linux', year: '1991', title: 'Linux and free software',
    why: 'Linus Torvalds posted a hobby operating system kernel in 1991. Joined with the GNU tools, it became Linux, built in the open by thousands of volunteers and companies.',
    people: 'Linus Torvalds; Richard Stallman, who started GNU in 1983 and wrote the GPL',
    changed: ['an operating system anyone may read, change and share', 'licences that keep shared code shared', 'the software under most servers, phones and supercomputers'],
    more: 'Stallman\'s free-software movement argued that users should be free to study and change programs. Torvalds released his kernel under the GPL, and patches arrived from around the world over the early internet. In 1998 the term "open source" was coined to describe the same way of working in business language.',
    art: '  .--.\n |o_o |\n |:_/ |\n //  \\\\' },
  { id: 'python', year: '1991', title: 'Python',
    why: 'Guido van Rossum released Python in 1991, a language designed to be easy to read. It became a favourite first language and the main tool of data science and AI.',
    people: 'Guido van Rossum, then a large open community',
    changed: ['indentation as structure: code that looks like what it does', '"batteries included": a big standard library', 'the common language of machine learning'],
    more: 'Van Rossum started Python as a holiday project and named it after Monty Python. Its philosophy favours one clear way to do things. Scientists adopted it to glue fast libraries together, and when machine learning took off, its tools were written for Python first.',
    art: 'for x in\n  range(3):\n  print(x)' },
  { id: 'cloud', year: '2006', title: 'the cloud',
    why: 'Amazon Web Services began renting storage and computers by the hour in 2006. You no longer needed to buy a server to put something online for the whole world.',
    people: 'Amazon Web Services first; later Google, Microsoft, Cloudflare and many others',
    changed: ['servers rented in seconds, paid for by use', 'small teams able to serve millions', 'apps that live online rather than on one machine'],
    more: 'Shared, pay-as-you-go computing was an old dream from the time-sharing days. Cloud services made it real at huge scale. Codel itself runs on rented edge servers close to its players, and your code runs in your own browser.',
    art: '  .--.  \n (    ). \n(___.__)\n  ││ ││ ' },
  { id: 'mobile', year: '2007', title: 'a computer in every pocket',
    why: 'The iPhone in 2007 and Android phones from 2008 turned phones into touch-screen computers. App stores let anyone ship software to millions of people.',
    people: 'Apple, Google and the Open Handset Alliance, and millions of app developers',
    changed: ['touch instead of mouse and keyboard', 'app stores as a way to share and sell code', 'more people online by phone than by computer'],
    more: 'Smartphones existed before, but these made the whole screen the interface. Developers had to design for small screens, fingers and batteries, which is why Codel folds its menus and fits every page on one screen.',
    art: '┌─────┐\n│ ▢▢▢ │\n│ ▢▢▢ │\n│  ○  │\n└─────┘' },
  { id: 'ml', year: '2012', title: 'machine learning takes off',
    why: 'Instead of writing every rule, let the computer learn from examples. In 2012 a neural network called AlexNet beat older methods at recognising images, and deep learning took off.',
    people: 'Frank Rosenblatt (perceptron, 1958); Geoffrey Hinton, Yann LeCun, Yoshua Bengio; Alex Krizhevsky and Ilya Sutskever (AlexNet); the 2017 "Attention Is All You Need" authors',
    changed: ['programs that learn rules from data', 'graphics chips used for maths at huge scale', 'transformers: the design behind today\'s language models'],
    more: 'Neural networks go back to the 1950s but needed lots of data and fast hardware to work well. AlexNet was trained on graphics cards. In 2017 a Google team described the transformer, which reads a whole passage at once using "attention". Scaled up, it became the basis of chat assistants and coding tools.',
    art: '○ ○ ○\n╳ ╳ ╳\n ○ ○ \n  ●  ' },
];

const RAMP = "' .:-=+*#%@'";
export const HITS = [
  {
    id: 'maze', name: '10 PRINT maze', year: '1982', w: 64, h: 32,
    blurb: 'pick / or \\ for every cell and a maze grows out of nothing.',
    code: `// 10 PRINT: one of two slashes per cell, chosen "at random".
// The random comes from a hash of x and y, so the maze stays still.
function draw(x, y) {
  const n = sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - floor(n) < 0.5 ? '/' : '\\\\'
}
`,
    steps: ['draw is asked about every cell.', 'sin(...) * a big number, minus its floor, gives a jumbled number from 0 to 1.', 'below 0.5 → /, otherwise \\. that is the whole maze.', 'try: change 0.5 to 0.3 and see the maze lean.'],
  },
  {
    id: 'sierpinski', name: 'Sierpinski triangle', year: '1915', w: 64, h: 32,
    blurb: 'one bitwise AND draws a fractal of triangles inside triangles.',
    code: `// Sierpinski: cells where x and y share no 1-bits.
// It is also Pascal's triangle, odd numbers only.
function draw(x, y) {
  const up = H - 1 - y          // count rows from the bottom
  return (x & up) == 0 ? '#' : ' '
}
`,
    steps: ['up counts rows from the bottom, so the triangle stands upright.', 'x & up compares the two numbers in binary, bit by bit.', 'when no bit is 1 in both, the result is 0 and we ink the cell.', 'the pattern repeats at every power of two, so triangles hold triangles.', 'try: (x | y) % 3 == 0, or x ^ y.'],
  },
  {
    id: 'mandelbrot', name: 'Mandelbrot set', year: '1980', w: 80, h: 40,
    blurb: 'the famous fractal: does this point fly away, or stay forever?',
    code: `// Mandelbrot: for each cell, start at 0 and keep doing z = z*z + c.
// Count how long before z escapes. Fast escape = dim, never = solid.
const shades = ${RAMP}
function draw(x, y) {
  const cr = (x / W) * 3.2 - 2.3, ci = (y / H) * 2.4 - 1.2
  let zr = 0, zi = 0, i = 0
  while (i < 40 && zr * zr + zi * zi < 4) {
    const t = zr * zr - zi * zi + cr
    zi = 2 * zr * zi + ci
    zr = t
    i++
  }
  return i == 40 ? '@' : shades[floor(i / 40 * (shades.length - 1))]
}
`,
    steps: ['each cell is a complex number c (cr is across, ci is up and down).', 'z starts at 0 and we repeat z = z² + c.', 'if z grows past 2 it will fly off forever: stop counting.', 'the count picks a shade. points that never escape are the set itself.'],
  },
  {
    id: 'plasma', name: 'demoscene plasma', year: '1990', w: 80, h: 40,
    blurb: 'add a few waves together and let them flow.',
    code: `// Plasma: three sine waves added up, mapped to shades. t makes it move.
const shades = ' .:-=+*#%@'
function draw(x, y, t = 0) {
  const v = sin(x / 6 + t) + sin(y / 4 - t * 0.7) + sin((x + y) / 9 + t * 0.5)
  return shades[floor((v + 3) / 6 * (shades.length - 1))]
}
`,
    steps: ['sin gives a wave from -1 to 1.', 'three waves at different angles add to a number from -3 to 3.', '(v + 3) / 6 squeezes it to 0..1, which picks a shade.', 'adding t inside sin slides the waves: that is the animation.'],
  },
  {
    id: 'rule30', name: 'Rule 30', year: '1983', w: 80, h: 40,
    blurb: 'a row of cells, a rule for the next row, and chaos appears.',
    code: `// Rule 30: each new cell looks at the three cells above it.
// The rule number's bits say which patterns become ink.
const RULE = 30
const rows = [Array(W).fill(0)]
rows[0][floor(W / 2)] = 1
for (let y = 1; y < H; y++) {
  const up = rows[y - 1], row = []
  for (let x = 0; x < W; x++) {
    const n = (up[x - 1] || 0) * 4 + up[x] * 2 + (up[x + 1] || 0)
    row.push((RULE >> n) & 1)
  }
  rows.push(row)
}
function draw(x, y) {
  return rows[y][x] ? '#' : ' '
}
`,
    steps: ['the top row has one cell inked in the middle.', 'for each new cell, the three cells above make a number from 0 to 7.', 'bit n of the rule says ink or empty.', 'try RULE = 90 (Sierpinski again) or 110 (which can compute anything).'],
  },
  {
    id: 'life', name: 'Game of Life', year: '1970', w: 64, h: 32,
    blurb: 'cells live, die and are born by four rules. watch it run in the studio.',
    code: `// Conway's Game of Life. Fewer than 2 or more than 3 neighbours: die.
// Exactly 3: born. The grid wraps at the edges.
let cells = []
for (let y = 0; y < H; y++) {
  cells.push([])
  for (let x = 0; x < W; x++) {
    const n = sin(x * 91.7 + y * 47.3) * 9301.17
    cells[y].push(n - floor(n) < 0.3 ? 1 : 0)
  }
}
let wait = 0
function frame(t, dt) {
  wait += dt
  if (wait < 0.12) return
  wait = 0
  cells = cells.map((row, y) => row.map((c, x) => {
    let n = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++)
      if (i || j) n += cells[(y + j + H) % H][(x + i + W) % W]
    return n == 3 || (c && n == 2) ? 1 : 0
  }))
}
function draw(x, y) {
  return cells[y][x] ? '#' : ' '
}
`,
    steps: ['cells is a grid of 1 (alive) and 0 (empty), seeded by a hash.', 'every 0.12 seconds, frame counts each cell\'s 8 neighbours.', '3 neighbours: a cell is born. 2 or 3: it survives. anything else: it dies.', 'draw just shows the grid. try seeding with only a glider.'],
  },
  {
    id: 'torus', name: 'spinning ASCII donut', year: '2006', w: 80, h: 40,
    blurb: 'real 3D with no 3D library: points on a ring, rotated, lit and depth-sorted.',
    code: `// A torus (donut) in 3D: walk around the ring, rotate, project, light.
// buf holds the picture, zb remembers the nearest point per cell.
const shades = '.,-~:;=!*#$@'
let buf = [], zb = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  zb = Array.from({ length: H }, () => Array(W).fill(0))
  const A = t * 0.8, B = t * 0.4
  for (let j = 0; j < 6.28; j += 0.07) for (let i = 0; i < 6.28; i += 0.02) {
    const ring = 2 + cos(j), d = 1 / (sin(i) * ring * sin(A) + sin(j) * cos(A) + 5)
    const tt = sin(i) * ring * cos(A) - sin(j) * sin(A)
    const x = floor(W / 2 + W * 0.38 * d * (cos(i) * ring * cos(B) - tt * sin(B)))
    const y = floor(H / 2 + H * 0.75 * d * (cos(i) * ring * sin(B) + tt * cos(B)))
    const L = floor(8 * ((sin(j) * sin(A) - sin(i) * cos(j) * cos(A)) * cos(B) - sin(i) * cos(j) * sin(A) - sin(j) * cos(A) - cos(i) * cos(j) * sin(B)))
    if (y >= 0 && y < H && x >= 0 && x < W && d > zb[y][x]) { zb[y][x] = d; buf[y][x] = shades[max(0, L)] }
  }
}
render(1)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['the donut is a small circle (j) swept around a big circle (i).', 'each point is spun by angles A and B, which grow with time.', 'd = 1 / distance: nearer points are bigger and win the depth test (zb).', 'L is how much the surface faces the light: it picks the shade.'],
  },
  {
    id: 'starfield', name: 'starfield', year: '1980', w: 80, h: 40,
    blurb: 'fly through space: stars rush out from the middle.',
    code: `// Starfield: each star has a direction and a depth that shrinks.
// Dividing by depth makes near stars fly outwards fast.
const stars = []
for (let i = 0; i < 160; i++) {
  const n = sin(i * 127.1) * 43758.5453, m = sin(i * 311.7) * 43758.5453
  stars.push({ x: (n - floor(n)) * 2 - 1, y: (m - floor(m)) * 2 - 1, z: (i % 40) / 40 + 0.02 })
}
let buf = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  for (const s of stars) {
    const z = ((s.z - t * 0.25) % 1 + 1) % 1 + 0.02
    const x = floor(W / 2 + (s.x / z) * W * 0.1), y = floor(H / 2 + (s.y / z) * H * 0.1)
    if (x >= 0 && x < W && y >= 0 && y < H) buf[y][x] = z < 0.3 ? '*' : z < 0.6 ? '+' : '.'
  }
}
render(0)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['each star gets a fixed direction (x, y) and a depth z.', 'every frame z shrinks; when it passes 0 it wraps back to far away.', 'screen position = direction / depth, so close stars spread out fast.', 'close stars draw as *, far ones as a dot.'],
  },
  {
    id: 'pong', name: 'Pong ball bounce', year: '1972', w: 64, h: 32,
    blurb: 'a ball that bounces forever, with no if statements for the walls.',
    code: `// Pong: a "triangle wave" bounces the ball between two walls.
// bounce(v, size) goes 0 → size → 0 → size ... as v grows.
const bounce = (v, size) => size - abs((v % (size * 2)) - size)
function draw(x, y, t = 0) {
  const bx = round(bounce(t * 30 + 7, W - 5) + 2), by = round(bounce(t * 17 + 3, H - 1))
  if (x == bx && y == by) return 'O'
  if (x == 0 && abs(y - by) < 3) return '|'
  if (x == W - 1 && abs(y - by) < 3) return '|'
  if (x == floor(W / 2) && y % 2 == 0) return ':'
  return ' '
}
`,
    steps: ['bounce turns a number that keeps growing into one that goes back and forth.', 'x and y bounce at different speeds, so the ball travels at an angle.', 'the paddles just follow the ball\'s height (a perfect player!).', 'try making one paddle slower so it can miss.'],
  },
  {
    id: 'lissajous', name: 'Lissajous curve', year: '1857', w: 80, h: 40,
    blurb: 'two waves at right angles trace a looping knot, like an old oscilloscope.',
    code: `// Lissajous: x follows one sine wave, y another. Ratio 3:2 makes a knot.
let buf = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  for (let s = 0; s < 6.283; s += 0.004) {
    const x = floor(W / 2 + sin(3 * s + t) * (W / 2 - 2))
    const y = floor(H / 2 + sin(2 * s) * (H / 2 - 1))
    buf[y][x] = '#'
  }
}
render(0.5)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['s walks once around a full turn (0 to 2π).', 'x = sin(3s), y = sin(2s): three wiggles across for every two down.', 'adding t to x shifts the phase, which makes the knot turn.', 'try ratios 5:4 or 1:1 (a circle when the phase is right).'],
  },
  {
    id: 'scroller', name: 'sine scroller', year: '1987', w: 80, h: 20,
    blurb: 'the demo classic: a message that waves across the screen.',
    code: `// Sine scroller: the message slides left, each letter riding a wave.
const msg = 'HELLO FROM CODEL * GREETINGS TO EVERY CODER *   '
function draw(x, y, t = 0) {
  const s = x + floor(t * 12)
  const row = round(H / 2 + sin(s / 5) * (H / 2 - 2))
  if (y == row) return msg[s % msg.length]
  if (y == row + 1 && msg[s % msg.length] != ' ') return '.'
  return ' '
}
`,
    steps: ['s is which letter of the message sits in column x: it grows with time, so text moves left.', 'each column\'s row comes from a sine wave, so the text waves.', 'a dot under each letter is a cheap shadow.', 'put your own message in msg.'],
  },
];
